import { describe, expect, it, vi } from 'vitest'

const supabaseAdmin = vi.fn()
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin }))

import { GET } from './route'

describe('GET /api/health', () => {
  it('responds 200 with { status: "ok" } and Cache-Control: no-store, without touching Supabase', async () => {
    const res = await GET()

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok' })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(supabaseAdmin).not.toHaveBeenCalled()
  })
})
