import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { log } from './log'

describe('log', () => {
  it('redacts sensitive keys but keeps non-sensitive ones visible', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    log.error('test_event', {
      authorization: 'Bearer x',
      cookie: 'y',
      api_key: 'z',
      account_id: '123',
    })
    const output = spy.mock.calls[0][0] as string
    expect(output).not.toContain('Bearer x')
    expect(output).not.toContain('"cookie":"y"')
    expect(output).not.toContain('z"')
    expect(output).toContain('"account_id":"123"')
    spy.mockRestore()
  })

  it('redacts a sensitive key nested inside a plain object', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    log.error('nested_event', { meta: { nested: { password: 'p' } } })
    const output = spy.mock.calls[0][0] as string
    expect(output).not.toContain('"p"')
    const parsed = JSON.parse(output)
    expect(parsed.meta.nested.password).toBe('[REDACTED]')
    spy.mockRestore()
  })

  it('serializes an Error context value as { name, message } without throwing', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      log.error('error_event', { cause: new Error('boom') })
    ).not.toThrow()
    const parsed = JSON.parse(spy.mock.calls[0][0] as string)
    expect(parsed.cause).toEqual({ name: 'Error', message: 'boom' })
    expect(parsed.cause.stack).toBeUndefined()
    spy.mockRestore()
  })

  it('emits a single-line, parseable JSON object with level, event, timestamp', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    log.info('shape_event', { request_id: 'req-1' })
    const output = spy.mock.calls[0][0] as string
    expect(output).not.toContain('\n')
    const parsed = JSON.parse(output)
    expect(parsed.level).toBe('info')
    expect(parsed.event).toBe('shape_event')
    expect(typeof parsed.timestamp).toBe('string')
    expect(parsed.request_id).toBe('req-1')
    spy.mockRestore()
  })
})
