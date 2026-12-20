import { createColorino } from 'colorino'

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

function shouldLog(level: LogLevel): boolean {
  const current = (process.env.LOG_LEVEL as LogLevel) ?? 'info'
  return LEVEL_ORDER[level] >= LEVEL_ORDER[current]
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

const colorino = createColorino({
  debug: '#6b7280',
  info: '#3498db',
  warn: '#f59e0b',
  error: '#ef4444',
})

export const logger = {
  info: (msg: string, meta?: Record<string, unknown>) => {
    if (!shouldLog('info')) return
    colorino.info(msg, meta ? safeStringify(meta) : '')
  },
  warn: (msg: string, meta?: Record<string, unknown>) => {
    if (!shouldLog('warn')) return
    colorino.warn(msg, meta ? safeStringify(meta) : '')
  },
  error: (msg: string, meta?: Record<string, unknown>) => {
    if (!shouldLog('error')) return
    colorino.error(msg, meta ? safeStringify(meta) : '')
  },
  debug: (msg: string, meta?: Record<string, unknown>) => {
    if (!shouldLog('debug')) return
    colorino.debug(msg, meta ? safeStringify(meta) : '')
  },
}
