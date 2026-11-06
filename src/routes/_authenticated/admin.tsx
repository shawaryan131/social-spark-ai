import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, Users, FileText, Sparkles, Images } from "lucide-react";
import { getAdminOverview } from "@/lib/admin.functions";
import { useServerFn } from "@tanstack/react-start";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin · Quillpost" },
      {
        name: "description",
        content: "Admin overview of users, posts, AI usage and stored media across the platform.",
      },
      { property: "og:title", content: "Admin · Quillpost" },
      { property: "og:description", content: "Platform-wide usage at a glance." },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const fetchOverview = useServerFn(getAdminOverview);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => fetchOverview(),
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !data?.authorized) {
    return (
      <div className="surface flex flex-col items-center gap-4 p-14 text-center">
        <ShieldCheck className="size-6 text-amber" />
        <p className="font-display text-2xl">Admins only</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          This area shows platform-wide usage and is restricted to workspace admins. Ask an
          existing admin to grant your account the admin role.
        </p>
      </div>
    );
  }

  const { stats, users } = data;

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Administration</p>
        <h1 className="mt-2 font-display text-4xl">Admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform-wide usage across every account.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Users" value={stats?.users ?? 0} hint="registered accounts" />
        <StatCard icon={FileText} label="Posts" value={stats?.posts ?? 0} hint="created by all users" />
        <StatCard
          icon={Sparkles}
          label="AI generations"
          value={stats?.ai_generations ?? 0}
          hint="all time"
          accent
        />
        <StatCard icon={Images} label="Media files" value={stats?.media ?? 0} hint="stored in library" />
      </section>

      <section className="surface overflow-hidden">
        <div className="border-b border-border p-6">
          <h2 className="text-lg">Users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-6 py-3 font-normal">User</th>
                <th className="px-6 py-3 font-normal">Role</th>
                <th className="px-6 py-3 font-normal">Posts</th>
                <th className="px-6 py-3 font-normal">AI runs</th>
                <th className="px-6 py-3 font-normal">Credits</th>
                <th className="px-6 py-3 font-normal">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users?.map((u) => (
                <tr key={u.id} className="border-t border-border">
                  <td className="px-6 py-3">
                    <p className="truncate">{u.email}</p>
                    {u.display_name ? (
                      <p className="text-xs text-muted-foreground">{u.display_name}</p>
                    ) : null}
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={
                        u.role === "admin"
                          ? "rounded-sm bg-accent px-2 py-1 text-xs capitalize text-accent-foreground"
                          : "rounded-sm bg-secondary px-2 py-1 text-xs capitalize text-muted-foreground"
                      }
                    >
                      {u.role ?? "user"}
                    </span>
                  </td>
                  <td className="px-6 py-3">{u.posts}</td>
                  <td className="px-6 py-3">{u.ai_generations}</td>
                  <td className="px-6 py-3">{u.ai_credits}</td>
                  <td className="px-6 py-3 text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  hint: string;
  accent?: boolean | undefined;
}) {
  return (
    <div className="surface lift p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className={accent ? "size-4 text-amber" : "size-4 text-muted-foreground"} />
      </div>
      <p className="mt-3 font-display text-4xl">{value.toLocaleString()}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
