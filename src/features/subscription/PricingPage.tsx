import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Check, CreditCard, Crown, Loader2, Megaphone, Wrench } from 'lucide-react';
import { api } from '@/lib/api';
import { isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import { formatCurrencyIDR, formatDate } from '@/lib/utils';

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

function loadSnapScript(clientKey: string, isProduction: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.snap) {
      resolve(true);
      return;
    }
    const existing = document.getElementById('midtrans-snap-script');
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.id = 'midtrans-snap-script';
    script.src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PricingPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile, subscription, refreshSubscription } = useAuthStore();
  const [loadingPay, setLoadingPay] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const { data: plans = [] } = useQuery({
    queryKey: ['plans'],
    queryFn: () => api.listPlans(),
  });

  const { data: plusMaint } = useQuery({
    queryKey: ['platformSettings', 'plus_maintenance'],
    queryFn: () => api.getPlusMaintenance(),
    staleTime: 30_000,
  });

  const activePlanCode = isPlusSubscription(subscription) ? 'premium' : 'free';
  const lang = i18n.language === 'en' ? 'en' : 'id';
  const isEn = lang === 'en';
  const checkoutBlocked = Boolean(plusMaint?.enabled && plusMaint.block_checkout !== false);

  const verifyOrderNow = async (orderId: string) => {
    if (!profile) return;
    try {
      const res = await api.verifyMidtransPayment(orderId);
      await refreshSubscription();
      await queryClient.invalidateQueries({ queryKey: ['userPayments', profile.id] });
      if (res.status === 'paid') {
        setStatusMessage({
          type: 'success',
          text: `Pembayaran ${orderId} terkonfirmasi! Dearly Plus sekarang aktif.`,
        });
      } else {
        setStatusMessage({
          type: 'info',
          text: res.midtransStatus
            ? `Status transaksi ${orderId}: ${res.midtransStatus}`
            : `Status transaksi ${orderId} saat ini: ${res.status.toUpperCase()}.`,
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: (err as Error).message,
      });
    }
  };

  const pollSubscriptionActivation = async (orderId: string) => {
    await verifyOrderNow(orderId);
    for (let i = 0; i < 3; i++) {
      await refreshSubscription();
      await queryClient.invalidateQueries({ queryKey: ['userPayments', profile?.id] });
      await new Promise((r) => setTimeout(r, 1500));
    }
  };

  const handleUpgrade = async () => {
    if (checkoutBlocked) {
      setStatusMessage({
        type: 'info',
        text:
          (isEn ? plusMaint?.message_en : plusMaint?.message_id) ||
          'Upgrade Dearly Plus sedang dalam pemeliharaan.',
      });
      return;
    }
    if (!profile) {
      navigate('/register');
      return;
    }

    setStatusMessage(null);
    setLoadingPay(true);

    try {
      if (api.isDemoMode) {
        await api.simulateUpgradePremium(profile.id);
        await refreshSubscription();
        await queryClient.invalidateQueries({ queryKey: ['userPayments', profile.id] });
        setStatusMessage({
          type: 'success',
          text: 'Dearly Plus berhasil diaktifkan di Demo Mode!',
        });
        return;
      }

      const checkout = await api.createMidtransCheckout('premium');
      const clientKey = checkout.clientKey || import.meta.env.VITE_MIDTRANS_CLIENT_KEY?.trim();

      if (clientKey) {
        const loaded = await loadSnapScript(clientKey, checkout.isProduction);
        if (loaded && window.snap) {
          window.snap.pay(checkout.token, {
            onSuccess: async () => {
              setStatusMessage({
                type: 'success',
                text: 'Pembayaran berhasil! Sedang mengaktifkan Dearly Plus...',
              });
              await pollSubscriptionActivation(checkout.orderId);
            },
            onPending: async () => {
              setStatusMessage({
                type: 'info',
                text: `Transaksi ${checkout.orderId} menunggu pembayaran. Setelah bayar, Anda bisa cek statusnya di halaman Pengaturan / Profil.`,
              });
              await queryClient.invalidateQueries({ queryKey: ['userPayments', profile.id] });
            },
            onError: () => {
              setStatusMessage({
                type: 'error',
                text: 'Pembayaran gagal diproses. Silakan coba lagi.',
              });
            },
            onClose: () => {
              verifyOrderNow(checkout.orderId).catch(() => {});
            },
          });
          return;
        }
      }

      // Fallback to Midtrans hosted Snap URL if clientKey/script is unavailable
      if (checkout.redirectUrl) {
        window.location.href = checkout.redirectUrl;
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: (err as Error).message,
      });
    } finally {
      setLoadingPay(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#FAF7F2] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <h1 className="font-['Fraunces'] text-3xl font-semibold text-[#261B1E] sm:text-4xl">
            {t('pricing.title')}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#5A4A4E] sm:text-base">
            {t('pricing.subtitle')}
          </p>
        </div>

        {plusMaint?.enabled && (
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-[#E5D3A8] bg-[#FFF9EC] p-4 shadow-2xs">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C59B48]/20 text-[#8C6821]">
                <Megaphone className="h-4 w-4" />
              </span>
              <div className="text-xs leading-relaxed text-[#6B4E16]">
                <p className="font-semibold text-sm text-[#4E370D]">
                  {(isEn ? plusMaint.title_en : plusMaint.title_id) || plusMaint.title_id}
                </p>
                <p className="mt-1">
                  {(isEn ? plusMaint.message_en : plusMaint.message_id) || plusMaint.message_id}
                </p>
              </div>
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            className={`mx-auto mt-6 max-w-2xl rounded-2xl border px-4 py-3 text-xs font-medium ${
              statusMessage.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : statusMessage.type === 'info'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {plans.map((plan) => {
            const isPremium = plan.code === 'premium';
            const isCurrent = activePlanCode === plan.code;
            const limits = plan.feature_limits;

            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl border p-8 ${
                  isPremium
                    ? 'border-2 border-[#C59B48]/70 bg-[#FFFDF9] shadow-lg shadow-[#C59B48]/10'
                    : 'border-[#EAE0D2] bg-[#FFFDF9]'
                }`}
              >
                {isPremium && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#7A2840] px-3 py-1 text-xs font-semibold text-white">
                    <Crown className="h-3.5 w-3.5 text-[#F2D08A]" />
                    Recommended
                  </span>
                )}

                <h2 className="mt-4 font-['Fraunces'] text-2xl font-semibold text-[#261B1E]">
                  {plan.name}
                </h2>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-['Fraunces'] text-4xl font-semibold text-[#261B1E]">
                    {formatCurrencyIDR(plan.price, plan.currency)}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-sm text-[#6E5D60]">{t('pricing.perMonth')}</span>
                  )}
                </div>

                <ul className="mt-6 space-y-3 text-sm text-[#4A3B3E]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#526254]" />
                    {limits.max_letters < 0
                      ? 'Surat tanpa batas'
                      : `Hingga ${limits.max_letters} surat`}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#526254]" />
                    {isPremium
                      ? `Hingga ${limits.max_photos_per_letter} foto bingkai Polaroid + Washi Tape`
                      : `Maksimal ${limits.max_photos_per_letter} foto standar per surat`}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#526254]" />
                    Pesan suara hingga {limits.max_voice_seconds} detik
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#526254]" />
                    {limits.premium_templates
                      ? 'Semua template Plus (Ornamen Gold Foil, Perangko Cap Pos, Tanda Tangan Gambar, Watermark & Catatan P.S.)'
                      : 'Template klasik minimalis (tanpa ornamen foil & perangko)'}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#526254]" />
                    {isPremium
                      ? 'Amplop pita satin, inner liner bermotif & efek kelopak/confetti'
                      : 'Amplop pembuka standar'}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#526254]" />
                    {limits.scheduled_send
                      ? 'Musik Premium & pengiriman terjadwal'
                      : 'Musik dasar & publikasi langsung'}
                  </li>
                </ul>

                <div className="mt-8">
                  {isCurrent ? (
                    <div className="w-full rounded-full border border-emerald-300 bg-emerald-50 py-2.5 text-center text-sm font-semibold text-emerald-800">
                      {t('pricing.currentPlan')}
                      {isPremium && subscription?.ends_at && (
                        <span className="ml-1.5 text-xs font-normal">
                          ({t('pricing.validUntil')} {formatDate(subscription.ends_at, lang)})
                        </span>
                      )}
                    </div>
                  ) : isPremium ? (
                    checkoutBlocked ? (
                      <div className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full border border-[#E5D3A8] bg-[#FAF5E8] py-2.5 text-sm font-semibold text-[#8C6821]">
                        <Wrench className="h-4 w-4" />
                        {isEn ? 'Under Maintenance' : 'Sedang Dalam Pemeliharaan'}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={loadingPay}
                        onClick={handleUpgrade}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#7A2840] py-2.5 text-sm font-semibold text-white transition hover:bg-[#621E32] disabled:opacity-60"
                      >
                        {loadingPay ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {t('pricing.processing')}
                          </>
                        ) : (
                          <>
                            <CreditCard className="h-4 w-4" />
                            {api.isDemoMode ? t('pricing.upgradeBtnDemo') : t('pricing.upgradeBtn')}
                          </>
                        )}
                      </button>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
