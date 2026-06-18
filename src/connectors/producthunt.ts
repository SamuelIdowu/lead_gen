import fetch from 'node-fetch';
import { RawLead } from '../scoring/scorer.js';
import dotenv from 'dotenv';

dotenv.config();

const PH_API_URL = 'https://api.producthunt.com/v2/api/graphql';

export async function fetchProductHunt(): Promise<RawLead[]> {
  const token = process.env.PRODUCTHUNT_API_TOKEN;
  if (!token) {
    console.warn('PRODUCTHUNT_API_TOKEN not found, skipping Product Hunt.');
    return [];
  }

  const query = `
    query {
      posts(first: 20) {
        edges {
          node {
            id
            name
            tagline
            description
            url
            createdAt
            votesCount
            user {
              username
            }
          }
        }
      }
    }
  `;

  try {
    const response = await fetch(PH_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ query })
    });

    const data = await response.json() as any;
    const posts = data.data.posts.edges;

    return posts.map((edge: any) => {
      const node = edge.node;
      return {
        source: 'producthunt',
        sourceId: node.id,
        sourceUrl: node.url,
        author: node.user.username,
        title: node.name,
        content: `${node.tagline}\n\n${node.description}`,
        createdAt: new Date(node.createdAt),
        engagementScore: node.votesCount
      };
    });
  } catch (error) {
    console.error('Failed to fetch Product Hunt:', error);
    return [];
  }
}
