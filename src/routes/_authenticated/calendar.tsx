import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [
      { title: "Content Calendar · Quillpost" },
      {
        name: "description",
        content: "Plan, schedule and review your social posts on a monthly content calendar.",
      },
      { property: "og:title", content: "Content Calendar · Quillpost" },
      { property: "og:description", content: "Plan and schedule every post in one place." },
    ],
  }),
  component: CalendarPage,
});

const PLATFORMS = ["instagram", "x", "linkedin", "facebook", "tiktok"] as const;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthMatrix(view: Date) {
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

const key = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function CalendarPage() {
  const qc = useQueryClient();
  const [view, setView] = useState(() => new Date());
  const [openDay, setOpenDay] = useState<Date | null>(null);
  const [content, setContent] = useState("");
  const [time, setTime] = useState("09:00");
  const [platforms, setPlatforms] = useState<string[]>(["instagram"]);

  const days = useMemo(() => monthMatrix(view), [view]);
  const rangeStart = days[0]!;
  const rangeEnd = new Date(days[41]!);
  rangeEnd.setHours(23, 59, 59);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["calendar", view.getFullYear(), view.getMonth()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id,content,platforms,status,scheduled_at")
        .not("scheduled_at", "is", null)
        .gte("scheduled_at", rangeStart.toISOString())
        .lte("scheduled_at", rangeEnd.toISOString())
        .order("scheduled_at");
      if (error) throw error;
      return data;
    },
  });

  const byDay = useMemo(() => {
    const map = new Map<string, typeof posts>();
    for (const p of posts) {
      if (!p.scheduled_at) continue;
      const k = key(new Date(p.scheduled_at));
      map.set(k, [...(map.get(k) ?? []), p]);
    }
    return map;
  }, [posts]);

  const create = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Not signed in");
      if (!openDay) throw new Error("Pick a day");
      if (!content.trim()) throw new Error("Write something first");
      const [h, m] = time.split(":").map(Number);
      const when = new Date(openDay);
      when.setHours(h ?? 9, m ?? 0, 0, 0);
      const { error } = await supabase.from("posts").insert({
        user_id: auth.user.id,
        content: content.trim(),
        platforms,
        status: "scheduled",
        scheduled_at: when.toISOString(),
      });
      if (error) throw error;
      await supabase.from("activity_log").insert({
        user_id: auth.user.id,
        action: "Post scheduled",
        detail: content.trim().slice(0, 60),
        icon: "calendar",
      });
    },
    onSuccess: () => {
      toast.success("Post scheduled");
      setContent("");
      setOpenDay(null);
      qc.invalidateQueries({ queryKey: ["calendar"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Removed");
      qc.invalidateQueries({ queryKey: ["calendar"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const shift = (delta: number) =>
    setView((v) => new Date(v.getFullYear(), v.getMonth() + delta, 1));

  const selected = openDay ? (byDay.get(key(openDay)) ?? []) : [];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Planning</p>
          <h1 className="mt-2 font-display text-4xl">
            {view.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous month">
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" onClick={() => setView(new Date())}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next month">
            <ChevronRight className="size-4" />
          </Button>
          <Button onClick={() => setOpenDay(new Date())}>
            <Plus className="size-4" /> Schedule
          </Button>
        </div>
      </header>

      <div className="surface overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border">
          {DAYS.map((d) => (
            <div
              key={d}
              className="px-3 py-2 text-center text-[11px] uppercase tracking-wide text-muted-foreground"
            >
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const items = byDay.get(key(d)) ?? [];
            const inMonth = d.getMonth() === view.getMonth();
            const today = key(d) === key(new Date());
            return (
              <button
                key={d.toISOString()}
                onClick={() => setOpenDay(d)}
                className={cn(
                  "min-h-24 border-b border-r border-border p-2 text-left align-top transition-colors hover:bg-secondary/60",
                  !inMonth && "bg-secondary/30 text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "inline-grid size-6 place-items-center rounded-full text-xs",
                    today && "bg-foreground text-background",
                  )}
                >
                  {d.getDate()}
                </span>
                <div className="mt-1 space-y-1">
                  {items.slice(0, 2).map((p) => (
                    <p
                      key={p.id}
                      className="truncate rounded-sm bg-accent px-1.5 py-0.5 text-[11px] text-accent-foreground"
                    >
                      {p.content || "Untitled"}
                    </p>
                  ))}
                  {items.length > 2 ? (
                    <p className="text-[11px] text-muted-foreground">+{items.length - 2} more</p>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? <p className="text-sm text-muted-foreground">Loading schedule…</p> : null}

      <Dialog open={!!openDay} onOpenChange={(o) => !o && setOpenDay(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {openDay?.toLocaleDateString(undefined, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </DialogTitle>
          </DialogHeader>

          {selected.length ? (
            <div className="space-y-2">
              {selected.map((p) => (
                <div key={p.id} className="flex items-start gap-2 rounded-md border border-border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{p.content}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(p.scheduled_at!).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {p.platforms.join(", ")}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove.mutate(p.id)}
                    aria-label="Delete post"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="space-y-3">
            <div>
              <Label htmlFor="cal-content">Post content</Label>
              <Textarea
                id="cal-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What should go out that day?"
                rows={4}
                className="mt-1.5"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() =>
                    setPlatforms((cur) =>
                      cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p],
                    )
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs capitalize transition-colors",
                    platforms.includes(p)
                      ? "border-transparent bg-foreground text-background"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="w-36">
              <Label htmlFor="cal-time">Time</Label>
              <Input
                id="cal-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => create.mutate()} disabled={create.isPending}>
              {create.isPending ? "Scheduling…" : "Schedule post"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
