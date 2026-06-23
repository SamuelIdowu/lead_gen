import { fetchHackerNews } from '../connectors/hackernews.js';
import { fetchReddit } from '../connectors/reddit.js';
import { fetchProductHunt } from '../connectors/producthunt.js';
import { fetchGithub } from '../connectors/github.js';
import { fetchDevTo } from '../connectors/devto.js';
import { fetchBluesky } from '../connectors/bluesky.js';
import { fetchGoogleLinkedInLeads } from '../connectors/googleSearch.js';
import { fetchIndieHackers } from '../connectors/indiehackers.js';
import { scoreLead, ScoredLead } from '../scoring/scorer.js';
import { db } from '../db/client.js';
import { leads } from '../db/schema.js';
import { sendTelegramNotification } from './telegram.js';
import { intro, outro, spinner, note } from '@clack/prompts';

export async function runFetch(silent = false) {
  if (!silent) intro('Lead Fetcher');
  
  const s = silent ? null : spinner();
  const sources = [
    { name: 'Hacker News', fetcher: fetchHackerNews },
    { name: 'Reddit', fetcher: fetchReddit },
    { name: 'Product Hunt', fetcher: fetchProductHunt },
    { name: 'GitHub', fetcher: fetchGithub },
    { name: 'Dev.to', fetcher: fetchDevTo },
    { name: 'Bluesky', fetcher: fetchBluesky },
    { name: 'Google Search (LinkedIn)', fetcher: fetchGoogleLinkedInLeads },
    { name: 'IndieHackers', fetcher: fetchIndieHackers }
  ];

  let totalNew = 0;
  const highValueLeads: ScoredLead[] = [];

  for (const source of sources) {
    if (s) s.start(`Fetching from ${source.name}...`);
    try {
      const rawLeads = await source.fetcher();
      const scoredLeads = rawLeads
        .map(scoreLead)
        .filter(l => !l.excluded && l.score > 0);

      for (const lead of scoredLeads) {
        await db.insert(leads).values({
          source: lead.source,
          sourceId: lead.sourceId,
          sourceUrl: lead.sourceUrl,
          author: lead.author,
          title: lead.title,
          content: lead.content,
          score: lead.score,
          matchedKeywords: lead.matchedKeywords,
          createdAt: lead.createdAt,
        }).onConflictDoUpdate({
          target: [leads.source, leads.sourceId],
          set: {
            score: lead.score,
            matchedKeywords: lead.matchedKeywords,
          }
        });
        
        totalNew++; 

        // Track high-value leads for notification
        if (lead.score >= 20) {
          highValueLeads.push(lead);
        }
      }
      if (s) s.stop(`Done with ${source.name} (${scoredLeads.length} leads)`);
    } catch (error: any) {
      if (s) s.stop(`${source.name} failed: ${error.message || 'Unknown error'}`);
    }
  }

  if (highValueLeads.length > 0) {
    if (s) s.start('Sending Telegram notification...');
    await sendTelegramNotification(highValueLeads);
    if (s) s.stop(`Sent notification for ${highValueLeads.length} high-value leads.`);
  }

  if (!silent) outro(`Ingestion complete. Processed ${totalNew} potential leads.`);
  return totalNew;
}
