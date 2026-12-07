import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha512Hex, timingSafeEqualHex } from '../_shared/crypto.ts';

function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): 'pending' | 'paid' | 'failed' | 'refunded' | 'expired' {
  switch (transactionStatus) {
    case 'capture':
      return fraudStatus === 'challenge' ? 'pending' : 'paid';
    case 'settlement':
      return 'paid';
    case 'pending':
      return 'pending';
    case 'expire':
      return 'expired';
    case 'refund':
    case 'partial_refund':
      return 'refunded';
    case 'deny':
    case 'cancel':
    default:
      return 'failed';
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const serverKey = Deno.env.get('MIDTRANS_SERVER_KEY')?.trim();
    if (!serverKey) {
      return jsonResponse({ error: 'MIDTRANS_SERVER_KEY is not configured' }, 503);
    }

    const payload = await req.json();
    const {
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: transactionStatus,
      fraud_status: fraudStatus,
    } = payload ?? {};

    if (!orderId || !statusCode || !grossAmount || !signatureKey || !transactionStatus) {
      return jsonResponse({ error: 'Invalid Midtrans notification payload' }, 400);
    }

    // Verify Midtrans SHA-512 signature: sha512(order_id + status_code + gross_amount + serverKey)
    const expectedSignature = await sha512Hex(
      `${orderId}${statusCode}${grossAmount}${serverKey}`
    );
    if (!timingSafeEqualHex(String(signatureKey), expectedSignature)) {
      return jsonResponse({ error: 'Invalid Midtrans signature' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: existingPayment, error: payFindErr } = await adminClient
      .from('payments')
      .select('id, user_id, subscription_id, amount, status')
      .eq('provider', 'midtrans')
      .eq('provider_reference', orderId)
      .single();

    if (payFindErr || !existingPayment) {
      return jsonResponse({ error: 'Payment record not found' }, 404);
    }

    if (Math.round(Number(grossAmount)) !== existingPayment.amount) {
      return jsonResponse({ error: 'Gross amount mismatch' }, 400);
    }

    const mappedStatus = mapMidtransStatus(String(transactionStatus), fraudStatus);

    // Idempotency: do not duplicate subscription if already marked paid
    if (existingPayment.status === 'paid' && mappedStatus === 'paid') {
      return jsonResponse({ ok: true, idempotent: true, subscriptionId: existingPayment.subscription_id });
    }

    let subscriptionId = existingPayment.subscription_id;
    const now = new Date();

    if (mappedStatus === 'paid' && !subscriptionId) {
      const { data: plan } = await adminClient
        .from('subscription_plans')
        .select('id')
        .eq('code', 'premium')
        .single();

      if (!plan) return jsonResponse({ error: 'Premium plan not found' }, 404);

      // Cancel any existing active subscription before activating new 30-day period
      await adminClient
        .from('subscriptions')
        .update({ status: 'canceled' })
        .eq('user_id', existingPayment.user_id)
        .eq('status', 'active');

      const endsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      const { data: sub, error: subErr } = await adminClient
        .from('subscriptions')
        .insert({
          user_id: existingPayment.user_id,
          plan_id: plan.id,
          status: 'active',
          starts_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
        })
        .select('id')
        .single();

      if (subErr || !sub) {
        return jsonResponse({ error: subErr?.message || 'Failed to activate subscription' }, 500);
      }
      subscriptionId = sub.id;
    }

    const { error: payUpdateErr } = await adminClient
      .from('payments')
      .update({
        status: mappedStatus,
        subscription_id: subscriptionId,
        paid_at: mappedStatus === 'paid' ? now.toISOString() : null,
      })
      .eq('id', existingPayment.id);

    if (payUpdateErr) return jsonResponse({ error: payUpdateErr.message }, 500);

    return jsonResponse({ ok: true, status: mappedStatus, subscriptionId });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
