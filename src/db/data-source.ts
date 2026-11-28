import { type Client, createClient } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'
import { ensureDbDirectory, resolveDbPath } from '../utils/paths.js'

let libsqlClient: Client | null = null
let drizzleDb: LibSQLDatabase | null = null

export async function initializeDataSource(dbPath?: string): Promise<Client> {
  const path = dbPath || resolveDbPath()
  ensureDbDirectory(path)

  libsqlClient = createClient({ url: `file:${path}` })
  drizzleDb = drizzle({ client: libsqlClient })

  await ensureSchema(libsqlClient)
  await libsqlClient.execute('PRAGMA journal_mode = WAL')
  await libsqlClient.execute('PRAGMA foreign_keys = ON')

  return libsqlClient
}

export async function closeDataSource(): Promise<void> {
  if (libsqlClient) {
    libsqlClient.close()
    libsqlClient = null
    drizzleDb = null
  }
}

export function getDataSource(): Client {
  if (!libsqlClient) {
    throw new Error('DataSource not initialized. Call initializeDataSource() first.')
  }
  return libsqlClient
}

export function getDrizzle(): LibSQLDatabase {
  if (!drizzleDb) {
    throw new Error('Drizzle not initialized. Call initializeDataSource() first.')
  }
  return drizzleDb
}

async function ensureSchema(db: Client): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS memories (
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
    )
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      project TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      last_active_at INTEGER NOT NULL,
      metadata TEXT NOT NULL
    )
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS trust_calibration (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      memory_id TEXT NOT NULL,
      outcome TEXT NOT NULL,
      recorded_at INTEGER NOT NULL
    )
  `)

  await db.execute('CREATE INDEX IF NOT EXISTS idx_memories_project ON memories(project)')
  await db.execute('CREATE INDEX IF NOT EXISTS idx_memories_scope ON memories(scope)')
  await db.execute('CREATE INDEX IF NOT EXISTS idx_memories_status ON memories(status)')
  await db.execute('CREATE INDEX IF NOT EXISTS idx_memories_trust_score ON memories(trust_score)')
  await db.execute('CREATE INDEX IF NOT EXISTS idx_memories_applies_when ON memories(applies_when)')
  await db.execute(
    'CREATE INDEX IF NOT EXISTS idx_trust_calibration_memory_id ON trust_calibration(memory_id)',
  )
}
