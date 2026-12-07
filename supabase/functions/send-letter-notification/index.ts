import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const { letterId, eventType } = await req.json();
    if (!letterId) return jsonResponse({ error: 'letterId required' }, 400);

    const { data: letter } = await adminClient
      .from('letters')
      .select('id, title, recipient_name, user_id')
      .eq('id', letterId)
      .single();

    if (!letter) return jsonResponse({ error: 'Letter not found' }, 404);

    // Record notification dispatch hook (integrate Resend/SMTP here when configured)
    await adminClient.from('letter_events').insert({
      letter_id: letter.id,
      event_type: eventType || 'letter_opened',
      metadata: { notified: true, notified_at: new Date().toISOString() },
    });

    return jsonResponse({ ok: true, letterId: letter.id });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
