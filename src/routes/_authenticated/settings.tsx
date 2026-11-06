import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, KeyRound, Moon, Sun, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings · Quillpost" },
      {
        name: "description",
        content: "Manage your profile, appearance, language and password.",
      },
      { property: "og:title", content: "Settings · Quillpost" },
      { property: "og:description", content: "Profile, appearance, language and security." },
    ],
  }),
  component: SettingsPage,
});

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी (Hindi)" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
];

function SettingsPage() {
  const qc = useQueryClient();
  const { user } = useSession();
  const { theme, toggle } = useTheme();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");

  const { data: profile, isLoading } = useQuery({
    queryKey: ["settings-profile"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name,language,ai_credits")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const nameValue = name || profile?.display_name || "";

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase
        .from("profiles")
        .update({ display_name: nameValue.trim() || null })
        .eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile saved");
      qc.invalidateQueries({ queryKey: ["settings-profile"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveLanguage = useMutation({
    mutationFn: async (lang: string) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("profiles").update({ language: lang }).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Language saved");
      qc.invalidateQueries({ queryKey: ["settings-profile"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const changePassword = useMutation({
    mutationFn: async () => {
      if (password.length < 8) throw new Error("Password must be at least 8 characters.");
      if (password !== password2) throw new Error("Passwords don't match.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Password updated");
      setPassword("");
      setPassword2("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Account</p>
        <h1 className="mt-2 font-display text-4xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your profile, appearance, language and sign-in security.
        </p>
      </header>

      <section className="surface p-6">
        <h2 className="text-lg">Profile</h2>
        {isLoading ? (
          <Skeleton className="mt-4 h-10 w-full" />
        ) : (
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div className="min-w-64 flex-1">
              <Label htmlFor="settings-name">Display name</Label>
              <Input
                id="settings-name"
                value={nameValue}
                onChange={(e) => setName(e.target.value)}
                placeholder="How teammates see you"
                className="mt-1.5"
              />
            </div>
            <Button onClick={() => saveProfile.mutate()} disabled={saveProfile.isPending}>
              {saveProfile.isPending ? <Save className="size-4" /> : <Check className="size-4" />}
              Save
            </Button>
          </div>
        )}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Account email</Label>
            <p className="mt-1.5 text-sm text-muted-foreground">{user?.email ?? "—"}</p>
          </div>
          <div>
            <Label>AI credits remaining</Label>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Sparkles className="size-3.5 text-amber" /> {profile?.ai_credits ?? 0}
            </p>
          </div>
        </div>
      </section>

      <section className="surface p-6">
        <h2 className="text-lg">Appearance & language</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="outline" onClick={toggle}>
            {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            {theme === "light" ? "Switch to dark" : "Switch to light"}
          </Button>
          <div className="min-w-48">
            <Label htmlFor="settings-lang" className="sr-only">
              Language
            </Label>
            <select
              id="settings-lang"
              value={profile?.language ?? "en"}
              onChange={(e) => saveLanguage.mutate(e.target.value)}
              disabled={saveLanguage.isPending}
              className={cn(
                "h-9 rounded-md border border-border bg-transparent px-3 text-sm",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="surface p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-muted-foreground" />
          <h2 className="text-lg">Change password</h2>
        </div>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-52 flex-1">
            <Label htmlFor="settings-pass">New password</Label>
            <Input
              id="settings-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1.5"
            />
          </div>
          <div className="min-w-52 flex-1">
            <Label htmlFor="settings-pass2">Confirm new password</Label>
            <Input
              id="settings-pass2"
              type="password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              placeholder="Repeat the password"
              className="mt-1.5"
            />
          </div>
          <Button
            variant="outline"
            onClick={() => changePassword.mutate()}
            disabled={changePassword.isPending}
          >
            {changePassword.isPending ? "Updating…" : "Update password"}
          </Button>
        </div>
      </section>
    </div>
  );
}
