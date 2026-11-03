import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Trash2, Mail, Shield, Crown, Clock, Users2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { claimTeamInvites } from "@/lib/team.functions";
import { useSession } from "@/hooks/use-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({
    meta: [
      { title: "Team · Quillpost" },
      {
        name: "description",
        content: "Invite teammates, assign roles and manage who can work on your content.",
      },
      { property: "og:title", content: "Team · Quillpost" },
      { property: "og:description", content: "Invite teammates and manage their roles." },
    ],
  }),
  component: TeamPage,
});

const ROLES = ["admin", "member", "viewer"] as const;
type Role = (typeof ROLES)[number];

type Member = {
  id: string;
  owner_id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function TeamPage() {
  const qc = useQueryClient();
  const { user } = useSession();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("member");

  const isOwner = !!user && !!user.id;

  const { data: members = [], isLoading } = useQuery({
    queryKey: ["team"],
    queryFn: async () => {
      // Activate any pending invites addressed to the signed-in email first.
      await claimTeamInvites();
      const { data, error } = await supabase
        .from("team_members")
        .select("id,owner_id,email,role,status,created_at")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Member[];
    },
  });

  const invite = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const clean = email.trim().toLowerCase();
      if (!EMAIL_RE.test(clean)) throw new Error("Enter a valid email address.");
      if (members.some((m) => m.email === clean)) {
        throw new Error("That person is already on your team.");
      }
      const { error } = await supabase.from("team_members").insert({
        owner_id: user.id,
        email: clean,
        role,
        status: "pending",
      });
      if (error) throw error;
      await supabase.from("activity_log").insert({
        user_id: user.id,
        action: "Team invite sent",
        detail: `${clean} · ${role}`,
        icon: "users",
      });
      return clean;
    },
    onSuccess: (clean) => {
      toast.success(`Invite saved for ${clean}`);
      setEmail("");
      qc.invalidateQueries({ queryKey: ["team"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (m: Member) => {
      const { error } = await supabase.from("team_members").delete().eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Removed from team");
      qc.invalidateQueries({ queryKey: ["team"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const active = members.filter((m) => m.status === "active");
  const pending = members.filter((m) => m.status !== "active");

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Collaboration</p>
        <h1 className="mt-2 font-display text-4xl">Team</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {active.length} active member{active.length === 1 ? "" : "s"}
          {pending.length ? ` · ${pending.length} pending invite${pending.length === 1 ? "" : "s"}` : ""}
        </p>
      </header>

      <section className="surface p-6">
        <div className="flex items-center gap-2">
          <UserPlus className="size-4 text-amber" />
          <h2 className="text-lg">Invite a teammate</h2>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <Label htmlFor="team-email">Email address</Label>
            <Input
              id="team-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="mt-1.5"
              onKeyDown={(e) => e.key === "Enter" && invite.mutate()}
            />
          </div>
          <div>
            <Label>Role</Label>
            <div className="mt-1.5 flex gap-1.5">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs capitalize transition-colors",
                    role === r
                      ? "border-transparent bg-foreground text-background"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={() => invite.mutate()} disabled={invite.isPending}>
            {invite.isPending ? "Inviting…" : "Send invite"}
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Roles — Admin: manage posts, media and the team. Member: create and schedule content.
          Viewer: read-only access.
        </p>
      </section>

      <section className="surface p-6">
        <h2 className="text-lg">Members</h2>
        {isLoading ? (
          <div className="mt-6 space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {/* The workspace owner */}
            <div className="flex items-center gap-3 rounded-md border border-border p-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-background">
                <Crown className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">
                  {user?.email ?? "You"} <span className="text-muted-foreground">(you)</span>
                </p>
                <p className="text-xs text-muted-foreground">Workspace owner</p>
              </div>
              <span className="shrink-0 rounded-sm bg-accent px-2 py-1 text-xs text-accent-foreground">
                Owner
              </span>
            </div>

            {members.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-border p-10 text-center">
                <Users2 className="size-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  No teammates yet — invite someone above to start collaborating.
                </p>
              </div>
            ) : (
              members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-md border border-border p-3"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-sm uppercase">
                    {m.email.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{m.email}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      {m.status === "active" ? (
                        <>
                          <Shield className="size-3" /> Active · joined{" "}
                          {new Date(m.created_at).toLocaleDateString()}
                        </>
                      ) : (
                        <>
                          <Clock className="size-3" /> Invite pending
                        </>
                      )}
                    </p>
                  </div>
                  {m.status !== "active" ? (
                    <span className="flex shrink-0 items-center gap-1 text-xs text-amber">
                      <Mail className="size-3" /> Pending
                    </span>
                  ) : null}
                  <span className="shrink-0 rounded-sm bg-secondary px-2 py-1 text-xs capitalize text-muted-foreground">
                    {m.role}
                  </span>
                  {isOwner ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${m.email}`}
                      onClick={() => remove.mutate(m)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </div>
        )}
      </section>

      <p className="text-xs text-muted-foreground">
        Pending invites activate automatically the first time that person signs in to Quillpost
        with the invited email.
      </p>
    </div>
  );
}
