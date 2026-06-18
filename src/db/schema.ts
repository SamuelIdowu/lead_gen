import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { nanoid } from 'nanoid';

export const leads = sqliteTable('leads', {
  id: text('id').primaryKey().$defaultFn(() => nanoid()),
  source: text('source').notNull(),
  sourceId: text('source_id').notNull(),
  sourceUrl: text('source_url').notNull(),
  author: text('author').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  score: integer('score').notNull().default(0),
  matchedKeywords: text('matched_keywords', { mode: 'json' }).$type<string[]>().notNull(),
  status: text('status', { enum: ['new', 'contacted', 'archived'] }).notNull().default('new'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(new Date()),
}, (table) => ({
  sourceIdx: uniqueIndex('source_source_id_unique').on(table.source, table.sourceId),
}));

export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
