import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Eye,
  Heart,
  MessageCircle,
  Share2,
  TrendingUp,
  Sparkles,
  CalendarDays,
  Trophy,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics · Quillpost" },
      {
        name: "description",
        content: "See reach, engagement and your best performing posts across every platform.",
      },
      { property: "og:title", content: "Analytics · Quillpost" },
      { property: "og:description", content: "Reach, engagement and top posts at a glance." },
    ],
  }),
  component: AnalyticsPage,
});

type Post = {
  id: string;
  content: string;
  platforms: string[];
  status: string;
  likes: number;
  comments: number;
  shares: number;
  reach: number;
  created_at: string;
};

const RANGES = [
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
  { key: "all", label: "All time", days: Infinity },
] as const;

const PLATFORMS = ["instagram", "x", "linkedin", "facebook", "tiktok"] as const;

const fmt = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${Math.round(n)}`;

function AnalyticsPage() {
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("30");

  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("posts")
        .select(
          "id,content,platforms,status,likes,comments,shares,reach,created_at",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (rows ?? []) as Post[];
    },
  });

  const stats = useMemo(() => {
    const all = data ?? [];
    const r = RANGES.find((x) => x.key === range)!;
    const cutoff =
      r.days === Infinity
        ? 0
        : Date.now() - r.days * 24 * 60 * 60 * 1000;
    const posts = all.filter((p) => new Date(p.created_at).getTime() >= cutoff);

    const likes = posts.reduce((a, p) => a + p.likes, 0);
    const comments = posts.reduce((a, p) => a + p.comments, 0);
    const shares = posts.reduce((a, p) => a + p.shares, 0);
    const reach = posts.reduce((a, p) => a + p.reach, 0);
    const engagement = likes + comments + shares;
    const rate = reach > 0 ? (engagement / reach) * 100 : 0;
    const published = posts.filter((p) => p.status === "published").length;

    // Time series: weekly buckets (monthly for all time).
    const weekly = r.days !== Infinity;
    const buckets = new Map<string, { engagement: number; reach: number }>();
    for (const p of posts) {
      const d = new Date(p.created_at);
      let label: string;
      if (weekly) {
        const start = new Date(d);
        start.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        label = `${start.getDate()}/${start.getMonth() + 1}`;
      } else {
        label = d.toLocaleDateString(undefined, { month: "short" });
      }
      const cur = buckets.get(label) ?? { engagement: 0, reach: 0 };
      cur.engagement += p.likes + p.comments + p.shares;
      cur.reach += p.reach;
      buckets.set(label, cur);
    }
    const series = Array.from(buckets.entries())
      .map(([label, v]) => ({ label, ...v }))
      .reverse();

    // Engagement by platform.
    const platform = new Map<string, number>();
    for (const p of posts) {
      const eng = p.likes + p.comments + p.shares;
      for (const pf of p.platforms) {
        platform.set(pf, (platform.get(pf) ?? 0) + eng);
      }
    }
    const byPlatform = PLATFORMS.filter((p) => platform.has(p)).map((p) => ({
      label: p,
      value: platform.get(p) ?? 0,
    }));

    const topPosts = [...posts]
      .sort((a, b) => b.likes + b.comments + b.shares - (a.likes + a.comments + a.shares))
      .slice(0, 5);

    return {
      total: posts.length,
      published,
      likes,
      comments,
      shares,
      reach,
      engagement,
      rate,
      series,
      byPlatform,
      topPosts,
    };
  }, [data, range]);

  const empty = !isLoading && stats.total === 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Insights</p>
          <h1 className="mt-2 font-display text-4xl">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            How your content performs across every connected account.
          </p>
        </div>
        <div className="flex gap-1 rounded-md border border-border p-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={cn(
                "rounded-sm px-3 py-1.5 text-xs transition-colors",
                range === r.key
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Eye}
          label="Reach"
          value={stats.reach}
          hint={`${stats.total} post${stats.total === 1 ? "" : "s"} in range`}
          loading={isLoading}
        />
        <Kpi
          icon={Heart}
          label="Engagement"
          value={stats.engagement}
          hint="likes + comments + shares"
          loading={isLoading}
        />
        <Kpi
          icon={TrendingUp}
          label="Engagement rate"
          value={Number(stats.rate.toFixed(1))}
          suffix="%"
          hint="of everyone reached"
          loading={isLoading}
          accent
        />
        <Kpi
          icon={CalendarDays}
          label="Published"
          value={stats.published}
          hint="went live"
          loading={isLoading}
        />
      </section>

      {empty ? (
        <div className="surface flex flex-col items-center gap-4 p-14 text-center">
          <Sparkles className="size-6 text-amber" />
          <p className="font-display text-2xl">No data in this period yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Schedule your first post from the calendar — once it's live, reach and engagement
            show up here automatically.
          </p>
          <div className="flex gap-2">
            <Button asChild>
              <Link to="/calendar">Open calendar</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/ai-studio">Try AI Studio</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-3">
            <div className="surface p-6 lg:col-span-2">
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg">Engagement over time</h2>
                <span className="text-xs text-muted-foreground">
                  {range === "30" ? "weekly" : range === "90" ? "weekly" : "monthly"}
                </span>
              </div>
              <div className="mt-6 h-64">
                {isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.series} margin={{ left: -20, right: 8 }}>
                      <defs>
                        <linearGradient id="anl" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--amber)" stopOpacity={0.45} />
                          <stop offset="100%" stopColor="var(--amber)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        stroke="var(--muted-foreground)"
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        stroke="var(--muted-foreground)"
                        tickFormatter={fmt}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--popover)",
                          border: "1px solid var(--border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="engagement"
                        name="Engagement"
                        stroke="var(--amber)"
                        strokeWidth={2}
                        fill="url(#anl)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="mt-6 grid grid-cols-3 gap-4 rule-top pt-5">
                <Mini icon={Heart} label="Likes" value={stats.likes} />
                <Mini icon={MessageCircle} label="Comments" value={stats.comments} />
                <Mini icon={Share2} label="Shares" value={stats.shares} />
              </div>
            </div>

            <div className="surface p-6">
              <h2 className="text-lg">Engagement by platform</h2>
              {isLoading ? (
                <Skeleton className="mt-6 h-56 w-full" />
              ) : stats.byPlatform.length ? (
                <>
                  <div className="mt-6 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.byPlatform} margin={{ left: -24, right: 8 }}>
                        <CartesianGrid stroke="var(--border)" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                          stroke="var(--muted-foreground)"
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          fontSize={12}
                          stroke="var(--muted-foreground)"
                          tickFormatter={fmt}
                        />
                        <Tooltip
                          cursor={{ fill: "var(--secondary)" }}
                          contentStyle={{
                            background: "var(--popover)",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Bar dataKey="value" name="Engagement" fill="var(--teal)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-4 text-xs text-muted-foreground">
                    Posts can go to multiple platforms, so a post counts towards each one.
                  </p>
                </>
              ) : (
                <p className="mt-6 text-sm text-muted-foreground">
                  No platform data yet.
                </p>
              )}
            </div>
          </section>

          <section className="surface p-6">
            <div className="flex items-center gap-2">
              <Trophy className="size-4 text-amber" />
              <h2 className="text-lg">Top performing posts</h2>
            </div>
            {isLoading ? (
              <div className="mt-6 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : stats.topPosts.length ? (
              <ol className="mt-6 divide-y divide-border">
                {stats.topPosts.map((p, i) => {
                  const eng = p.likes + p.comments + p.shares;
                  return (
                    <li key={p.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                      <span className="font-display text-xl text-muted-foreground">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{p.content || "Untitled post"}</p>
                        <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                          {p.platforms.join(" · ") || "no platform"}
                        </p>
                      </div>
                      <div className="hidden gap-5 text-xs text-muted-foreground sm:flex">
                        <span className="flex items-center gap-1">
                          <Eye className="size-3" /> {fmt(p.reach)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="size-3" /> {fmt(p.likes)}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-sm bg-accent px-2 py-1 text-xs text-accent-foreground">
                        {fmt(eng)} eng
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-6 text-sm text-muted-foreground">Nothing published yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
  suffix,
  loading,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  hint: string;
  suffix?: string;
  loading: boolean;
  accent?: boolean | undefined;
}) {
  return (
    <div className="surface lift p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className={accent ? "size-4 text-amber" : "size-4 text-muted-foreground"} />
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-9 w-20" />
      ) : (
        <p className="mt-3 font-display text-4xl">
          {typeof value === "number" && !Number.isInteger(value)
            ? value.toLocaleString(undefined, { maximumFractionDigits: 1 })
            : (value ?? 0).toLocaleString()}
          {suffix}
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Mini({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
}) {
  return (
    <div>
      <Icon className="size-4 text-muted-foreground" />
      <p className="mt-2 text-xl">{fmt(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
