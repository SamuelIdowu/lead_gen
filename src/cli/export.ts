import { db } from '../db/client.js';
import { leads } from '../db/schema.js';
import { desc, eq } from 'drizzle-orm';
import { intro, outro, spinner, multiselect, isCancel } from '@clack/prompts';
import fs from 'fs';
import path from 'path';

export async function runExport() {
  intro('Lead Exporter');

  const formats = await multiselect({
    message: 'Select export formats:',
    options: [
      { value: 'json', label: 'JSON', hint: 'structured data' },
      { value: 'csv', label: 'CSV', hint: 'spreadsheet compatible' },
      { value: 'md', label: 'Markdown', hint: 'readable document' },
    ],
    required: true,
  }) as string[];

  if (isCancel(formats)) {
    outro('Export cancelled.');
    return;
  }

  const sources = await multiselect({
    message: 'Select sources to export:',
    options: [
      { value: 'all', label: 'All Sources', hint: 'Export everything' },
      { value: 'hackernews', label: 'Hacker News' },
      { value: 'reddit', label: 'Reddit' },
      { value: 'producthunt', label: 'Product Hunt' },
      { value: 'github', label: 'GitHub' },
      { value: 'devto', label: 'Dev.to' },
      { value: 'bluesky', label: 'Bluesky' },
    ],
    required: true,
  }) as string[];

  if (isCancel(sources)) {
    outro('Export cancelled.');
    return;
  }

  const s = spinner();
  s.start('Processing exports...');

  try {
    const exportSources = sources.includes('all') 
      ? ['hackernews', 'reddit', 'producthunt', 'github', 'devto', 'bluesky']
      : sources;

    if (!fs.existsSync('data/exports')) {
      fs.mkdirSync('data/exports', { recursive: true });
    }

    const exportedFiles: string[] = [];

    for (const source of exportSources) {
      const sourceLeads = await db
        .select()
        .from(leads)
        .where(eq(leads.source, source))
        .orderBy(desc(leads.score));

      if (sourceLeads.length === 0) continue;

      // 1. JSON Export
      if (formats.includes('json')) {
        const fileName = `${source}_leads.json`;
        fs.writeFileSync(path.join('data/exports', fileName), JSON.stringify(sourceLeads, null, 2));
        exportedFiles.push(fileName);
      }

      // 2. CSV Export
      if (formats.includes('csv')) {
        const fileName = `${source}_leads.csv`;
        const headers = ['id', 'title', 'score', 'status', 'url', 'author', 'created_at'];
        const csvContent = [
          headers.join(','),
          ...sourceLeads.map(l => [
            l.id,
            `"${l.title.replace(/"/g, '""')}"`,
            l.score,
            l.status,
            l.sourceUrl,
            l.author,
            l.createdAt.toISOString()
          ].join(','))
        ].join('\n');
        fs.writeFileSync(path.join('data/exports', fileName), csvContent);
        exportedFiles.push(fileName);
      }

      // 3. Markdown Export
      if (formats.includes('md')) {
        const fileName = `${source}_leads.md`;
        const mdContent = [
          `# ${source.toUpperCase()} Leads`,
          `Generated on: ${new Date().toLocaleString()}`,
          `Total: ${sourceLeads.length}`,
          '',
          ...sourceLeads.map(l => `
## [${l.score}] ${l.title}
- **Author:** ${l.author}
- **Status:** ${l.status}
- **URL:** ${l.sourceUrl}
- **Matched:** ${l.matchedKeywords.join(', ')}

### Content
${l.content.slice(0, 300)}${l.content.length > 300 ? '...' : ''}

---
`)
        ].join('\n');
        fs.writeFileSync(path.join('data/exports', fileName), mdContent);
        exportedFiles.push(fileName);
      }
    }

    s.stop('Export complete!');
    if (exportedFiles.length === 0) {
      outro('No leads found for the selected sources.');
    } else {
      outro(`Files saved to data/exports/:\n${exportedFiles.map(f => `- ${f}`).join('\n')}`);
    }
  } catch (error) {
    s.stop('Export failed.');
    console.error(error);
  }
}
