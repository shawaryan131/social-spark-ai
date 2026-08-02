import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Sparkles,
  CalendarDays,
  Images,
  BarChart3,
  Users2,
  Settings,
  ShieldCheck,
  Moon,
  Sun,
  LogOut,
  Feather,
  Menu,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/ai-studio", label: "AI Studio", icon: Sparkles },
  { to: "/dashboard", label: "Calendar", icon: CalendarDays, soon: true },
  { to: "/dashboard", label: "Media", icon: Images, soon: true },
  { to: "/dashboard", label: "Analytics", icon: BarChart3, soon: true },
  { to: "/dashboard", label: "Team", icon: Users2, soon: true },
  { to: "/dashboard", label: "Admin", icon: ShieldCheck, soon: true },
  { to: "/dashboard", label: "Settings", icon: Settings, soon: true },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-sidebar transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-2 px-5 py-6">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-foreground text-background">
            <Feather className="size-4" />
          </span>
          <span className="min-w-0 truncate font-display text-xl">Quillpost</span>
        </div>

        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.map((item) => {
            const active = !("soon" in item && item.soon) && pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="min-w-0 truncate">{item.label}</span>
                {"soon" in item && item.soon ? (
                  <span className="ml-auto shrink-0 rounded-sm bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                    soon
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-border p-3">
          <button
            onClick={toggle}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            {theme === "light" ? "Dark mode" : "Light mode"}
          </button>
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </div>
      </aside>

      {open ? (
        <div
          className="fixed inset-0 z-30 bg-foreground/20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="lg:pl-64">
        <div className="flex items-center gap-2 p-4 lg:hidden">
          <Button variant="outline" size="icon" onClick={() => setOpen(true)}>
            <Menu className="size-4" />
          </Button>
          <span className="font-display text-lg">Quillpost</span>
        </div>
        <main className="mx-auto max-w-6xl px-4 pb-16 pt-2 sm:px-6 lg:pt-10">{children}</main>
      </div>
    </div>
  );
}
