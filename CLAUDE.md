# Morning Idea Research Agent

## What This Agent Does

This agent runs every morning at 7 AM UTC. It:
1. Scrapes Product Hunt, Reddit (r/SideProject, r/artificial), and Indie Hackers for trending posts
2. Sends the scraped content to Claude API with a structured prompt
3. Receives 6-8 product ideas formatted as JSON
4. Formats and delivers the ideas to a Telegram chat

## Architecture

```
src/
├── trigger/
│   └── morningResearch.ts   ← Trigger.dev scheduled task (7 AM daily cron)
├── scrapers/
│   └── index.ts             ← Firecrawl-based scrapers for all 4 sources
├── ai/
│   └── ideaGenerator.ts     ← Claude API prompt + response parser
├── delivery/
│   └── telegram.ts          ← Telegram bot message formatter + sender
└── types/
    └── index.ts             ← Shared TypeScript interfaces
```

## Claude API Prompt Design

The prompt in `src/ai/ideaGenerator.ts` is designed to:
- Stay in the scope of AI Automation, SaaS, Developer Tools, No-Code
- Enforce build time between 3-14 days only
- Require specific monetization angles (not vague "freemium")
- Return structured JSON for reliable parsing
- Sort ideas by hotScore descending

### Modifying the Focus Areas
Edit the `SYSTEM_PROMPT` constant in `src/ai/ideaGenerator.ts` to change:
- Product categories (currently: AI Automation, SaaS, Developer Tools, No-Code)
- Build time window (currently: 3-14 days)
- Monetization requirements

### Adjusting Idea Count
Change the `generate exactly 6 quick-build product ideas` line in `buildUserPrompt()` and the `.slice(0, 8)` at the end of `generateIdeas()`.

## Cron Schedule

The cron `0 7 * * *` fires at 7:00 AM UTC daily.

| Target timezone | UTC offset | Cron to use |
|----------------|------------|-------------|
| 7 AM UTC       | +0         | `0 7 * * *` |
| 7 AM IST       | +5:30      | `30 1 * * *`|
| 7 AM EST       | -5         | `0 12 * * *`|
| 7 AM PST       | -8         | `0 15 * * *`|

Update the cron string in `src/trigger/morningResearch.ts`.

## Required Environment Variables

| Variable | Where to get it |
|----------|----------------|
| `TRIGGER_SECRET_KEY` | Trigger.dev dashboard → Project Settings |
| `FIRECRAWL_API_KEY` | firecrawl.dev → API Keys |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys |
| `TELEGRAM_BOT_TOKEN` | @BotFather on Telegram → /newbot |
| `TELEGRAM_CHAT_ID` | Message your bot, then GET /getUpdates |

## Adding New Scrape Sources

1. Add a new entry to the `Source` union type in `src/types/index.ts`
2. Write a new scraper function in `src/scrapers/index.ts` following the pattern of existing scrapers
3. Add it to the `Promise.allSettled` array in `scrapeAllSources()`

## Telegram Message Format

Each idea block contains:
- Bold title
- Italic tagline
- Problem description
- Tech stack (inline code)
- Build time
- Monetization strategy
- Hot score with fire emoji bar

Messages over 4096 chars are automatically split into multiple messages.

## Manual Trigger

You can trigger the agent manually from the Trigger.dev dashboard using the `morning-idea-research-manual` task, or via the CLI:

```bash
npx trigger.dev@latest run morning-idea-research-manual
```

## Common Issues

**Scraper returns empty posts**: Firecrawl's markdown output varies by site. Check the raw markdown in logs and adjust the parser regex in `src/scrapers/index.ts`.

**Claude returns invalid JSON**: The response strips markdown fences automatically. If parsing fails, check the raw Claude output in logs. Consider adding `"thinking": true` for better structured output on complex prompts.

**Telegram message fails**: Verify your bot has started a conversation with your chat ID. The bot must receive at least one `/start` message before it can send outbound messages.
