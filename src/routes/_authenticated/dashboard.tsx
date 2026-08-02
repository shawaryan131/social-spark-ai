import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  FileText,
  CalendarClock,
  Link2,
  Sparkles,
  TrendingUp,
  Heart,
  MessageCircle,
  Share2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview · Quillpost" },
      {
        name: "description",
        content: "Track posts, scheduled content, connected accounts and AI credits at a glance.",
      },
      { property: "og:title", content: "Overview · Quillpost" },
      { property: "og:description", content: "Your social publishing command centre." },
    ],
  }),
  component: Dashboard,
});

const ENGAGEMENT = [
  { day: "Mon", rate: 3.1, reach: 4200 },
  { day: "Tue", rate: 4.4, reach: 5100 },
  { day: "Wed", rate: 3.8, reach: 4800 },
  { day: "Thu", rate: 5.6, reach: 7300 },
  { day: "Fri", rate: 6.2, reach: 8100 },
  { day: "Sat", rate: 4.9, reach: 6400 },
  { day: "Sun", rate: 5.4, reach: 6900 },
];

const FOLLOWERS = [
  { m: "Mar", f: 8200 },
  { m: "Apr", f: 9100 },
  { m: "May", f: 10400 },
  { m: "Jun", f: 11800 },
  { m: "Jul", f: 13900 },
  { m: "Aug", f: 15600 },
];

const PERFORMANCE = [
  { label: "Reels", value: 82 },
  { label: "Carousel", value: 64 },
  { label: "Single", value: 41 },
  { label: "Text", value: 28 },
  { label: "Story", value: 55 },
];

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [posts, accounts, profile, activity] = await Promise.all([
        supabase.from("posts").select("id,status,likes,comments,shares"),
        supabase.from("social_accounts").select("id"),
        supabase.from("profiles").select("ai_credits,display_name").maybeSingle(),
        supabase
          .from("activity_log")
          .select("id,action,detail,created_at")
          .order("created_at", { ascending: false })
          .limit(6),
      ]);
      const rows = posts.data ?? [];
      return {
        total: rows.length,
        scheduled: rows.filter((p) => p.status === "scheduled").length,
        accounts: accounts.data?.length ?? 0,
        credits: profile.data?.ai_credits ?? 0,
        name: profile.data?.display_name ?? "there",
        likes: rows.reduce((a, p) => a + (p.likes ?? 0), 0),
        comments: rows.reduce((a, p) => a + (p.comments ?? 0), 0),
        shares: rows.reduce((a, p) => a + (p.shares ?? 0), 0),
        activity: activity.data ?? [],
      };
    },
  });

  return (
    <div className="space-y-10">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 sm:flex sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Overview</p>
          <h1 className="mt-2 truncate font-display text-4xl">
            {isLoading ? "Loading…" : `Hello, ${data?.name}`}
          </h1>
        </div>
        <p className="shrink-0 text-sm text-muted-foreground">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={FileText}
          label="Total posts"
          value={data?.total}
          loading={isLoading}
          hint="all time"
        />
        <Stat
          icon={CalendarClock}
          label="Scheduled"
          value={data?.scheduled}
          loading={isLoading}
          hint="in queue"
        />
        <Stat
          icon={Link2}
          label="Accounts"
          value={data?.accounts}
          loading={isLoading}
          hint="connected"
        />
        <Stat
          icon={Sparkles}
          label="AI credits"
          value={data?.credits}
          loading={isLoading}
          hint="remaining"
          accent
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface lg:col-span-2 p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg">Engagement rate</h2>
            <span className="text-xs text-muted-foreground">last 7 days</span>
          </div>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ENGAGEMENT} margin={{ left: -20, right: 8 }}>
                <defs>
                  <linearGradient id="eng" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--amber)" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="var(--amber)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="day"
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
                  dataKey="rate"
                  stroke="var(--amber)"
                  strokeWidth={2}
                  fill="url(#eng)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface p-6">
          <h2 className="text-lg">Followers</h2>
          <p className="mt-1 flex items-center gap-1 text-xs text-teal">
            <TrendingUp className="size-3" /> +18.4% this quarter
          </p>
          <div className="mt-6 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={FOLLOWERS} margin={{ left: -24, right: 8 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="m"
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
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="f"
                  stroke="var(--teal)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="surface p-6 lg:col-span-2">
          <h2 className="text-lg">Post performance by format</h2>
          <div className="mt-6 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={PERFORMANCE} margin={{ left: -24, right: 8 }}>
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
                <Bar dataKey="value" fill="var(--foreground)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 rule-top pt-5">
            <Mini icon={Heart} label="Likes" value={data?.likes ?? 0} />
            <Mini icon={MessageCircle} label="Comments" value={data?.comments ?? 0} />
            <Mini icon={Share2} label="Shares" value={data?.shares ?? 0} />
          </div>
        </div>

        <div className="surface p-6">
          <h2 className="text-lg">Recent activity</h2>
          <ol className="mt-6 space-y-5">
            {isLoading ? (
              <>
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </>
            ) : data?.activity.length ? (
              data.activity.map((a) => (
                <li key={a.id} className="relative pl-5">
                  <span className="absolute left-0 top-1.5 size-2 rounded-full bg-amber" />
                  <p className="text-sm">{a.action}</p>
                  {a.detail ? (
                    <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
                  ) : null}
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {new Date(a.created_at).toLocaleString()}
                  </p>
                </li>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                No activity yet. Generate something in AI Studio to start your timeline.
              </p>
            )}
          </ol>
        </div>
      </section>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  hint,
  loading,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: number | undefined;
  hint: string;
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
        <p className="mt-3 font-display text-4xl">{value ?? 0}</p>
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
      <p className="mt-2 text-xl">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
