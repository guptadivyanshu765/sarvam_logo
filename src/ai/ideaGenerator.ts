import Anthropic from "@anthropic-ai/sdk";
import { ProductIdea, ScrapeResult } from "../types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const SYSTEM_PROMPT = `You are an expert product strategist and startup advisor specializing in:
- AI Automation tools
- SaaS products
- Developer Tools
- No-Code / Low-Code platforms

Your job is to analyze trending content from startup and tech communities and generate actionable,
quick-build product ideas. You focus ONLY on ideas that can be realistically built in 3-14 days
by a solo developer or small team.

Rules:
- Every idea must have a clear monetization angle (not just "freemium")
- Build time must be between 3 and 14 days — reject anything more complex
- Tech stacks should use modern, well-supported tools
- Hot score reflects current market timing + problem severity + ease of monetization
- Be brutally honest about what's achievable quickly`;

function buildUserPrompt(sources: ScrapeResult[]): string {
  const sourcesSummary = sources.map((s) => {
    const topPosts = s.posts.slice(0, 10);
    const postsText = topPosts
      .map((p, i) => `  ${i + 1}. "${p.title}"${p.description ? ` — ${p.description}` : ""}`)
      .join("\n");
    return `### ${s.source.toUpperCase()} (${topPosts.length} posts)\n${postsText}`;
  }).join("\n\n");

  return `Today is ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}.

Here are today's trending posts from startup and tech communities:

${sourcesSummary}

Based on these trends, generate exactly 6 quick-build product ideas.

Return your response as a JSON array with this exact structure (no markdown, no explanation, just valid JSON):
[
  {
    "title": "Product Name",
    "tagline": "One sentence that explains the product clearly",
    "problemSolved": "2-3 sentences describing the exact pain point and who has it",
    "techStack": ["Next.js", "OpenAI API", "Stripe", "Supabase"],
    "buildTime": "5 days",
    "monetization": "Specific monetization: e.g. $19/mo subscription, $0.10/use API pricing, one-time $49 purchase",
    "hotScore": 87
  }
]

Requirements:
- buildTime must be between 3 and 14 days (e.g. "4 days", "10 days")
- hotScore must be 1-100 (reflect market timing + problem urgency + monetization clarity)
- techStack must be an array of 3-6 specific tools/frameworks
- Focus on AI Automation, SaaS, Developer Tools, or No-Code categories
- Ideas must be inspired by the trends above, not generic
- Sort by hotScore descending`;
}

export async function generateIdeas(sources: ScrapeResult[]): Promise<ProductIdea[]> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: buildUserPrompt(sources),
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== "text") {
    throw new Error("Unexpected response type from Claude API");
  }

  // Strip any accidental markdown code fences
  const rawJson = content.text.replace(/^```(?:json)?\s*/m, "").replace(/\s*```$/m, "").trim();

  let ideas: ProductIdea[];
  try {
    ideas = JSON.parse(rawJson);
  } catch {
    throw new Error(`Failed to parse Claude response as JSON: ${rawJson.slice(0, 200)}`);
  }

  if (!Array.isArray(ideas) || ideas.length === 0) {
    throw new Error("Claude returned an empty or non-array response");
  }

  // Validate and clamp fields
  return ideas
    .filter((idea) => idea.title && idea.tagline && idea.problemSolved)
    .map((idea) => ({
      ...idea,
      hotScore: Math.min(100, Math.max(1, Math.round(idea.hotScore))),
      techStack: Array.isArray(idea.techStack) ? idea.techStack : [idea.techStack],
    }))
    .slice(0, 8);
}
