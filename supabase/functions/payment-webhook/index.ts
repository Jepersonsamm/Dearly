import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const webhookSecret = Deno.env.get('PAYMENT_WEBHOOK_SECRET');
    const rawBody = await req.text();

    if (webhookSecret) {
      const signature = req.headers.get('x-webhook-signature') ?? '';
      const expected = await sha256Hex(`${webhookSecret}.${rawBody}`);
      if (signature !== expected) {
        return jsonResponse({ error: 'Invalid webhook signature' }, 401);
      }
    }

    const payload = JSON.parse(rawBody);
    const {
      provider = 'manual',
      providerReference,
      userId,
      planCode = 'premium',
      amount = 20000,
      currency = 'IDR',
      status = 'paid',
    } = payload;

    if (!userId || !providerReference) {
      return jsonResponse({ error: 'userId and providerReference are required' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: plan } = await adminClient
      .from('subscription_plans')
      .select('id')
      .eq('code', planCode)
      .single();

    if (!plan) return jsonResponse({ error: 'Plan not found' }, 404);

    let subscriptionId: string | null = null;
    if (status === 'paid') {
      const startsAt = new Date();
      const endsAt = new Date(startsAt.getTime() + 30 * 24 * 60 * 60 * 1000);
      const { data: sub } = await adminClient
        .from('subscriptions')
        .insert({
          user_id: userId,
          plan_id: plan.id,
          status: 'active',
          starts_at: startsAt.toISOString(),
          ends_at: endsAt.toISOString(),
        })
        .select('id')
        .single();
      subscriptionId = sub?.id ?? null;
    }

    const { error: payErr } = await adminClient.from('payments').upsert(
      {
        user_id: userId,
        subscription_id: subscriptionId,
        provider,
        provider_reference: providerReference,
        amount,
        currency,
        status,
        paid_at: status === 'paid' ? new Date().toISOString() : null,
      },
      { onConflict: 'provider,provider_reference' }
    );

    if (payErr) return jsonResponse({ error: payErr.message }, 500);

    return jsonResponse({ ok: true, subscriptionId });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
