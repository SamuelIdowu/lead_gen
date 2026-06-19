import { Command } from 'commander';
import { runFetch } from './cli/fetch.js';
import { runReview } from './cli/review.js';
import { runExport } from './cli/export.js';
import { runBot } from './cli/bot.js';
import { runClear } from './cli/clear.js';
import { intro, outro, note, select, isCancel } from '@clack/prompts';
import { execSync } from 'child_process';
import fs from 'fs';

const program = new Command();

async function runSetup() {
  intro('Lead Bot Setup');
  
  if (!fs.existsSync('.env')) {
    note('Creating .env from .env.example...');
    fs.copyFileSync('.env.example', '.env');
    note('Please edit .env with your credentials before running fetch.');
  }

  if (!fs.existsSync('data')) {
    fs.mkdirSync('data');
  }

  note('Initializing database schema...');
  try {
    execSync('pnpm drizzle-kit push', { stdio: 'inherit' });
    outro('Setup complete! Run `leads fetch` to get started.');
  } catch (e) {
    outro('Setup failed during DB initialization. Ensure pnpm is installed.');
  }
}

async function interactiveMenu() {
  intro('Lead Bot — Personal Assistant');

  const choice = await select({
    message: 'What would you like to do?',
    options: [
      { value: 'fetch', label: '🚀 Fetch New Leads', hint: 'Scan sources for high-value matches' },
      { value: 'review', label: '👀 Review & Triage', hint: 'Go through "new" leads and mark status' },
      { value: 'export', label: '💾 Export Leads', hint: 'Generate readable JSON, CSV, and Markdown files' },
      { value: 'bot', label: '🤖 Start Telegram Bot', hint: 'Start interactive Telegram Bot to review leads' },
      { value: 'clear', label: '🧹 Clear Database', hint: 'Delete all leads from the database' },
      { value: 'setup', label: '⚙️  Run Setup', hint: 'Initialize DB and environment' },
      { value: 'exit', label: '❌ Exit', hint: 'Close the tool' }
    ],
  });

  if (isCancel(choice) || choice === 'exit') {
    outro('See you later!');
    process.exit(0);
  }

  switch (choice) {
    case 'fetch':
      await runFetch();
      break;
    case 'review':
      await runReview();
      break;
    case 'export':
      await runExport();
      break;
    case 'bot':
      await runBot();
      break;
    case 'clear':
      await runClear();
      break;
    case 'setup':
      await runSetup();
      break;
  }
  
  // Re-run the menu after action is complete
  await interactiveMenu();
}

program
  .name('leads')
  .description('Personal Lead Generation Bot — Surfacing high-value prospects from Reddit, HN, and Product Hunt')
  .version('1.0.0')
  .action(async () => {
    // If no command is provided, launch interactive mode
    if (program.args.length === 0) {
      await interactiveMenu();
    }
  });

program
  .command('fetch')
  .description('Fetch, score, and store new leads from all configured sources')
  .action(async () => {
    await runFetch();
    process.exit(0);
  });

program
  .command('review')
  .description('Enter interactive triage mode to review "new" leads and mark status')
  .action(async () => {
    await runReview();
    process.exit(0);
  });

program
  .command('export')
  .description('Export all leads to JSON, CSV, and Markdown formats')
  .action(async () => {
    await runExport();
    process.exit(0);
  });

program
  .command('bot')
  .description('Start the interactive Telegram Bot to review leads')
  .action(async () => {
    await runBot();
  });

program
  .command('setup')
  .description('Initialize the local database and environment')
  .action(async () => {
    await runSetup();
    process.exit(0);
  });

program
  .command('clear')
  .description('Clear all leads from the database')
  .action(async () => {
    await runClear();
    process.exit(0);
  });

program.parse();
