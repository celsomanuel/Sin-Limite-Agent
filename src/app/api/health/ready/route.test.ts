import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

const h = vi.hoisted(() => ({
  logError: vi.fn(),
  supabaseAdmin: vi.fn(),
  queryResult: undefined as
    | Promise<{ data: unknown; error: unknown }>
    | (() => never)
    | undefined,
}))

vi.mock('@/lib/log', () => ({
  log: { error: h.logError, warn: vi.fn(), info: vi.fn() },
}))

h.supabaseAdmin.mockImplementation(() => ({
  from: () => ({
    select: () => ({
      limit: () => ({
        abortSignal: () =>
          typeof h.queryResult === 'function'
            ? h.queryResult()
            : h.queryResult,
      }),
    }),
  }),
}))
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: h.supabaseAdmin }))

import { GET } from './route'

describe('GET /api/health/ready', () => {
  beforeEach(() => {
    h.logError.mockClear()
    h.supabaseAdmin.mockClear()
    h.queryResult = undefined
  })

  it('responds 200 with { status: "ok" } when the query succeeds, without invoking the logger', async () => {
    h.queryResult = Promise.resolve({ data: [{ id: 'acct-1' }], error: null })

    const res = await GET()

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok' })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(h.logError).not.toHaveBeenCalled()
  })

  it('responds 503 with a generic body when the query fails, logging the real error', async () => {
    h.queryResult = Promise.resolve({
      data: null,
      error: { message: 'relation "accounts" does not exist', code: '42P01' },
    })

    const res = await GET()
    const body = await res.json()
    const bodyText = JSON.stringify(body)

    expect(res.status).toBe(503)
    expect(body).toEqual({ status: 'unavailable' })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(bodyText).not.toContain('accounts')
    expect(bodyText).not.toContain('does not exist')
    expect(bodyText).not.toContain('NEXT_PUBLIC_SUPABASE_URL')
    expect(h.logError).toHaveBeenCalledTimes(1)
  })

  it('responds 503 with a generic body when the AbortSignal timeout fires, logging the real error', async () => {
    h.queryResult = () => {
      throw new DOMException('signal timed out', 'TimeoutError')
    }

    const res = await GET()
    const body = await res.json()
    const bodyText = JSON.stringify(body)

    expect(res.status).toBe(503)
    expect(body).toEqual({ status: 'unavailable' })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(bodyText).not.toContain('TimeoutError')
    expect(bodyText).not.toContain('signal timed out')
    expect(h.logError).toHaveBeenCalledTimes(1)
  })
})
