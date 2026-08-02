import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AiTool =
  | "caption"
  | "hashtags"
  | "rewrite"
  | "tone"
  | "emoji"
  | "ideas"
  | "calendar"
  | "translate"
  | "besttime"
  | "imageprompt";

const SYSTEM_PROMPTS: Record<AiTool, string> = {
  caption:
    "You are a senior social media copywriter. Write 3 scroll-stopping captions for the given topic. Number them 1-3. Keep each under 40 words. No preamble.",
  hashtags:
    "You generate hashtag sets. Return 3 groups: High reach, Niche, Branded. 8 hashtags each, space separated, lowercase. No preamble.",
  rewrite:
    "Rewrite the given social post to be clearer, punchier and more engaging while keeping the original meaning. Return only the rewritten post.",
  tone: "Rewrite the given text in the requested tone. Return only the rewritten text.",
  emoji:
    "Suggest emoji sets for the given post. Return 4 lines, each a short label followed by 5-8 fitting emojis. No preamble.",
  ideas:
    "Generate 8 specific, original social media post ideas for the given brand or niche. One per line, numbered, each with a hook. No preamble.",
  calendar:
    "Create a 7-day content calendar. For each day return: Day - Platform - Format - Hook. Plain text lines only. No preamble.",
  translate:
    "Translate the given social post into the requested language, keeping tone, slang energy and emojis natural for native speakers. Return only the translation.",
  besttime:
    "Act as a social analytics expert. Recommend the best posting times for the described audience and platform. Return a short table-like list of day + time windows + a one-line reason each.",
  imageprompt:
    "Write 3 detailed image-generation prompts for the described post. Include subject, composition, lighting, style, aspect ratio. Numbered. No preamble.",
};

export const runAiTool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tool: AiTool; prompt: string; option?: string }) => {
    if (!input?.prompt?.trim()) throw new Error("Please enter something first.");
    if (input.prompt.length > 4000) throw new Error("Input is too long.");
    return input;
  })
  .handler(async ({ data, context }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured.");

    const system = SYSTEM_PROMPTS[data.tool] ?? SYSTEM_PROMPTS.caption;
    const userMessage = data.option
      ? `${data.prompt}\n\nRequested option: ${data.option}`
      : data.prompt;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3.6-flash",
        messages: [
          { role: "system", content: system },
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (response.status === 429) throw new Error("Rate limit reached — try again in a moment.");
    if (response.status === 402) throw new Error("AI credits exhausted. Please top up in settings.");
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`AI request failed [${response.status}]: ${body.slice(0, 300)}`);
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const result = json.choices?.[0]?.message?.content?.trim() ?? "";

    const { supabase, userId } = context;
    await supabase.from("ai_generations").insert({
      user_id: userId,
      tool: data.tool,
      prompt: data.prompt.slice(0, 2000),
      result: result.slice(0, 8000),
      credits_used: 1,
    });
    await supabase.from("activity_log").insert({
      user_id: userId,
      action: "AI generation",
      detail: `${data.tool} · ${data.prompt.slice(0, 60)}`,
      icon: "sparkles",
    });
    const { data: profile } = await supabase
      .from("profiles")
      .select("ai_credits")
      .eq("id", userId)
      .maybeSingle();
    if (profile && profile.ai_credits > 0) {
      await supabase
        .from("profiles")
        .update({ ai_credits: profile.ai_credits - 1 })
        .eq("id", userId);
    }

    return { result };
  });
