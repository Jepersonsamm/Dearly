import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, generateShareToken, hashPassword, jsonResponse, sha256Hex } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const body = await req.json();
    const { letterId, password, expiresAt, maxViews, scheduledAt } = body ?? {};
    if (!letterId) return jsonResponse({ error: 'letterId is required' }, 400);

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: letter, error: fetchErr } = await adminClient
      .from('letters')
      .select('id, user_id, status, design_config')
      .eq('id', letterId)
      .single();

    if (fetchErr || !letter) return jsonResponse({ error: 'Letter not found' }, 404);
    if (letter.user_id !== user.id) return jsonResponse({ error: 'Forbidden' }, 403);

    const rawToken = generateShareToken(24);
    const shareTokenHash = await sha256Hex(rawToken);
    const isRiddle = letter.design_config?.lockMode === 'riddle';
    const normalizedSecret = password
      ? isRiddle
        ? String(password).trim().toLowerCase()
        : String(password)
      : '';
    const passwordHash = normalizedSecret ? await hashPassword(normalizedSecret) : null;

    const now = new Date();
    const scheduleDate = scheduledAt ? new Date(scheduledAt) : null;
    const isScheduled = scheduleDate !== null && scheduleDate.getTime() > now.getTime();

    if (isScheduled) {
      const { data: activeSub } = await adminClient
        .from('subscriptions')
        .select('id, ends_at, plan:subscription_plans(feature_limits)')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const notExpired = !activeSub?.ends_at || new Date(activeSub.ends_at).getTime() > now.getTime();
      const allowScheduled =
        Boolean(activeSub && notExpired) &&
        Boolean((activeSub?.plan as { feature_limits?: { scheduled_send?: boolean } } | null)?.feature_limits?.scheduled_send);

      if (!allowScheduled) {
        return jsonResponse({ error: 'Scheduled publishing requires Dearly Plus' }, 403);
      }
    }

    const updatePayload: Record<string, unknown> = {
      share_token_hash: shareTokenHash,
      last_share_token: rawToken,
      password_hash: passwordHash,
      expires_at: expiresAt || null,
      max_views: typeof maxViews === 'number' && maxViews > 0 ? maxViews : null,
      scheduled_at: isScheduled ? scheduleDate!.toISOString() : null,
      published_at: isScheduled ? null : now.toISOString(),
      status: isScheduled ? 'scheduled' : 'published',
      is_active: true,
    };

    const { data: updated, error: updateErr } = await adminClient
      .from('letters')
      .update(updatePayload)
      .eq('id', letterId)
      .select('id, status, published_at, scheduled_at, expires_at, max_views, last_share_token')
      .single();

    if (updateErr) return jsonResponse({ error: updateErr.message }, 500);

    await adminClient.from('letter_events').insert({
      letter_id: letterId,
      event_type: 'letter_published',
      metadata: { scheduled: isScheduled },
    });

    return jsonResponse({
      letter: updated,
      shareToken: rawToken,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
