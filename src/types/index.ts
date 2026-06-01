export interface ScrapedPost {
  title: string;
  description: string;
  url: string;
  upvotes?: number;
  source: "producthunt" | "reddit_sideproject" | "reddit_artificial" | "indiehackers";
  tags?: string[];
}

export interface ProductIdea {
  title: string;
  tagline: string;
  problemSolved: string;
  techStack: string[];
  buildTime: string;
  monetization: string;
  hotScore: number;
}

export interface ScrapeResult {
  source: string;
  posts: ScrapedPost[];
  scrapedAt: string;
}
