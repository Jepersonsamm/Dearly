import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex, timingSafeEqualHex } from '../_shared/crypto.ts';

const ALLOWED_EVENTS = new Set([
  'letter_published',
  'letter_opened',
  'envelope_opened',
  'letter_viewed',
  'audio_played',
]);

async function isAuthorizedCaller(req: Request, serviceKey: string): Promise<boolean> {
  const internalSecret = Deno.env.get('NOTIFICATION_SECRET')?.trim();
  const authHeader = req.headers.get('Authorization')?.trim() ?? '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const customHeader = req.headers.get('x-notification-secret')?.trim() ?? '';
  const provided = customHeader || bearerToken;

  if (!provided) return false;

  const providedHash = await sha256Hex(provided);
  if (internalSecret) {
    const expectedSecretHash = await sha256Hex(internalSecret);
    if (timingSafeEqualHex(providedHash, expectedSecretHash)) return true;
  }

  const serviceHash = await sha256Hex(serviceKey);
  return timingSafeEqualHex(providedHash, serviceHash);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!(await isAuthorizedCaller(req, serviceKey))) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceKey);

    const { letterId, eventType } = await req.json();
    if (!letterId || typeof letterId !== 'string') {
      return jsonResponse({ error: 'letterId required' }, 400);
    }

    const safeEventType =
      typeof eventType === 'string' && ALLOWED_EVENTS.has(eventType)
        ? eventType
        : 'letter_opened';

    const { data: letter } = await adminClient
      .from('letters')
      .select('id, title, recipient_name, user_id')
      .eq('id', letterId)
      .single();

    if (!letter) return jsonResponse({ error: 'Letter not found' }, 404);

    // Record notification dispatch hook (integrate Resend/SMTP here when configured)
    await adminClient.from('letter_events').insert({
      letter_id: letter.id,
      event_type: safeEventType,
      metadata: { notified: true, notified_at: new Date().toISOString() },
    });

    return jsonResponse({ ok: true, letterId: letter.id });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
