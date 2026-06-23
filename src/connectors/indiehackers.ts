import Parser from 'rss-parser';
import { RawLead } from '../scoring/scorer.js';

export async function fetchIndieHackers(): Promise<RawLead[]> {
  const leads: RawLead[] = [];
  const parser = new Parser();
  
  try {
    // We use ihrss.io which provides community-maintained feeds for IndieHackers
    const feed = await parser.parseURL('https://ihrss.io/feed.xml');
    
    for (const item of feed.items) {
      if (!item.link || !item.title) continue;
      
      leads.push({
        source: 'indiehackers',
        sourceId: item.guid || item.link,
        sourceUrl: item.link,
        author: item.creator || 'Unknown Founder',
        title: item.title,
        content: item.contentSnippet || item.content || '',
        createdAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        engagementScore: 0 // RSS feeds typically don't have engagement stats
      });
    }
  } catch (error) {
    console.error('Error fetching leads from IndieHackers RSS:', error);
  }

  return leads;
}
