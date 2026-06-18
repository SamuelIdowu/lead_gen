import fetch from 'node-fetch';
import { RawLead } from '../scoring/scorer.js';
import dotenv from 'dotenv';

dotenv.config();

export async function fetchBluesky(): Promise<RawLead[]> {
  const identifier = process.env.BLUESKY_IDENTIFIER;
  const password = process.env.BLUESKY_PASSWORD;

  if (!identifier || !password) {
    throw new Error('BLUESKY_IDENTIFIER or BLUESKY_PASSWORD missing in .env');
  }

  // 1. Authenticate to get a session JWT
  const sessionResponse = await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password })
  });

  if (!sessionResponse.ok) {
    throw new Error('Bluesky authentication failed.');
  }

  const session = await sessionResponse.json() as any;
  const jwt = session.accessJwt;

  // 2. Search for posts
  const query = 'buildinpublic';
  const url = `https://bsky.social/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(query)}&limit=30`;

  const searchResponse = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${jwt}`,
      'User-Agent': 'LeadBot'
    }
  });

  if (!searchResponse.ok) {
    throw new Error('Bluesky search failed.');
  }

  const data = await searchResponse.json() as any;
  const leads: RawLead[] = [];

  for (const post of data.posts || []) {
    leads.push({
      source: 'bluesky',
      sourceId: post.cid,
      sourceUrl: `https://bsky.app/profile/${post.author.handle}/post/${post.uri.split('/').pop()}`,
      author: post.author.handle,
      title: `Post by ${post.author.displayName || post.author.handle}`,
      content: post.record?.text || '',
      createdAt: new Date(post.indexedAt),
      engagementScore: (post.likeCount || 0) + (post.repostCount || 0)
    });
  }

  return leads;
}
