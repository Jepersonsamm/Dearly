import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/crypto.ts';
import { fetchMidtransOrderStatus, syncPaymentAndSubscription } from '../_shared/midtrans.ts';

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
    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();
    if (userError || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const serverKey = Deno.env.get('MIDTRANS_SERVER_KEY')?.trim();
    if (!serverKey) {
      return jsonResponse(
        { error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi pada Supabase Edge Function Secrets.' },
        503
      );
    }

    const isProduction = Deno.env.get('MIDTRANS_IS_PRODUCTION') === 'true';
    const clientKey = Deno.env.get('MIDTRANS_CLIENT_KEY')?.trim() ?? null;
    const body = await req.json().catch(() => ({}));
    const adminClient = createClient(supabaseUrl, serviceKey);

    // Action: Verify an existing pending order directly against Midtrans Status API
    if (body?.action === 'verify' && typeof body.orderId === 'string') {
      const { data: paymentRow, error: payErr } = await adminClient
        .from('payments')
        .select('id, user_id, subscription_id, amount, status')
        .eq('provider', 'midtrans')
        .eq('provider_reference', body.orderId)
        .single();

      if (payErr || !paymentRow) {
        return jsonResponse({ error: 'Transaksi tidak ditemukan' }, 404);
      }
      if (paymentRow.user_id !== user.id) {
        return jsonResponse({ error: 'Forbidden' }, 403);
      }

      const mt = await fetchMidtransOrderStatus(body.orderId, serverKey, isProduction);
      if (!mt.ok || !mt.data?.transaction_status) {
        const reason =
          mt.data?.status_message ||
          mt.data?.message ||
          (mt.status === 401 || mt.status === 403
            ? `Izin Core API pada Server Key Midtrans ditolak (HTTP ${mt.status}). Aktifkan Core API: Read di Midtrans Access Keys.`
            : `Belum ada pembayaran di Midtrans (HTTP ${mt.status})`);
        return jsonResponse({
          status: paymentRow.status,
          midtransStatus: reason,
        });
      }

      const synced = await syncPaymentAndSubscription(
        adminClient,
        paymentRow,
        String(mt.data.transaction_status),
        mt.data.fraud_status,
        mt.data.gross_amount
      );
      return jsonResponse({
        ok: true,
        status: synced.status,
        subscriptionId: synced.subscriptionId,
      });
    }

    // Default Action: Create new Snap checkout transaction
    // Check if Admin has enabled Dearly Plus checkout maintenance mode
    const { data: maintRow } = await adminClient
      .from('platform_settings')
      .select('value')
      .eq('key', 'plus_maintenance')
      .maybeSingle();

    const maint = maintRow?.value as
      | { enabled?: boolean; block_checkout?: boolean; message_id?: string }
      | undefined;
    if (maint?.enabled && maint?.block_checkout !== false) {
      return jsonResponse(
        {
          error:
            maint.message_id ||
            'Upgrade & pembayaran Dearly Plus sedang dalam tahap pemeliharaan. Silakan coba kembali nanti.',
        },
        503
      );
    }

    const snapEndpoint = isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
    const planCode = typeof body.planCode === 'string' ? body.planCode : 'premium';

    const { data: plan, error: planErr } = await adminClient
      .from('subscription_plans')
      .select('*')
      .eq('code', planCode)
      .eq('is_active', true)
      .single();

    if (planErr || !plan || plan.price <= 0) {
      return jsonResponse({ error: 'Paket berbayar tidak ditemukan' }, 404);
    }

    const { data: profile } = await adminClient
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .single();

    const orderId = `DEARLY-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

    const { data: paymentRow, error: payInsertErr } = await adminClient
      .from('payments')
      .insert({
        user_id: user.id,
        subscription_id: null,
        provider: 'midtrans',
        provider_reference: orderId,
        amount: plan.price,
        currency: plan.currency,
        status: 'pending',
      })
      .select('id')
      .single();

    if (payInsertErr) {
      return jsonResponse({ error: payInsertErr.message }, 500);
    }

    const basicAuth = btoa(`${serverKey}:`);
    const snapRes = await fetch(snapEndpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Basic ${basicAuth}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: plan.price,
        },
        item_details: [
          {
            id: plan.code,
            price: plan.price,
            quantity: 1,
            name: `${plan.name} (30 Hari)`,
          },
        ],
        customer_details: {
          first_name: profile?.display_name || user.email?.split('@')[0] || 'Dearly User',
          email: user.email,
        },
        custom_field1: user.id,
        custom_field2: plan.code,
      }),
    });

    const snapJson = await snapRes.json();
    if (!snapRes.ok || !snapJson?.token) {
      await adminClient.from('payments').update({ status: 'failed' }).eq('id', paymentRow.id);

      return jsonResponse(
        { error: snapJson?.error_messages?.join(', ') || 'Gagal membuat transaksi Midtrans' },
        502
      );
    }

    return jsonResponse({
      orderId,
      token: snapJson.token,
      redirectUrl: snapJson.redirect_url,
      clientKey,
      isProduction,
      amount: plan.price,
      currency: plan.currency,
    });
  } catch (err) {
    return jsonResponse({ error: (err as Error).message }, 500);
  }
});
