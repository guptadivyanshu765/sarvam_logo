import FirecrawlApp from "@mendable/firecrawl-js";
import { ScrapedPost, ScrapeResult } from "../types";

const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY! });

async function scrapeProductHunt(): Promise<ScrapeResult> {
  const result = await firecrawl.scrapeUrl("https://www.producthunt.com", {
    formats: ["markdown"],
    onlyMainContent: true,
    waitFor: 2000,
  });

  if (!result.success || !result.markdown) {
    throw new Error(`ProductHunt scrape failed: ${result.error ?? "no content"}`);
  }

  const posts = parseProductHuntMarkdown(result.markdown);
  return { source: "producthunt", posts, scrapedAt: new Date().toISOString() };
}

async function scrapeRedditSideProject(): Promise<ScrapeResult> {
  const result = await firecrawl.scrapeUrl("https://www.reddit.com/r/SideProject/hot.json?limit=25", {
    formats: ["markdown"],
    onlyMainContent: true,
  });

  if (!result.success || !result.markdown) {
    throw new Error(`Reddit SideProject scrape failed: ${result.error ?? "no content"}`);
  }

  const posts = parseRedditMarkdown(result.markdown, "reddit_sideproject");
  return { source: "reddit_sideproject", posts, scrapedAt: new Date().toISOString() };
}

async function scrapeRedditArtificial(): Promise<ScrapeResult> {
  const result = await firecrawl.scrapeUrl("https://www.reddit.com/r/artificial/hot.json?limit=25", {
    formats: ["markdown"],
    onlyMainContent: true,
  });

  if (!result.success || !result.markdown) {
    throw new Error(`Reddit artificial scrape failed: ${result.error ?? "no content"}`);
  }

  const posts = parseRedditMarkdown(result.markdown, "reddit_artificial");
  return { source: "reddit_artificial", posts, scrapedAt: new Date().toISOString() };
}

async function scrapeIndieHackers(): Promise<ScrapeResult> {
  const result = await firecrawl.scrapeUrl("https://www.indiehackers.com/posts", {
    formats: ["markdown"],
    onlyMainContent: true,
    waitFor: 2000,
  });

  if (!result.success || !result.markdown) {
    throw new Error(`IndieHackers scrape failed: ${result.error ?? "no content"}`);
  }

  const posts = parseIndieHackersMarkdown(result.markdown);
  return { source: "indiehackers", posts, scrapedAt: new Date().toISOString() };
}

function parseProductHuntMarkdown(markdown: string): ScrapedPost[] {
  const posts: ScrapedPost[] = [];
  const lines = markdown.split("\n");

  // Extract product entries — PH renders as titled links with taglines
  const productPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match: RegExpExecArray | null;
  let lineIndex = 0;

  for (const line of lines) {
    lineIndex++;
    if (line.includes("producthunt.com/posts/") || line.match(/^\d+\.\s+\[/)) {
      while ((match = productPattern.exec(line)) !== null) {
        const title = match[1].trim();
        const url = match[2].trim();
        if (title.length > 3 && !title.toLowerCase().includes("sign in")) {
          // Look ahead for a tagline on the next line
          const tagline = lines[lineIndex]?.replace(/^[-*>\s]+/, "").trim() ?? "";
          posts.push({
            title,
            description: tagline,
            url: url.startsWith("http") ? url : `https://www.producthunt.com${url}`,
            source: "producthunt",
          });
        }
      }
      productPattern.lastIndex = 0;
    }
  }

  return posts.slice(0, 20);
}

function parseRedditMarkdown(
  markdown: string,
  source: "reddit_sideproject" | "reddit_artificial"
): ScrapedPost[] {
  const posts: ScrapedPost[] = [];
  const lines = markdown.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Reddit JSON feed renders titles as bold or heading links
    const titleMatch = line.match(/\*{1,2}([^*]{10,200})\*{1,2}/) ??
      line.match(/#{1,4}\s+(.{10,200})/);
    if (titleMatch) {
      const title = titleMatch[1].trim();
      const description = lines[i + 1]?.replace(/^[-*>\s]+/, "").trim() ?? "";
      const upvoteMatch = lines.slice(i, i + 5).join(" ").match(/(\d+)\s*(?:points?|upvotes?|votes?)/i);
      posts.push({
        title,
        description,
        url: `https://www.reddit.com/r/${source === "reddit_sideproject" ? "SideProject" : "artificial"}`,
        source,
        upvotes: upvoteMatch ? parseInt(upvoteMatch[1]) : undefined,
      });
    }
  }

  return posts.slice(0, 15);
}

function parseIndieHackersMarkdown(markdown: string): ScrapedPost[] {
  const posts: ScrapedPost[] = [];
  const lines = markdown.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const linkMatch = line.match(/\[([^\]]{10,200})\]\((https?:\/\/[^)]+)\)/);
    if (linkMatch && linkMatch[2].includes("indiehackers.com")) {
      posts.push({
        title: linkMatch[1].trim(),
        description: lines[i + 1]?.replace(/^[-*>\s]+/, "").trim() ?? "",
        url: linkMatch[2],
        source: "indiehackers",
      });
    }
  }

  return posts.slice(0, 15);
}

export async function scrapeAllSources(): Promise<ScrapeResult[]> {
  // Run all scrapers concurrently; capture individual failures so one bad source
  // doesn't abort the whole run.
  const results = await Promise.allSettled([
    scrapeProductHunt(),
    scrapeRedditSideProject(),
    scrapeRedditArtificial(),
    scrapeIndieHackers(),
  ]);

  const successful: ScrapeResult[] = [];

  for (const result of results) {
    if (result.status === "fulfilled") {
      successful.push(result.value);
    } else {
      console.error("Scraper failed:", result.reason);
    }
  }

  if (successful.length === 0) {
    throw new Error("All scrapers failed — aborting.");
  }

  return successful;
}
