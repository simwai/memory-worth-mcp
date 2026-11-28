import type { Client, InArgs, ResultSet } from '@libsql/client'

type QueryFn = (args: { sql: string; args: InArgs }) => Promise<ResultSet>

export class Database {
  query: QueryFn
  private readonly client: Client

  constructor(client: Client) {
    this.client = client
    this.query = (args) => client.execute(args)
  }

  async get(sql: string, ...params: unknown[]): Promise<unknown | undefined> {
    const result = await this.query({ sql, args: params as InArgs })
    return result.rows[0] ?? undefined
  }

  async all(sql: string, ...params: unknown[]): Promise<unknown[]> {
    const result = await this.query({ sql, args: params as InArgs })
    return result.rows as unknown[]
  }

  async run(sql: string, ...params: unknown[]): Promise<void> {
    await this.query({ sql, args: params as InArgs })
  }

  async transaction<T>(fn: (txDatabase: Database) => Promise<T>): Promise<T> {
    const tx = await this.client.transaction('write')
    const txDb = new Database(this.client)
    txDb.query = (args) => tx.execute(args)
    try {
      const result = await fn(txDb)
      await tx.commit()
      return result
    } catch (err) {
      await tx.rollback().catch(() => {
        // ignore rollback errors
      })
      throw err
    }
  }

  async close(): Promise<void> {
    await this.query({ sql: 'PRAGMA wal_checkpoint(TRUNCATE)', args: [] as InArgs })
    this.client.close()
  }

  async exec(sql: string): Promise<void> {
    await this.query({ sql, args: [] as InArgs })
  }
}
