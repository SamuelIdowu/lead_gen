import fetch from 'node-fetch';
import dotenv from 'dotenv';
import { ScoredLead } from '../scoring/scorer.js';

dotenv.config();

export async function sendTelegramNotification(leads: ScoredLead[]) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.warn('Telegram notification skipped: Credentials missing in .env');
    return;
  }

  if (leads.length === 0) return;

  // Send a summary of top leads (e.g., top 5)
  const topLeads = leads
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  let message = `🚀 *New High-Value Leads Found (${leads.length})*\n\n`;

  for (const lead of topLeads) {
    message += `🔹 *[${lead.score}] ${lead.title}*\n`;
    message += `📍 Source: ${lead.source}\n`;
    message += `🔗 [View Lead](${lead.sourceUrl})\n`;
    message += `🏷 Matched: ${lead.matchedKeywords.slice(0, 3).join(', ')}\n\n`;
  }

  if (leads.length > 5) {
    message += `...and ${leads.length - 5} more. Run \`leads review\` to see all.`;
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      })
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Telegram API error:', err);
    }
  } catch (error) {
    console.error('Failed to send Telegram notification:', error);
  }
}
