import snoowrap from 'snoowrap';
import { RawLead } from '../scoring/scorer.js';
import dotenv from 'dotenv';

dotenv.config();

let redditInstance: snoowrap | null = null;

function getReddit() {
  if (redditInstance) return redditInstance;

  const credentials = {
    userAgent: process.env.REDDIT_USER_AGENT || 'leadbot/0.1',
    clientId: process.env.REDDIT_CLIENT_ID,
    clientSecret: process.env.REDDIT_CLIENT_SECRET,
    username: process.env.REDDIT_USERNAME,
    password: process.env.REDDIT_PASSWORD
  };

  if (!credentials.clientId || !credentials.clientSecret) {
    throw new Error('Reddit credentials missing in .env');
  }

  redditInstance = new snoowrap(credentials);
  return redditInstance;
}

const SUBREDDITS = ['SaaS', 'indiehackers', 'startups', 'forhire', 'webdev', 'Entrepreneur', 'SideProject', 'microsaas', 'cofounder'];

export async function fetchReddit(): Promise<RawLead[]> {
  const leads: RawLead[] = [];
  
  const reddit = getReddit();

  for (const subreddit of SUBREDDITS) {
    try {
      const posts = await reddit.getSubreddit(subreddit).getNew({ limit: 25 });
      
      for (const post of posts) {
        leads.push({
          source: 'reddit',
          sourceId: post.id,
          sourceUrl: `https://reddit.com${post.permalink}`,
          author: post.author.name,
          title: post.title,
          content: post.selftext,
          createdAt: new Date(post.created_utc * 1000),
          engagementScore: post.score
        });
      }
    } catch (error) {
      console.error(`Failed to fetch r/${subreddit}:`, error);
    }
  }

  return leads;
}
