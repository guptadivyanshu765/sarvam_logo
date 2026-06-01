# Morning Idea Research Agent

A daily agent that scrapes Product Hunt, Reddit, and Indie Hackers every morning, uses Claude to generate 6 quick-build product ideas, and sends them to your Telegram.

**Stack:** Trigger.dev · Firecrawl · Anthropic Claude · Telegram Bot · TypeScript

---

## Setup

### 1. Clone and install

```bash
git clone <your-repo>
cd morning-idea-agent
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in each value in `.env`:

| Variable | How to get it |
|---|---|
| `TRIGGER_SECRET_KEY` | [Trigger.dev dashboard](https://cloud.trigger.dev) → Project → Settings → API Keys |
| `FIRECRAWL_API_KEY` | [firecrawl.dev](https://firecrawl.dev) → sign up → API Keys |
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) → API Keys |
| `TELEGRAM_BOT_TOKEN` | Open Telegram → message `@BotFather` → `/newbot` |
| `TELEGRAM_CHAT_ID` | After creating bot, send it `/start`, then visit `https://api.telegram.org/bot<TOKEN>/getUpdates` and find `chat.id` |

### 3. Create a Trigger.dev project

1. Sign up at [cloud.trigger.dev](https://cloud.trigger.dev)
2. Create a new project
3. Copy the project slug and set it as the `project` value in `trigger.config.ts`
4. Copy your `TRIGGER_SECRET_KEY` (starts with `tr_dev_...`)

### 4. Add secrets to Trigger.dev

In the Trigger.dev dashboard under **Project → Environment Variables**, add:

- `FIRECRAWL_API_KEY`
- `ANTHROPIC_API_KEY`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

### 5. Deploy

```bash
# Run locally for testing
npx trigger.dev@latest dev

# Deploy to production
npx trigger.dev@latest deploy
```

### 6. Verify the schedule

In the Trigger.dev dashboard, go to **Schedules** and confirm `morning-idea-research` is active with cron `0 7 * * *`.

To trigger immediately for testing, click **Trigger now** on the `morning-idea-research-manual` task.

---

## Customization

### Change the run time

The cron `0 7 * * *` runs at 7 AM UTC. To change the timezone:

| 7 AM in... | Use cron |
|---|---|
| UTC | `0 7 * * *` |
| IST (India) | `30 1 * * *` |
| EST (New York) | `0 12 * * *` |
| PST (LA) | `0 15 * * *` |

Edit `src/trigger/morningResearch.ts`.

### Change focus areas

Edit `SYSTEM_PROMPT` in `src/ai/ideaGenerator.ts` to focus on different product categories.

### Add more sources

See `CLAUDE.md` → "Adding New Scrape Sources".

---

## Project Structure

```
src/
├── trigger/
│   └── morningResearch.ts   # Scheduled + manual Trigger.dev tasks
├── scrapers/
│   └── index.ts             # Firecrawl scrapers (PH, Reddit, IH)
├── ai/
│   └── ideaGenerator.ts     # Claude API prompt + JSON parser
├── delivery/
│   └── telegram.ts          # Telegram message formatter + sender
└── types/
    └── index.ts             # Shared interfaces
trigger.config.ts            # Trigger.dev project config
.env.example                 # Environment variable template
```

---

## Example Output

```
🌅 Morning Ideas — Sunday, June 1, 2025
Scraped from Product Hunt, Reddit & Indie Hackers

Here are today's 6 quick-build opportunities:

━━━━━━━━━━━━━━━━━━━━━

1. PR Review Autopilot
   AI that posts actionable GitHub PR summaries to Slack

📌 Problem
Engineers waste 20+ minutes per PR context-switching between GitHub and Slack.
Teams miss review bottlenecks until it's too late.

⚙️ Stack: `Next.js` · `GitHub API` · `OpenAI` · `Slack API`
⏱ Build time: 5 days
💰 Monetization: $15/mo per workspace

Hot Score: 91/100
🔥🔥🔥🔥🔥🔥🔥🔥🔥▪️
```

---

## License

MIT
