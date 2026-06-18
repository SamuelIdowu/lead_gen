import fetch from 'node-fetch';
import { RawLead } from '../scoring/scorer.js';
import dotenv from 'dotenv';

dotenv.config();

export async function fetchGithub(): Promise<RawLead[]> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error('GITHUB_TOKEN missing in .env');
  }

  // Search for repos created in the last 7 days with specific keywords
  const date = new Date();
  date.setDate(date.getDate() - 7);
  const dateString = date.toISOString().split('T')[0];
  
  // Search query: Next.js + Supabase + created recently
  const query = `nextjs supabase created:>${dateString}`;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=updated&order=desc&per_page=20`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `token ${token}`,
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'LeadBot'
    }
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`GitHub API error: ${error}`);
  }

  const data = await response.json() as any;
  const leads: RawLead[] = [];

  for (const repo of data.items || []) {
    leads.push({
      source: 'github',
      sourceId: repo.id.toString(),
      sourceUrl: repo.html_url,
      author: repo.owner.login,
      title: repo.full_name,
      content: repo.description || 'No description provided.',
      createdAt: new Date(repo.created_at),
      engagementScore: repo.stargazers_count
    });
  }

  return leads;
}
