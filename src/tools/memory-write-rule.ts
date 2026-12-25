import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { getDatabase } from '../db/registry.js'
import { MemoryWriteRuleOutputSchema } from '../output-schemas.js'
import { calculateTrustScore } from '../trust/index.js'
import { logger } from '../utils/logger.js'

export function registerMemoryWriteRule(server: McpServer): void {
  server.registerTool(
    'memory_write_rule',
    {
      title: 'Write Rule Memory',
      description: 'Save a general rule (forced global scope, auto-tagged rule)',
      inputSchema: {
        project: z.string().min(1),
        content: z.string().min(1),
        appliesWhen: z.string().default('always'),
        tags: z.array(z.string()).optional(),
        sessionId: z.string().optional(),
      },
      outputSchema: MemoryWriteRuleOutputSchema,
    },
    async (args) => {
      const database = getDatabase()
      const scope = 'global'
      const id = crypto.randomUUID()
      const now = Date.now()
      const tags = [...(args.tags || []), 'rule']
      const { score, label } = await calculateTrustScore(id, database)

      await database.run(
        `INSERT INTO memories (id, project, scope, content, applies_when, tags, trust_score, trust_label, evidence_refs, created_at, updated_at, status, session_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        args.project,
        scope,
        args.content,
        args.appliesWhen,
        JSON.stringify(tags),
        score,
        label,
        '[]',
        now,
        now,
        'active',
        args.sessionId || null,
      )

      const result = { id, scope, trustScore: score, trustLabel: label, tags }
      logger.info('memory_write_rule', { project: args.project, id, scope, trustLabel: label })
      return {
        structuredContent: result,
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      }
    },
  )
}
