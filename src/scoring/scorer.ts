import { STACK_KEYWORDS, NEED_SIGNALS, STAGE_SIGNALS, EXCLUSIONS } from './keywords.js';

export interface RawLead {
  source: string;
  sourceId: string;
  sourceUrl: string;
  author: string;
  title: string;
  content: string;
  createdAt: Date;
  engagementScore: number;
}

export interface ScoredLead extends RawLead {
  score: number;
  matchedKeywords: string[];
  excluded: boolean;
}

export function scoreLead(lead: RawLead): ScoredLead {
  const text = `${lead.title} ${lead.content}`.toLowerCase();
  
  // Check exclusions
  for (const exclusion of EXCLUSIONS) {
    if (text.includes(exclusion.toLowerCase())) {
      return { ...lead, score: 0, matchedKeywords: [], excluded: true };
    }
  }

  const matchedKeywords: string[] = [];
  let score = 0;

  // 1. Stack keywords (High Intent for tech-specific outreach)
  for (const kw of STACK_KEYWORDS) {
    if (text.includes(kw.toLowerCase())) {
      matchedKeywords.push(kw);
      score += 5; // Increased from 3
    }
  }

  // 2. Need signals (The "Golden" signal)
  for (const signal of NEED_SIGNALS) {
    if (text.includes(signal.toLowerCase())) {
      matchedKeywords.push(signal);
      score += 15; // Increased from 5
    }
  }

  // 3. Stage signals (Good for early-stage outreach)
  for (const signal of STAGE_SIGNALS) {
    if (text.includes(signal.toLowerCase())) {
      matchedKeywords.push(signal);
      score += 8; // Increased from 2
    }
  }

  // 4. Source-specific quality adjustments
  if (lead.source === 'github' && matchedKeywords.includes('supabase')) {
    score += 10; // Extra bonus for developers actually building with the stack
  }
  
  if (lead.source === 'hackernews' && (lead.title.includes('Show HN') || lead.title.includes('Launch HN'))) {
    score += 10; // High intent: launching a product
  }

  // 5. Engagement bonus (Validation signal)
  score += Math.min(lead.engagementScore / 5, 10);

  // Recency decay
  const hoursSinceCreation = (Date.now() - lead.createdAt.getTime()) / (1000 * 60 * 60);
  const daysSinceCreation = hoursSinceCreation / 24;
  score -= Math.floor(daysSinceCreation);

  return {
    ...lead,
    score: Math.max(0, Math.min(score, 100)),
    matchedKeywords: [...new Set(matchedKeywords)],
    excluded: false
  };
}
