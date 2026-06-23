import { Telegraf, Markup, Context } from 'telegraf';
import { db } from '../db/client.js';
import { leads } from '../db/schema.js';
import { eq, desc } from 'drizzle-orm';
import dotenv from 'dotenv';
import { runFetch } from './fetch.js';
import fs from 'fs';
import { execSync } from 'child_process';

dotenv.config();

export async function runBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error('❌ TELEGRAM_BOT_TOKEN is not set in .env');
    return;
  }

  const bot = new Telegraf(token);

  async function sendNextLead(ctx: Context) {
    const result = await db.select()
      .from(leads)
      .where(eq(leads.status, 'new'))
      .orderBy(desc(leads.score))
      .limit(1);

    const nextLead = result[0];

    if (!nextLead) {
      await ctx.reply('🎉 No new leads to review!');
      return;
    }

    const message = `*${nextLead.title}*\n\n` +
      `Source: [${nextLead.source}](${nextLead.sourceUrl})\n` +
      `Author: ${nextLead.author}\n` +
      `Score: ${nextLead.score}\n` +
      `Keywords: ${nextLead.matchedKeywords.join(', ')}\n\n` +
      `${nextLead.content.substring(0, 500)}...`;

    await ctx.reply(message, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        Markup.button.callback('✅ Contacted', `contact_${nextLead.id}`),
        Markup.button.callback('🗑 Archive', `archive_${nextLead.id}`)
      ])
    });
  }

  async function handleExport(ctx: any, format: string) {
    try {
      await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
      await ctx.reply(`⏳ Generating ${format.toUpperCase()} export...`);
      const allLeads = await db.select().from(leads).orderBy(desc(leads.score));
      if (!fs.existsSync('data/exports')) fs.mkdirSync('data/exports', { recursive: true });
      
      let fileName = '';
      if (format === 'csv') {
        const headers = ['id', 'source', 'title', 'score', 'status', 'url', 'author', 'created_at'];
        const csvContent = [
          headers.join(','),
          ...allLeads.map(l => [
            l.id,
            l.source,
            `"${l.title.replace(/"/g, '""')}"`,
            l.score,
            l.status,
            l.sourceUrl,
            l.author,
            l.createdAt.toISOString()
          ].join(','))
        ].join('\n');
        fileName = 'data/exports/telegram_export.csv';
        fs.writeFileSync(fileName, csvContent);
      } else if (format === 'json') {
        fileName = 'data/exports/telegram_export.json';
        fs.writeFileSync(fileName, JSON.stringify(allLeads, null, 2));
      } else if (format === 'md') {
        fileName = 'data/exports/telegram_export.md';
        const mdContent = [
          `# All Leads Export`,
          `Generated on: ${new Date().toLocaleString()}`,
          `Total: ${allLeads.length}`,
          '',
          ...allLeads.map(l => `
## [${l.score}] ${l.title}
- **Author:** ${l.author}
- **Source:** ${l.source}
- **Status:** ${l.status}
- **URL:** ${l.sourceUrl}
- **Matched:** ${l.matchedKeywords.join(', ')}

### Content
${l.content.slice(0, 300)}${l.content.length > 300 ? '...' : ''}

---
`)
        ].join('\n');
        fs.writeFileSync(fileName, mdContent);
      }
      
      await ctx.replyWithDocument({ source: fs.createReadStream(fileName), filename: `leads_export.${format}` });
    } catch (e: any) {
      await ctx.reply(`❌ Export failed: ${e.message}`);
    }
  }

  // Set the Telegram "Menu" button commands
  try {
    await bot.telegram.setMyCommands([
      { command: 'start', description: 'Restart the bot and show menu' },
      { command: 'help', description: 'List all available commands' },
      { command: 'review', description: 'Fetch the next lead to review' },
      { command: 'fetch', description: 'Run the fetcher to grab new leads' },
      { command: 'export', description: 'Export all leads to CSV' },
      { command: 'setup', description: 'Initialize the database' }
    ]);
  } catch (err) {
    console.error('Failed to set Telegram commands:', err);
  }

  bot.command('start', (ctx: Context) => {
    ctx.reply(
      'Welcome to the Leads Bot! Select an action below or use the menu:\n\nType /help to see all commands.',
      Markup.keyboard([
        ['🔍 Review Next Lead', '🚀 Fetch New Leads'],
        ['📊 Export Leads', '🧹 Clear Database'],
        ['⚙️ Setup Database', '❓ Help']
      ]).resize()
    );
  });

  bot.help((ctx: Context) => {
    ctx.reply(
      '🤖 *Available Commands:*\n\n' +
      '*/start* - Show the main menu and persistent keyboard\n' +
      '*/review* - Fetch the highest-scoring new lead for review\n' +
      '*/fetch* - Scan all sources for new leads now\n' +
      '*/export* - Choose a format to download all leads\n' +
      '*/clear* - Delete all leads from the database\n' +
      '*/setup* - Initialize the database (if needed)\n' +
      '*/help* - Show this message\n\n' +
      'You can also use the *Menu* button next to the chat input.',
      { parse_mode: 'Markdown' }
    );
  });
  
  bot.hears('🔍 Review Next Lead', async (ctx: Context) => {
    await sendNextLead(ctx);
  });

  bot.hears('🚀 Fetch New Leads', async (ctx: Context) => {
    await ctx.reply('🚀 Fetching leads in the background. This might take a minute...');
    try {
      await runFetch(true);
      await ctx.reply('✅ Fetch complete! Use /review to see what we found.');
    } catch (e: any) {
      await ctx.reply(`❌ Fetch failed: ${e.message}`);
    }
  });

  bot.hears('📊 Export Leads', async (ctx: Context) => {
    await ctx.reply('Select an export format for all your leads:', {
      ...Markup.inlineKeyboard([
        Markup.button.callback('📊 CSV', 'export_csv'),
        Markup.button.callback('💻 JSON', 'export_json'),
        Markup.button.callback('📝 Markdown', 'export_md')
      ])
    });
  });

  bot.hears('🧹 Clear Database', async (ctx: Context) => {
    await ctx.reply('⚠️ Are you sure you want to delete ALL leads? This cannot be undone.', {
      ...Markup.inlineKeyboard([
        Markup.button.callback('✅ Yes, Clear DB', 'confirm_clear_db'),
        Markup.button.callback('❌ Cancel', 'cancel_clear_db')
      ])
    });
  });

  bot.action('confirm_clear_db', async (ctx: Context) => {
    try {
      await db.delete(leads);
      await ctx.editMessageText('✅ Database has been completely cleared.');
    } catch (e: any) {
      await ctx.editMessageText(`❌ Failed to clear database: ${e.message}`);
    }
  });

  bot.action('cancel_clear_db', async (ctx: Context) => {
    await ctx.editMessageText('✅ Operation cancelled. Your database is safe.');
  });

  bot.command('clear', async (ctx: Context) => {
    await ctx.reply('⚠️ Are you sure you want to delete ALL leads? This cannot be undone.', {
      ...Markup.inlineKeyboard([
        Markup.button.callback('✅ Yes, Clear DB', 'confirm_clear_db'),
        Markup.button.callback('❌ Cancel', 'cancel_clear_db')
      ])
    });
  });

  bot.hears('⚙️ Setup Database', async (ctx: Context) => {
    await ctx.reply('⚙️ Running database setup...');
    try {
      execSync('pnpm drizzle-kit push');
      await ctx.reply('✅ Database setup complete!');
    } catch (e: any) {
      await ctx.reply(`❌ Setup failed: ${e.message}`);
    }
  });

  bot.hears('❓ Help', (ctx: Context) => {
    ctx.reply(
      '🤖 *Available Commands:*\n\n' +
      '*/start* - Show the main menu and persistent keyboard\n' +
      '*/review* - Fetch the highest-scoring new lead for review\n' +
      '*/fetch* - Scan all sources for new leads now\n' +
      '*/export* - Choose a format to download all leads\n' +
      '*/setup* - Initialize the database (if needed)\n' +
      '*/help* - Show this message\n\n' +
      'You can also use the *Menu* button next to the chat input.',
      { parse_mode: 'Markdown' }
    );
  });

  bot.command('review', async (ctx: Context) => {
    await sendNextLead(ctx);
  });

  bot.command('fetch', async (ctx: Context) => {
    await ctx.reply('🚀 Fetching leads in the background. This might take a minute...');
    try {
      await runFetch(true);
      await ctx.reply('✅ Fetch complete! Use /review to see what we found.');
    } catch (e: any) {
      await ctx.reply(`❌ Fetch failed: ${e.message}`);
    }
  });

  bot.command('export', async (ctx: Context) => {
    await ctx.reply('Select an export format for all your leads:', {
      ...Markup.inlineKeyboard([
        Markup.button.callback('📊 CSV', 'export_csv'),
        Markup.button.callback('💻 JSON', 'export_json'),
        Markup.button.callback('📝 Markdown', 'export_md')
      ])
    });
  });

  bot.action('export_csv', async (ctx: Context) => await handleExport(ctx, 'csv'));
  bot.action('export_json', async (ctx: Context) => await handleExport(ctx, 'json'));
  bot.action('export_md', async (ctx: Context) => await handleExport(ctx, 'md'));

  bot.command('setup', async (ctx: Context) => {
    await ctx.reply('⚙️ Running database setup...');
    try {
      execSync('pnpm drizzle-kit push');
      await ctx.reply('✅ Database setup complete!');
    } catch (e: any) {
      await ctx.reply(`❌ Setup failed: ${e.message}`);
    }
  });

  bot.action(/contact_(.+)/, async (ctx: Context & { match: RegExpExecArray }) => {
    const leadId = ctx.match[1];
    await db.update(leads).set({ status: 'contacted' }).where(eq(leads.id, leadId));
    
    // Remove buttons to prevent clicking again
    try {
      await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch (e) {}

    await sendNextLead(ctx);
  });

  bot.action(/archive_(.+)/, async (ctx: Context & { match: RegExpExecArray }) => {
    const leadId = ctx.match[1];
    await db.update(leads).set({ status: 'archived' }).where(eq(leads.id, leadId));
    
    try {
      await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch (e) {}

    await sendNextLead(ctx);
  });

  bot.launch();
  console.log('🤖 Telegram Interactive Bot is running. Press CTRL+C to stop.');

  // Enable graceful stop
  process.once('SIGINT', () => {
    bot.stop('SIGINT');
    process.exit(0);
  });
  process.once('SIGTERM', () => {
    bot.stop('SIGTERM');
    process.exit(0);
  });
}
