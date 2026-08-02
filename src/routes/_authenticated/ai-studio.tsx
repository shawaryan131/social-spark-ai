import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  Sparkles,
  Hash,
  RefreshCw,
  Wand2,
  Smile,
  Lightbulb,
  CalendarRange,
  Languages,
  Clock,
  ImageIcon,
  Copy,
  Loader2,
} from "lucide-react";
import { runAiTool, type AiTool } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ai-studio")({
  head: () => ({
    meta: [
      { title: "AI Studio · Quillpost" },
      {
        name: "description",
        content:
          "Generate captions, hashtags, tone rewrites, translations and content calendars with AI.",
      },
      { property: "og:title", content: "AI Studio · Quillpost" },
      {
        property: "og:description",
        content: "Eleven AI writing tools built for social teams.",
      },
    ],
  }),
  component: AiStudio,
});

type ToolDef = {
  id: AiTool;
  name: string;
  blurb: string;
  icon: React.ElementType;
  placeholder: string;
  options?: { label: string; values: string[] };
};

const TOOLS: ToolDef[] = [
  {
    id: "caption",
    name: "Caption generator",
    blurb: "Three ready-to-post captions",
    icon: Sparkles,
    placeholder: "Launch of our winter candle collection, cosy and hand-poured",
  },
  {
    id: "hashtags",
    name: "Hashtag generator",
    blurb: "Reach, niche and branded sets",
    icon: Hash,
    placeholder: "Sustainable running shoes for city commuters",
  },
  {
    id: "rewrite",
    name: "Content rewriter",
    blurb: "Sharper version of your draft",
    icon: RefreshCw,
    placeholder: "Paste the post you want improved…",
  },
  {
    id: "tone",
    name: "Tone converter",
    blurb: "Shift the voice, keep the point",
    icon: Wand2,
    placeholder: "We just shipped a big update to our dashboard.",
    options: {
      label: "Tone",
      values: [
        "Professional",
        "Casual",
        "Funny",
        "Motivational",
        "Luxury",
        "Corporate",
        "Gen-Z",
      ],
    },
  },
  {
    id: "emoji",
    name: "Emoji suggestions",
    blurb: "Sets that fit the mood",
    icon: Smile,
    placeholder: "Morning yoga class announcement",
  },
  {
    id: "ideas",
    name: "Post idea generator",
    blurb: "Eight hooks to work from",
    icon: Lightbulb,
    placeholder: "Independent coffee roastery in Kolkata",
  },
  {
    id: "calendar",
    name: "Content calendar",
    blurb: "A seven-day plan",
    icon: CalendarRange,
    placeholder: "B2B SaaS for freelance designers, LinkedIn + Instagram",
  },
  {
    id: "translate",
    name: "Translation",
    blurb: "Natural, not literal",
    icon: Languages,
    placeholder: "Paste the post to translate…",
    options: { label: "Language", values: ["English", "Hindi", "Bengali"] },
  },
  {
    id: "besttime",
    name: "Best posting time",
    blurb: "When your audience shows up",
    icon: Clock,
    placeholder: "Gen-Z fashion audience in India, mostly Instagram Reels",
  },
  {
    id: "imageprompt",
    name: "Image prompt",
    blurb: "Prompts for your visual",
    icon: ImageIcon,
    placeholder: "Hero shot for a matcha latte product launch",
  },
];

function AiStudio() {
  const [active, setActive] = useState<ToolDef>(TOOLS[0]!);
  const [prompt, setPrompt] = useState("");
  const [option, setOption] = useState<string | undefined>(undefined);
  const [result, setResult] = useState("");
  const run = useServerFn(runAiTool);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () =>
      run({
        data: {
          tool: active.id,
          prompt,
          ...(option ? { option } : {}),
        },
      }),
    onSuccess: (data) => {
      setResult(data.result);
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Generation failed");
    },
  });

  function pick(tool: ToolDef) {
    setActive(tool);
    setResult("");
    setOption(tool.options ? tool.options.values[0] : undefined);
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">AI Studio</p>
        <h1 className="mt-2 font-display text-4xl">Ten tools, one desk</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Every generation costs one AI credit and is saved to your history.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <nav className="space-y-1.5">
          {TOOLS.map((tool) => (
            <button
              key={tool.id}
              onClick={() => pick(tool)}
              className={cn(
                "flex w-full items-start gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                active.id === tool.id
                  ? "border-foreground bg-accent text-accent-foreground"
                  : "border-transparent hover:bg-secondary",
              )}
            >
              <tool.icon className="mt-0.5 size-4 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate text-sm">{tool.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{tool.blurb}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="space-y-4">
          <div className="surface p-6">
            <h2 className="text-lg">{active.name}</h2>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={active.placeholder}
              rows={5}
              maxLength={4000}
              className="mt-4 resize-none"
            />

            {active.options ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {active.options.values.map((value) => (
                  <button
                    key={value}
                    onClick={() => setOption(value)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition-colors",
                      (option ?? active.options!.values[0]) === value
                        ? "border-foreground bg-foreground text-background"
                        : "border-border hover:bg-secondary",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-5 flex items-center justify-between gap-4">
              <span className="text-xs text-muted-foreground">{prompt.length}/4000</span>
              <Button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending || !prompt.trim()}
              >
                {mutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Sparkles className="size-4" />
                )}
                Generate
              </Button>
            </div>
          </div>

          <div className="surface min-h-48 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm uppercase tracking-[0.14em] text-muted-foreground">Result</h3>
              {result ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void navigator.clipboard.writeText(result);
                    toast.success("Copied");
                  }}
                >
                  <Copy className="size-3.5" />
                  Copy
                </Button>
              ) : null}
            </div>

            {mutation.isPending ? (
              <div className="mt-5 space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-11/12" />
                <Skeleton className="h-4 w-9/12" />
                <Skeleton className="h-4 w-10/12" />
              </div>
            ) : result ? (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{result}</p>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Your generated copy will appear here.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
