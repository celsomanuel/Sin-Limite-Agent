import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Lazy, shared service-role client. Consolidates what used to be five
// independent copies of this exact pattern (src/lib/ai/admin-client.ts,
// src/lib/automations/admin-client.ts, src/lib/flows/admin-client.ts,
// and local factories in the WhatsApp webhook/config routes).
let _adminClient: SupabaseClient | null = null

export function supabaseAdmin(): SupabaseClient {
  if (!_adminClient) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !serviceRoleKey) {
      throw new Error('Missing Supabase admin configuration')
    }
    _adminClient = createClient(url, serviceRoleKey)
  }
  return _adminClient
}
