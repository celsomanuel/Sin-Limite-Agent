import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

const createClientMock = vi.fn((..._args: unknown[]) => ({
  __marker: 'admin-client',
}))
vi.mock('@supabase/supabase-js', () => ({
  createClient: (...args: unknown[]) => createClientMock(...args),
}))

const ORIGINAL_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ORIGINAL_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

describe('supabaseAdmin', () => {
  beforeEach(() => {
    vi.resetModules()
    createClientMock.mockClear()
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://admin-test.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'admin-test-service-role-key'
  })

  afterEach(() => {
    if (ORIGINAL_URL === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = ORIGINAL_URL
    if (ORIGINAL_KEY === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY
    else process.env.SUPABASE_SERVICE_ROLE_KEY = ORIGINAL_KEY
  })

  it('returns the same instance on repeated calls (singleton)', async () => {
    const { supabaseAdmin } = await import('./admin')
    const a = supabaseAdmin()
    const b = supabaseAdmin()
    expect(a).toBe(b)
    expect(createClientMock).toHaveBeenCalledTimes(1)
  })

  it('constructs the client with the expected URL and service-role key', async () => {
    const { supabaseAdmin } = await import('./admin')
    supabaseAdmin()
    expect(createClientMock).toHaveBeenCalledWith(
      'https://admin-test.supabase.co',
      'admin-test-service-role-key',
    )
  })

  it('throws a safe, generic error when configuration is missing', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    const { supabaseAdmin } = await import('./admin')
    expect(() => supabaseAdmin()).toThrow('Missing Supabase admin configuration')
  })

  it('never leaks environment values in the error message', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://should-not-leak.supabase.co'
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    const { supabaseAdmin } = await import('./admin')
    try {
      supabaseAdmin()
      throw new Error('expected supabaseAdmin() to throw')
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      expect(message).not.toContain('should-not-leak')
      expect(message).not.toContain('admin-test-service-role-key')
    }
  })
})
