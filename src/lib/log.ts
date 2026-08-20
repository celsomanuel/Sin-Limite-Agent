import 'server-only'

const REDACTED = '[REDACTED]'

const SENSITIVE_KEY_PATTERN =
  /authorization|cookie|set-cookie|token|secret|password|key/i

type Json =
  | string
  | number
  | boolean
  | null
  | Json[]
  | { [key: string]: Json }

function redact(value: unknown): Json {
  if (value instanceof Error) {
    return { name: value.name, message: value.message }
  }
  if (Array.isArray(value)) {
    return value.map(redact)
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, Json> = {}
    for (const [key, val] of Object.entries(value)) {
      out[key] = SENSITIVE_KEY_PATTERN.test(key) ? REDACTED : redact(val)
    }
    return out
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value === null
  ) {
    return value
  }
  return String(value)
}

export type LogLevel = 'info' | 'warn' | 'error'

export interface LogContext {
  request_id?: string
  trace_id?: string
  [key: string]: unknown
}

function emit(level: LogLevel, event: string, context?: LogContext): void {
  const { request_id, ...rest } = context ?? {}
  const record: Record<string, Json> = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...(request_id !== undefined ? { request_id } : {}),
    ...(redact(rest) as Record<string, Json>),
  }
  const line = JSON.stringify(record)
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.info(line)
}

export const log = {
  info: (event: string, context?: LogContext) => emit('info', event, context),
  warn: (event: string, context?: LogContext) => emit('warn', event, context),
  error: (event: string, context?: LogContext) =>
    emit('error', event, context),
}
