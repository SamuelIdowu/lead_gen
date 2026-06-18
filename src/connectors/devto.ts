import fetch from 'node-fetch';
import { RawLead } from '../scoring/scorer.js';
import dotenv from 'dotenv';

dotenv.config();

export async function fetchDevTo(): Promise<RawLead[]> {
  const apiKey = process.env.DEVTO_API_KEY;
  
  // Dev.to search for posts with specific tags
  const tags = ['showdev', 'indiehackers', 'saas', 'nextjs'];
  const leads: RawLead[] = [];

  for (const tag of tags) {
    const url = `https://dev.to/api/articles?tag=${tag}&per_page=15`;
    const headers: Record<string, string> = {
      'User-Agent': 'LeadBot'
    };

    if (apiKey) {
      headers['api-key'] = apiKey;
    }

    const response = await fetch(url, { headers });
    if (!response.ok) continue;

    const articles = await response.json() as any[];

    for (const article of articles) {
      leads.push({
        source: 'devto',
        sourceId: article.id.toString(),
        sourceUrl: article.url,
        author: article.user.username,
        title: article.title,
        content: article.description,
        createdAt: new Date(article.published_at),
        engagementScore: article.public_reactions_count
      });
    }
  }

  return leads;
}
