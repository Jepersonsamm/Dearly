import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Clock,
  CreditCard,
  Crown,
  Download,
  ImagePlus,
  Loader2,
  Megaphone,
  MessageCircle,
  QrCode,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';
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
  const showToast = useToastStore((s) => s.showToast);
  const [loadingPay, setLoadingPay] = useState(false);
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [senderName, setSenderName] = useState('');
  const [payNote, setPayNote] = useState('');
  const [submittingProof, setSubmittingProof] = useState(false);
  const [qrisModalError, setQrisModalError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    };
  }, [proofPreviewUrl]);

  const { data: plans = [] } = useQuery({
    queryKey: ['plans'],
    queryFn: () => api.listPlans(),
  });

  const { data: plusMaint } = useQuery({
    queryKey: ['platformSettings', 'plus_maintenance'],
    queryFn: () => api.getPlusMaintenance(),
    staleTime: 30_000,
  });

  const { data: manualQris } = useQuery({
    queryKey: ['platformSettings', 'manual_qris'],
    queryFn: () => api.getManualQrisConfig(),
    staleTime: 30_000,
  });

  const { data: userPayments = [] } = useQuery({
    queryKey: ['userPayments', profile?.id],
    queryFn: () => (profile ? api.listUserPayments(profile.id) : Promise.resolve([])),
    enabled: Boolean(profile),
  });

  const activePlanCode = isPlusSubscription(subscription) ? 'premium' : 'free';
  const lang = i18n.language === 'en' ? 'en' : 'id';
  const isEn = lang === 'en';
  const checkoutBlocked = Boolean(plusMaint?.enabled && plusMaint.block_checkout !== false);
  const useManualQris = manualQris ? manualQris.enabled : true;
  const pendingManualPayment = userPayments.find(
    (p) => p.provider === 'qris_manual' && p.status === 'pending'
  );
  const latestManualPayment = userPayments.find((p) => p.provider === 'qris_manual');
  const premiumPlan = plans.find((p) => p.code === 'premium');
  const buildWhatsappConfirmUrl = () => {
    const raw = (manualQris?.whatsapp_number || '').replace(/\D/g, '');
    if (!raw) return null;
    const normalized = raw.startsWith('0') ? `62${raw.slice(1)}` : raw;
    const amountText = formatCurrencyIDR(premiumPlan?.price ?? 20000, premiumPlan?.currency ?? 'IDR');
    const accountLabel = profile?.email || profile?.display_name || '-';
    const senderLabel = senderName.trim() || profile?.display_name || '-';
    const text = isEn
      ? `Hello ${manualQris?.merchant_name || 'Dearly'} Admin, I have transferred ${amountText} via QRIS for Dearly Plus.\nAccount: ${accountLabel}\nSender Name: ${senderLabel}\nPlease help verify my payment. Thank you!`
      : `Halo Admin ${manualQris?.merchant_name || 'Dearly'}, saya sudah transfer ${amountText} via QRIS untuk Dearly Plus.\nAkun: ${accountLabel}\nNama Pengirim: ${senderLabel}\nMohon bantuannya untuk verifikasi ya. Terima kasih!`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  };
  const whatsappConfirmUrl = buildWhatsappConfirmUrl();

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

  const closeQrisModal = () => {
    setShowQrisModal(false);
    setQrisModalError(null);
    setProofFile(null);
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
      setProofPreviewUrl(null);
    }
    setSenderName('');
    setPayNote('');
  };

  const handleSelectProofFile = (file: File | null) => {
    setQrisModalError(null);
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
      setProofPreviewUrl(null);
    }
    if (!file) {
      setProofFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setQrisModalError(
        isEn
          ? 'Payment proof must be JPG, PNG, or WEBP.'
          : 'Format bukti transfer harus JPG, PNG, atau WEBP.'
      );
      setProofFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setQrisModalError(
        isEn ? 'Maximum image size is 5 MB.' : 'Ukuran maksimal gambar adalah 5 MB.'
      );
      setProofFile(null);
      return;
    }
    setProofFile(file);
    setProofPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitManualProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!manualQris?.qris_image_url) {
      setQrisModalError(
        isEn
          ? 'QRIS image has not been configured by admin yet.'
          : 'Gambar QRIS belum diatur oleh admin.'
      );
      return;
    }
    if (!proofFile) {
      setQrisModalError(
        isEn
          ? 'Please attach your payment screenshot first.'
          : 'Harap unggah foto/screenshot bukti pembayaran terlebih dahulu.'
      );
      return;
    }
    setQrisModalError(null);
    setSubmittingProof(true);
    try {
      const payment = await api.submitManualQrisPayment(profile.id, {
        file: proofFile,
        senderName,
        note: payNote,
      });
      await queryClient.invalidateQueries({ queryKey: ['userPayments', profile.id] });
      closeQrisModal();
      const msg = isEn
        ? `Payment proof (${payment.provider_reference}) submitted! Admin will verify and activate Dearly Plus shortly.`
        : `Bukti pembayaran (${payment.provider_reference}) berhasil dikirim! Admin akan memverifikasi dan mengaktifkan Dearly Plus Anda.`;
      setStatusMessage({ type: 'success', text: msg });
      showToast(msg, 'success');
    } catch (err) {
      setQrisModalError((err as Error).message);
    } finally {
      setSubmittingProof(false);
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

    if (useManualQris) {
      setQrisModalError(null);
      setShowQrisModal(true);
      return;
    }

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
                      ? `Hingga ${limits.max_photos_per_letter} foto bingkai Polaroid + Washi Tape & Scrapbook Album`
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
                    ) : pendingManualPayment ? (
                      <div className="space-y-2.5">
                        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <Clock className="h-4 w-4 text-amber-700" />
                            {isEn ? 'Pending Admin Verification' : 'Menunggu Verifikasi Admin'}
                          </div>
                          <p className="mt-1 leading-relaxed">
                            {isEn
                              ? `Payment proof (${pendingManualPayment.provider_reference || '-'}) has been received. Your Dearly Plus will activate once approved.`
                              : `Bukti transfer (${pendingManualPayment.provider_reference || '-'}) sudah diterima. Dearly Plus akan aktif setelah disetujui admin.`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleUpgrade}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#DFD3C3] bg-white py-2 text-xs font-semibold text-[#5C4B4E] transition hover:border-[#8B2E46] hover:text-[#8B2E46]"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          {isEn ? 'View QRIS / Resubmit Proof' : 'Lihat QRIS / Kirim Ulang Bukti'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {latestManualPayment?.status === 'failed' && latestManualPayment.note && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                            {isEn ? 'Last proof rejected: ' : 'Bukti sebelumnya ditolak: '}
                            <span className="font-medium">{latestManualPayment.note}</span>
                          </div>
                        )}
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
                              {useManualQris ? (
                                <QrCode className="h-4 w-4" />
                              ) : (
                                <CreditCard className="h-4 w-4" />
                              )}
                              {useManualQris
                                ? isEn
                                  ? 'Pay via QRIS Manual'
                                  : 'Bayar via QRIS Manual'
                                : api.isDemoMode
                                  ? t('pricing.upgradeBtnDemo')
                                  : t('pricing.upgradeBtn')}
                            </>
                          )}
                        </button>
                      </div>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* QRIS Manual Payment Modal - only rendered when user clicks Pay */}
      {showQrisModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E5D7C6] bg-[#FFFDF9] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#EFE8DC] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7A2840]/10 text-[#7A2840]">
                  <QrCode className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-['Fraunces'] text-lg font-semibold text-[#261B1E]">
                    {isEn ? 'Dearly Plus QRIS Payment' : 'Pembayaran QRIS Dearly Plus'}
                  </h3>
                  <p className="text-xs text-[#6E5D60]">
                    {manualQris?.merchant_name || 'Dearly'} ·{' '}
                    <span className="font-semibold text-[#7A2840]">
                      {formatCurrencyIDR(premiumPlan?.price ?? 20000, premiumPlan?.currency ?? 'IDR')}
                    </span>{' '}
                    / 30 {isEn ? 'days' : 'hari'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeQrisModal}
                aria-label="Close"
                className="rounded-full p-1.5 text-[#6E5D60] hover:bg-[#FAF6F0] hover:text-[#261B1E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitManualProof} className="mt-5 space-y-4">
              {manualQris?.qris_image_url ? (
                <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4 text-center">
                  <img
                    src={manualQris.qris_image_url}
                    alt="QRIS Dearly Plus"
                    className="mx-auto max-h-64 w-auto rounded-xl border border-[#F1E8DC] object-contain"
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <a
                      href={manualQris.qris_image_url}
                      download="QRIS-Dearly-Plus.png"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD3C3] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-semibold text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {isEn ? 'Download QRIS' : 'Unduh Gambar QRIS'}
                    </a>
                    {whatsappConfirmUrl && (
                      <a
                        href={whatsappConfirmUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:opacity-95"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {isEn ? 'Confirm via WhatsApp' : 'Konfirmasi via WhatsApp'}
                      </a>
                    )}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#6E5D60]">
                    {(isEn ? manualQris.instructions_en : manualQris.instructions_id) ||
                      manualQris.instructions_id}
                  </p>
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2.5 text-left text-[11px] leading-relaxed text-amber-900">
                    <span className="font-semibold">
                      {isEn ? 'Security reminder: ' : 'Pengingat keamanan: '}
                    </span>
                    {isEn ? (
                      <>
                        Make sure the merchant name shown in your e-wallet / mobile banking app is{' '}
                        <strong className="font-bold text-amber-950">
                          {manualQris.merchant_name || 'Dearly'}
                        </strong>{' '}
                        before confirming payment.
                      </>
                    ) : (
                      <>
                        Pastikan nama merchant yang muncul di aplikasi e-wallet/m-banking Anda adalah{' '}
                        <strong className="font-bold text-amber-950">
                          {manualQris.merchant_name || 'Dearly'}
                        </strong>{' '}
                        sebelum menekan bayar.
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                  {isEn
                    ? 'The QRIS code has not been uploaded by the admin yet. Please try again shortly or contact the admin.'
                    : 'Kode QRIS pembayaran belum diunggah oleh admin. Silakan coba lagi beberapa saat atau hubungi admin.'}
                </div>
              )}

              {qrisModalError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {qrisModalError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2C1E21]">
                  {isEn ? 'Upload Payment Proof *' : 'Unggah Bukti Pembayaran *'}
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8C9B8] bg-[#FAF6F0]/60 p-4 text-center transition hover:border-[#8B2E46]">
                  {proofPreviewUrl ? (
                    <div className="space-y-2">
                      <img
                        src={proofPreviewUrl}
                        alt="Preview bukti"
                        className="mx-auto max-h-40 rounded-xl object-contain"
                      />
                      <p className="text-[11px] font-medium text-[#5C4B4E]">
                        {proofFile?.name} ·{' '}
                        <span className="text-[#8B2E46] underline">
                          {isEn ? 'Change image' : 'Ganti gambar'}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="h-6 w-6 text-[#8B2E46]" />
                      <p className="mt-1.5 text-xs font-semibold text-[#2C1E21]">
                        {isEn
                          ? 'Click to select transfer screenshot'
                          : 'Klik untuk pilih screenshot bukti transfer'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6E5D60]">
                        JPG, PNG, WEBP · Maks 5 MB
                      </p>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleSelectProofFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5C4B4E]">
                    {isEn ? 'Sender Name / E-Wallet' : 'Nama Pengirim / E-Wallet'}
                  </label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder={isEn ? 'e.g. Budi - GoPay' : 'mis. Budi - GoPay / BCA'}
                    maxLength={80}
                    className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs focus:border-[#8B2E46] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5C4B4E]">
                    {isEn ? 'Note (Optional)' : 'Catatan (Opsional)'}
                  </label>
                  <input
                    type="text"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder={isEn ? 'Payment time / ref' : 'Jam bayar / keterangan'}
                    maxLength={140}
                    className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs focus:border-[#8B2E46] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeQrisModal}
                  className="rounded-full border border-[#DFD3C3] px-4 py-2 text-xs font-semibold text-[#5C4B4E] hover:bg-[#FAF6F0]"
                >
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="submit"
                  disabled={submittingProof || !manualQris?.qris_image_url || !proofFile}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#7A2840] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#621E32] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submittingProof ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {isEn ? 'Submitting...' : 'Mengirim...'}
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      {isEn ? 'Submit Payment Proof' : 'Kirim Bukti Pembayaran'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
