import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha512Hex, timingSafeEqualHex } from '../_shared/crypto.ts';
import { fetchMidtransOrderStatus, syncPaymentAndSubscription } from '../_shared/midtrans.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const serverKey = Deno.env.get('MIDTRANS_SERVER_KEY')?.trim();
    if (!serverKey) {
      return jsonResponse({ error: 'MIDTRANS_SERVER_KEY is not configured' }, 503);
    }
    const isProduction = Deno.env.get('MIDTRANS_IS_PRODUCTION') === 'true';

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

    let verifiedStatus = String(transactionStatus);
    let verifiedFraud = fraudStatus ? String(fraudStatus) : undefined;
    let verifiedGross: string | number = grossAmount;

    const expectedSignature = await sha512Hex(
      `${orderId}${statusCode}${grossAmount}${serverKey}`
    );

    if (!timingSafeEqualHex(String(signatureKey), expectedSignature)) {
      // Fallback: if Midtrans signed with another active key on the merchant account,
      // verify authoritative transaction status directly from Midtrans Status API.
      const mt = await fetchMidtransOrderStatus(String(orderId), serverKey, isProduction);
      if (!mt.ok || !mt.data?.transaction_status || mt.data?.order_id !== orderId) {
        return jsonResponse({ error: 'Invalid Midtrans signature' }, 401);
      }
      verifiedStatus = String(mt.data.transaction_status);
      verifiedFraud = mt.data.fraud_status ? String(mt.data.fraud_status) : undefined;
      verifiedGross = mt.data.gross_amount ?? grossAmount;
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

    const synced = await syncPaymentAndSubscription(
      adminClient,
      existingPayment,
      verifiedStatus,
      verifiedFraud,
      verifiedGross
    );

    return jsonResponse({ ok: true, status: synced.status, subscriptionId: synced.subscriptionId });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
