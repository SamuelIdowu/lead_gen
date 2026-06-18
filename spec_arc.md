# Lead Generation Bot — Technical Specification (Lite/CLI Version)

## 1. Project Overview

Build a lightweight, self-hosted lead-sourcing tool for personal use. The goal is to identify early-stage startups and indie founders building with a target tech stack (Next.js, TypeScript, React, Vercel, Supabase, Node.js) and surface them in a local database for manual review. 

**Focus:** Discovery and Context. The tool fetches, scores, and stores leads, providing the raw content and matched keywords so you can handle outreach manually.

## 2. Goals & Non-Goals

**Goals:**
- Ingest posts from Reddit, Product Hunt, and Hacker News.
- Store leads in a local SQLite database (zero-config).
- Provide a CLI to review new leads and mark status.
- Extract context (matched keywords/reasoning) for each lead.

**Non-Goals:**
- No message drafting or AI generation.
- No public-facing dashboard or authentication.
- No automated outreach.

## 3. Architecture

```
┌─────────────┐     ┌──────────────┐     ┌────────────┐     ┌──────────┐
│  Connectors │ --> │   Scoring    │ --> │  Dedupe +  │ --> │  SQLite  │
│ (per source)│     │   Engine     │     │   Filter   │     │   (DB)   │
└─────────────┘     └──────────────┘     └────────────┘     └──────────┘
      ^                                                           |
      |                                                           v
  CLI Trigger                                              CLI Review Mode
 (Manual/Cron)                                            (Manual Triage)
```

## 4. Tech Stack

- **Language:** TypeScript
- **Runtime:** Node.js
- **Database:** SQLite (via Drizzle ORM)
- **Interface:** CLI (using `commander` and `clack`)
- **Package manager:** pnpm

## 5. Data Sources

- **Reddit:** `snoowrap` (r/SaaS, r/webdev, etc.)
- **Product Hunt:** GraphQL API (daily launches)
- **Hacker News:** Firebase API (Show HN / Launch HN)

## 6. Data Model

```typescript
interface Lead {
  id: string; // Internal UUID
  source: string;
  sourceId: string;
  sourceUrl: string;
  author: string;
  title: string;
  content: string; // The "context" for drafting
  score: number;
  matchedKeywords: string[];
  status: 'new' | 'contacted' | 'archived';
  createdAt: Date;
}
```

## 7. Folder Structure (Single Project)

```
lead-bot/
├── src/
│   ├── connectors/     # Reddit, PH, HN logic
│   ├── db/             # SQLite schema and client
│   ├── scoring/        # Keyword matching logic
│   ├── cli/            # Review and Fetch commands
│   └── index.ts        # Entry point
├── data/               # SQLite file storage
├── .env
├── package.json
└── README.md
```

## 8. Implementation Phases

1. **Phase 1 — Ingestion:** Connectors + SQLite setup + keyword matching.
2. **Phase 2 — CLI Triage:** A command to list 'new' leads, show their context, and update status.
3. **Phase 3 — Automation:** Setup local cron or a simple loop for background fetching.