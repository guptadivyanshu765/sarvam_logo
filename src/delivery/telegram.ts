import TelegramBot from "node-telegram-bot-api";
import { ProductIdea } from "../types";

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN!, { polling: false });

function hotScoreBar(score: number): string {
  const filled = Math.round(score / 10);
  return "🔥".repeat(filled) + "▪️".repeat(10 - filled);
}

function formatIdea(idea: ProductIdea, index: number): string {
  const techList = idea.techStack.map((t) => `\`${t}\``).join(" · ");
  return [
    `*${index}\\. ${escapeMarkdown(idea.title)}*`,
    `_${escapeMarkdown(idea.tagline)}_`,
    ``,
    `📌 *Problem*`,
    escapeMarkdown(idea.problemSolved),
    ``,
    `⚙️ *Stack:* ${techList}`,
    `⏱ *Build time:* ${escapeMarkdown(idea.buildTime)}`,
    `💰 *Monetization:* ${escapeMarkdown(idea.monetization)}`,
    ``,
    `*Hot Score: ${idea.hotScore}/100*`,
    hotScoreBar(idea.hotScore),
  ].join("\n");
}

function formatMessage(ideas: ProductIdea[]): string {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const header = [
    `🌅 *Morning Ideas — ${escapeMarkdown(today)}*`,
    `_Scraped from Product Hunt, Reddit \\& Indie Hackers_`,
    ``,
    `Here are today's ${ideas.length} quick\\-build opportunities:`,
    ``,
    `━━━━━━━━━━━━━━━━━━━━━`,
  ].join("\n");

  const ideaBlocks = ideas
    .map((idea, i) => formatIdea(idea, i + 1))
    .join("\n\n━━━━━━━━━━━━━━━━━━━━━\n\n");

  const footer = [
    ``,
    `━━━━━━━━━━━━━━━━━━━━━`,
    `_All ideas buildable in 3\\-14 days\\. Go ship something\\! 🚀_`,
  ].join("\n");

  return `${header}\n\n${ideaBlocks}${footer}`;
}

// Telegram MarkdownV2 requires escaping these characters
function escapeMarkdown(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, (char) => `\\${char}`);
}

export async function sendToTelegram(ideas: ProductIdea[]): Promise<void> {
  const chatId = process.env.TELEGRAM_CHAT_ID!;
  const message = formatMessage(ideas);

  // Telegram has a 4096 char limit per message; split if needed
  const chunks = splitMessage(message, 4096);

  for (const chunk of chunks) {
    await bot.sendMessage(chatId, chunk, { parse_mode: "MarkdownV2" });
  }
}

function splitMessage(text: string, limit: number): string[] {
  if (text.length <= limit) return [text];

  const chunks: string[] = [];
  const separator = "\n\n━━━━━━━━━━━━━━━━━━━━━\n\n";
  const blocks = text.split(separator);
  let current = "";

  for (const block of blocks) {
    const candidate = current ? `${current}${separator}${block}` : block;
    if (candidate.length > limit) {
      if (current) chunks.push(current);
      current = block;
    } else {
      current = candidate;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}
