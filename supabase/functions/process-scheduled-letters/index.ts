import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex, timingSafeEqualHex } from '../_shared/crypto.ts';

async function isAuthorizedCronCaller(req: Request, serviceKey: string): Promise<boolean> {
  const cronSecret = Deno.env.get('CRON_SECRET')?.trim();
  const authHeader = req.headers.get('Authorization')?.trim() ?? '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const customHeader = req.headers.get('x-cron-secret')?.trim() ?? '';
  const provided = customHeader || bearerToken;

  if (!provided) return false;

  const providedHash = await sha256Hex(provided);
  if (cronSecret) {
    const expectedCronHash = await sha256Hex(cronSecret);
    if (timingSafeEqualHex(providedHash, expectedCronHash)) return true;
  }

  const serviceHash = await sha256Hex(serviceKey);
  return timingSafeEqualHex(providedHash, serviceHash);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST' && req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!(await isAuthorizedCronCaller(req, serviceKey))) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data, error } = await adminClient.rpc('process_due_letters');

    if (error) {
      return jsonResponse({ error: error.message }, 500);
    }

    return jsonResponse(data ?? { publishedCount: 0, expiredCount: 0 });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
