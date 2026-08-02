import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, CalendarClock, BarChart3, Users } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quillpost — AI social media automation for small teams" },
      {
        name: "description",
        content:
          "Plan, write and schedule social content with AI. Captions, hashtags, tone rewrites and analytics in one calm workspace.",
      },
      { property: "og:title", content: "Quillpost — AI social media automation" },
      {
        property: "og:description",
        content: "Plan, write and schedule social content with AI in one calm workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Studio",
    body: "Ten focused tools: captions, hashtags, tone shifts, translations, calendars and image prompts.",
  },
  {
    icon: CalendarClock,
    title: "Scheduling",
    body: "Queue posts across accounts and let best-time suggestions pick the slot for you.",
  },
  {
    icon: BarChart3,
    title: "Analytics",
    body: "Engagement, reach and format performance, read at a glance instead of hunted for.",
  },
  {
    icon: Users,
    title: "Collaboration",
    body: "Draft, review and approve as a team with a shared activity timeline.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-6">
        <span className="min-w-0 truncate font-display text-2xl">Quillpost</span>
        <Link
          to="/auth"
          className="shrink-0 rounded-md border border-border px-4 py-2 text-sm transition-colors hover:bg-secondary"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-5">
        <section className="border-b border-border py-20 sm:py-28">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            AI social media automation
          </p>
          <h1 className="mt-6 max-w-3xl font-display text-5xl leading-[1.05] sm:text-7xl">
            Write a week of social posts before your coffee goes cold.
          </h1>
          <p className="mt-7 max-w-xl text-base leading-relaxed text-muted-foreground">
            Quillpost pairs a quiet, editorial workspace with AI that drafts captions, picks
            hashtags, shifts tone and plans your calendar — then schedules it all.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-md bg-foreground px-5 py-3 text-sm text-background transition-opacity hover:opacity-90"
            >
              Start writing <ArrowRight className="size-4" />
            </Link>
            <span className="text-sm text-muted-foreground">500 AI credits included.</span>
          </div>
        </section>

        <section className="grid gap-px border-b border-border bg-border sm:grid-cols-2">
          {FEATURES.map((f) => (
            <article key={f.title} className="bg-background p-8">
              <f.icon className="size-5 text-amber" />
              <h2 className="mt-5 font-display text-2xl">{f.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </article>
          ))}
        </section>

        <section className="py-20">
          <blockquote className="max-w-2xl font-display text-3xl leading-snug sm:text-4xl">
            “It replaced three tabs, two spreadsheets and the Sunday-night dread.”
          </blockquote>
          <p className="mt-5 text-sm text-muted-foreground">
            Priya N. — social lead, independent roastery
          </p>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-5 py-8 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Quillpost
        </div>
      </footer>
    </div>
  );
}
