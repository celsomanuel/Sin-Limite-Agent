import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { log } from '@/lib/log'

export async function GET() {
  try {
    const { error } = await supabaseAdmin()
      .from('accounts')
      .select('id')
      .limit(1)
      .abortSignal(AbortSignal.timeout(2000))

    if (error) {
      log.error('health_ready_check_failed', { error })
      return NextResponse.json(
        { status: 'unavailable' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    return NextResponse.json(
      { status: 'ok' },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    log.error('health_ready_check_failed', { error })
    return NextResponse.json(
      { status: 'unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
