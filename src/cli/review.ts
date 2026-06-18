import { db } from '../db/client.js';
import { leads } from '../db/schema.js';
import { eq, desc } from 'drizzle-orm';
import { intro, outro, select, note, isCancel, confirm } from '@clack/prompts';

export async function runReview() {
  intro('Lead Review Mode');

  const newLeads = await db
    .select()
    .from(leads)
    .where(eq(leads.status, 'new'))
    .orderBy(desc(leads.score));

  if (newLeads.length === 0) {
    outro('No new leads to review. Great job!');
    return;
  }

  note(`Found ${newLeads.length} new leads.`);

  for (const lead of newLeads) {
    console.log('\n' + '='.repeat(50));
    console.log(`[Score: ${lead.score}] ${lead.title}`);
    console.log(`Source: ${lead.source} | Author: ${lead.author}`);
    console.log(`URL: ${lead.sourceUrl}`);
    console.log('-'.repeat(50));
    console.log(lead.content.slice(0, 500) + (lead.content.length > 500 ? '...' : ''));
    console.log('-'.repeat(50));
    console.log(`Matched: ${lead.matchedKeywords.join(', ')}`);

    const action = await select({
      message: 'What would you like to do?',
      options: [
        { value: 'contacted', label: 'Mark as Contacted' },
        { value: 'archived', label: 'Archive' },
        { value: 'skip', label: 'Skip for now' },
        { value: 'exit', label: 'Exit Triage' },
      ],
    });

    if (isCancel(action) || action === 'exit') {
      break;
    }

    if (action === 'skip') continue;

    await db
      .update(leads)
      .set({ status: action as any })
      .where(eq(leads.id, lead.id));
    
    note(`Lead ${action === 'contacted' ? 'marked as contacted' : 'archived'}.`);
  }

  outro('Triage session ended.');
}
