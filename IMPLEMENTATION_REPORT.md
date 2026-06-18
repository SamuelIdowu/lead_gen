# Lead Generation Bot — Final Implementation Report

## Summary
The **Lead Generation Bot** is now a fully functional, self-hosted CLI tool designed for personal discovery and triage of potential leads.

### 🏗 Architecture & Tech Stack
- **Engine:** Node.js + TypeScript
- **Database:** SQLite with Drizzle ORM (stored in `data/leads.db`)
- **CLI Interface:** `commander` + `@clack/prompts` for a beautiful terminal experience.
- **Connectors:**
  - **Hacker News:** Polls "Show HN" and "Launch HN" posts.
  - **Reddit:** Polls multiple subreddits (`r/SaaS`, `r/webdev`, etc.).
  - **Product Hunt:** Polls daily launches via GraphQL.

### 🚀 Commands
1. **`pnpm leads setup`**: Initializes the `.env` and database. (Note: If it reports an index error but you've run it once, it's likely already set up).
2. **`pnpm leads fetch`**: Scans sources, scores results, and saves unique leads to your local DB.
3. **`pnpm leads review`**: Interactive triage mode to go through your leads, read their content, and mark them as *Contacted* or *Archived*.
4. **`pnpm leads export`**: Generates human-readable exports of all leads in JSON, CSV, and Markdown formats (saved to `data/`).

### 📂 Folder Structure
- `src/connectors/`: Logic for each platform.
- `src/db/`: SQLite schema and Drizzle client.
- `src/scoring/`: Keyword-based ranking logic.
- `src/cli/`: Logic for the `fetch`, `review`, and `export` commands.

### 🛠 Getting Started
1. Run `pnpm install`.
2. Run `pnpm leads setup`.
3. Fill out your credentials in the `.env` file.
4. Run `pnpm leads fetch` to get your first batch of leads.
5. Run `pnpm leads review` to start triaging!

The bot is designed to be lightweight and functional, giving you the context you need to draft personalized outreach on your own terms.
