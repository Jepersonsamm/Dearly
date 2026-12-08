import { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export function mapMidtransStatus(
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

export async function fetchMidtransOrderStatus(
  orderId: string,
  serverKey: string,
  isProduction: boolean
) {
  const baseUrl = isProduction
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com';
  const res = await fetch(`${baseUrl}/v2/${encodeURIComponent(orderId)}/status`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Basic ${btoa(`${serverKey}:`)}`,
    },
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

export async function syncPaymentAndSubscription(
  adminClient: SupabaseClient,
  existingPayment: {
    id: string;
    user_id: string;
    subscription_id: string | null;
    amount: number;
    status: string;
  },
  transactionStatus: string,
  fraudStatus?: string,
  grossAmount?: string | number
): Promise<{ status: string; subscriptionId: string | null }> {
  if (
    grossAmount !== undefined &&
    Math.round(Number(grossAmount)) !== existingPayment.amount
  ) {
    throw new Error('Gross amount mismatch');
  }

  const mappedStatus = mapMidtransStatus(transactionStatus, fraudStatus);

  if (existingPayment.status === 'paid' && mappedStatus === 'paid') {
    return { status: 'paid', subscriptionId: existingPayment.subscription_id };
  }

  let subscriptionId = existingPayment.subscription_id;
  const now = new Date();

  if (mappedStatus === 'paid' && !subscriptionId) {
    const { data: plan } = await adminClient
      .from('subscription_plans')
      .select('id')
      .eq('code', 'premium')
      .single();

    if (!plan) throw new Error('Premium plan not found');

    // Preserve remaining days if user renews before current active subscription expires
    const { data: currentActive } = await adminClient
      .from('subscriptions')
      .select('id, ends_at')
      .eq('user_id', existingPayment.user_id)
      .eq('status', 'active')
      .order('ends_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const currentEndsAtMs = currentActive?.ends_at
      ? new Date(currentActive.ends_at).getTime()
      : 0;
    const baseMs = currentEndsAtMs > now.getTime() ? currentEndsAtMs : now.getTime();
    const endsAt = new Date(baseMs + 30 * 24 * 60 * 60 * 1000);

    await adminClient
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('user_id', existingPayment.user_id)
      .eq('status', 'active');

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
      throw new Error(subErr?.message || 'Failed to activate subscription');
    }
    subscriptionId = sub.id;
  }

  // Revoke linked active subscription if payment is refunded
  if (mappedStatus === 'refunded' && subscriptionId) {
    await adminClient
      .from('subscriptions')
      .update({ status: 'canceled', ends_at: now.toISOString() })
      .eq('id', subscriptionId)
      .eq('status', 'active');
  }

  const paymentUpdate: Record<string, unknown> = {
    status: mappedStatus,
    subscription_id: subscriptionId,
  };
  if (mappedStatus === 'paid') {
    paymentUpdate.paid_at = now.toISOString();
  }

  const { error: payUpdateErr } = await adminClient
    .from('payments')
    .update(paymentUpdate)
    .eq('id', existingPayment.id);

  if (payUpdateErr) throw new Error(payUpdateErr.message);

  return { status: mappedStatus, subscriptionId };
}
