import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const nowIso = new Date().toISOString();

    const { data: dueLetters, error: publishErr } = await adminClient
      .from('letters')
      .update({ status: 'published', published_at: nowIso })
      .eq('status', 'scheduled')
      .lte('scheduled_at', nowIso)
      .select('id');

    if (publishErr) return jsonResponse({ error: publishErr.message }, 500);

    const { data: expiredLetters, error: expireErr } = await adminClient
      .from('letters')
      .update({ status: 'expired' })
      .eq('status', 'published')
      .lte('expires_at', nowIso)
      .select('id');

    if (expireErr) return jsonResponse({ error: expireErr.message }, 500);

    return jsonResponse({
      publishedCount: dueLetters?.length ?? 0,
      expiredCount: expiredLetters?.length ?? 0,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
