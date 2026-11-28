import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const memories = sqliteTable('memories', {
  id: text('id').primaryKey(),
  project: text('project').notNull(),
  scope: text('scope').notNull(),
  content: text('content').notNull(),
  appliesWhen: text('applies_when').notNull(),
  tags: text('tags').notNull(),
  trustScore: real('trust_score').notNull(),
  trustLabel: text('trust_label').notNull(),
  evidenceRefs: text('evidence_refs').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  status: text('status').notNull(),
  supersededBy: text('superseded_by'),
  sessionId: text('session_id'),
})

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  project: text('project').notNull(),
  startedAt: integer('started_at').notNull(),
  lastActiveAt: integer('last_active_at').notNull(),
  metadata: text('metadata').notNull(),
})

export const trustCalibration = sqliteTable('trust_calibration', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  memoryId: text('memory_id').notNull(),
  outcome: text('outcome').notNull(),
  recordedAt: integer('recorded_at').notNull(),
})
