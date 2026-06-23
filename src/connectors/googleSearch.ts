import fetch from 'node-fetch';
import { RawLead } from '../scoring/scorer.js';
import dotenv from 'dotenv';

dotenv.config();

export async function fetchGoogleLinkedInLeads(): Promise<RawLead[]> {
  const API_KEY = process.env.GOOGLE_SEARCH_API_KEY;
  const CX = process.env.GOOGLE_SEARCH_ENGINE_ID;
  
  if (!API_KEY || !CX) {
    console.warn('Google Search API keys missing in .env. Skipping.');
    return [];
  }

  // We are searching for people who mention these terms on LinkedIn
  const keywords = ['founder', 'building', 'hiring'];
  const searchQuery = `site:linkedin.com/in (${keywords.join(' OR ')})`;
  
  const url = `https://www.googleapis.com/customsearch/v1?key=${API_KEY}&cx=${CX}&q=${encodeURIComponent(searchQuery)}&dateRestrict=d[7]`; // d[7] means last 7 days

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Google Search API responded with status: ${response.status}`);
    }

    const data = await response.json() as any;
    
    if (!data.items) {
      return [];
    }

    return data.items.map((item: any) => ({
      source: 'linkedin', // Standardizing as linkedin even though we used google search
      sourceId: item.link, // Unique enough for this context
      sourceUrl: item.link,
      author: item.title ? item.title.split('-')[0].trim() : 'Unknown LinkedIn Profile',
      title: item.title,
      content: item.snippet,
      createdAt: new Date(), // We don't have exact post date, but they are fresh results
      engagementScore: 0
    }));
  } catch (error) {
    console.error('Error fetching leads from Google Custom Search:', error);
    return [];
  }
}
