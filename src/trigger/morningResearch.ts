import { schedules, task, retry } from "@trigger.dev/sdk/v3";
import { scrapeAllSources } from "../scrapers";
import { generateIdeas } from "../ai/ideaGenerator";
import { sendToTelegram } from "../delivery/telegram";

export const morningIdeaResearchTask = schedules.task({
  id: "morning-idea-research",
  // Runs every day at 7:00 AM UTC — adjust the timezone offset in your Trigger.dev dashboard
  // if you want 7 AM in a different timezone (e.g. IST = 01:30 UTC, PST = 15:00 UTC)
  cron: "0 7 * * *",
  maxDuration: 300, // 5 minutes max
  run: async (payload) => {
    console.log("Morning Idea Research Agent starting", { scheduledAt: payload.timestamp });

    // Step 1: Scrape all sources
    const scrapeResults = await retry.onThrow(
      async () => scrapeAllSources(),
      { maxAttempts: 3, factor: 2, minTimeoutInMs: 2000 }
    );

    const totalPosts = scrapeResults.reduce((sum, r) => sum + r.posts.length, 0);
    console.log(`Scraped ${totalPosts} posts from ${scrapeResults.length} sources`);

    // Step 2: Generate ideas via Claude
    const ideas = await retry.onThrow(
      async () => generateIdeas(scrapeResults),
      { maxAttempts: 2, factor: 2, minTimeoutInMs: 3000 }
    );

    console.log(`Generated ${ideas.length} product ideas`);

    // Step 3: Send to Telegram
    await sendToTelegram(ideas);

    console.log("Morning Idea Research Agent complete");

    return {
      success: true,
      sourcesScraped: scrapeResults.length,
      postsAnalyzed: totalPosts,
      ideasGenerated: ideas.length,
      ideas: ideas.map((i) => ({ title: i.title, hotScore: i.hotScore })),
    };
  },
});

// Also export as a standalone task so you can trigger it manually from the dashboard
export const runOnDemandTask = task({
  id: "morning-idea-research-manual",
  maxDuration: 300,
  run: async () => {
    const scrapeResults = await scrapeAllSources();
    const ideas = await generateIdeas(scrapeResults);
    await sendToTelegram(ideas);
    return { success: true, ideasGenerated: ideas.length };
  },
});
