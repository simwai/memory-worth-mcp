import { createClient } from '@libsql/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Database } from '../src/db/database.js'
import { calculateTrustScore } from '../src/trust/index.js'

const applyRuleWrite = async (
  db: Database,
  args: {
    project: string
    content: string
    appliesWhen?: string
    tags?: string[]
    sessionId?: string
  },
) => {
  const scope = 'global'
  const id = crypto.randomUUID()
  const now = Date.now()
  const tags = [...(args.tags || []), 'rule']
  const { score, label } = await calculateTrustScore(id, db)

  await db.run(
    `INSERT INTO memories (id, project, scope, content, applies_when, tags, trust_score, trust_label, evidence_refs, created_at, updated_at, status, session_id)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    args.project,
    scope,
    args.content,
    args.appliesWhen ?? 'always',
    JSON.stringify(tags),
    score,
    label,
    '[]',
    now,
    now,
    'active',
    args.sessionId || null,
  )

  return (await db.get('SELECT * FROM memories WHERE id = ?', id)) as {
    id: string
    scope: string
    applies_when: string
    tags: string
    trust_score: number
    trust_label: string
    project: string
  }
}

describe('memory_write_rule', () => {
  let db: Database

  beforeEach(async () => {
    const client = createClient({ url: ':memory:' })
    db = new Database(client)
    await db.exec(`CREATE TABLE memories (
      id TEXT PRIMARY KEY,
      project TEXT NOT NULL,
      scope TEXT NOT NULL,
      content TEXT NOT NULL,
      applies_when TEXT NOT NULL,
      tags TEXT NOT NULL,
      trust_score REAL NOT NULL,
      trust_label TEXT NOT NULL,
      evidence_refs TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      status TEXT NOT NULL,
      superseded_by TEXT,
      session_id TEXT
    )`)
    await db.exec(`CREATE TABLE trust_calibration (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      memory_id TEXT NOT NULL,
      outcome TEXT NOT NULL,
      recorded_at INTEGER NOT NULL
    )`)
  })

  afterEach(async () => {
    await db.close()
  })

  it('writes a rule forced to global scope', async () => {
    const row = await applyRuleWrite(db, {
      project: 'my-project',
      content: 'Always prefer const over let.',
    })

    expect(row.scope).toBe('global')
    expect(row.project).toBe('my-project')
    expect(row.content).toBe('Always prefer const over let.')
  })

  it('auto-applies rule tag alongside user tags', async () => {
    const row = await applyRuleWrite(db, {
      project: 'my-project',
      content: 'Always prefer const over let.',
      tags: ['convention', 'naming'],
    })

    const tags = JSON.parse(row.tags)
    expect(tags).toContain('rule')
    expect(tags).toContain('convention')
    expect(tags).toContain('naming')
  })

  it('defaults appliesWhen to always', async () => {
    const row = await applyRuleWrite(db, {
      project: 'my-project',
      content: 'Always prefer const over let.',
    })

    expect(row.applies_when).toBe('always')
  })

  it('honors explicit appliesWhen when provided', async () => {
    const row = await applyRuleWrite(db, {
      project: 'my-project',
      content: 'Always prefer const over let.',
      appliesWhen: 'during lint review',
    })

    expect(row.applies_when).toBe('during lint review')
  })

  it('starts unproven with no calibrations', async () => {
    const row = await applyRuleWrite(db, {
      project: 'my-project',
      content: 'Always prefer const over let.',
    })

    expect(row.trust_label).toBe('unproven')
    expect(row.trust_score).toBe(0.5)
  })
})
