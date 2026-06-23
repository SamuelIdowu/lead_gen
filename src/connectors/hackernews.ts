import fetch from 'node-fetch';
import { RawLead } from '../scoring/scorer.js';

const HN_API_BASE = 'https://hacker-news.firebaseio.com/v0';

export async function fetchHackerNews(): Promise<RawLead[]> {
  const showRes = await fetch(`${HN_API_BASE}/showstories.json`);
  const askRes = await fetch(`${HN_API_BASE}/askstories.json`);
  
  const showIds = (await showRes.json() as number[]).slice(0, 50);
  const askIds = (await askRes.json() as number[]).slice(0, 50);
  
  const ids = [...showIds, ...askIds];

  const leads: RawLead[] = [];

  for (const id of ids) {
    const itemResponse = await fetch(`${HN_API_BASE}/item/${id}.json`);
    const item = await itemResponse.json() as any;

    if (!item || item.type !== 'story') continue;

    // Filter for Show HN, Launch HN, or Who is hiring
    if (!item.title.startsWith('Show HN:') && 
        !item.title.startsWith('Launch HN:') && 
        !item.title.includes('Ask HN: Who is hiring?')) {
      continue;
    }

    leads.push({
      source: 'hackernews',
      sourceId: id.toString(),
      sourceUrl: `https://news.ycombinator.com/item?id=${id}`,
      author: item.by,
      title: item.title,
      content: item.text || '',
      createdAt: new Date(item.time * 1000),
      engagementScore: item.score || 0
    });
  }

  return leads;
}
