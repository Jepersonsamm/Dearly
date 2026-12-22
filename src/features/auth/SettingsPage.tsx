import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Check, CreditCard, Crown, Eye, Lock, RefreshCw, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { setAppLanguage } from '@/lib/i18n';
import { isPlusSubscription } from '@/lib/planLimits';
import { formatCurrencyIDR, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/hooks/useAuthStore';

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'id';
  const isEn = lang === 'en';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile, subscription, setProfile, refreshSubscription, signOut } = useAuthStore();
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [language, setLanguage] = useState<'id' | 'en'>(profile?.preferred_language ?? 'id');
  const [saved, setSaved] = useState(false);

  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
  const [proofViewerUrl, setProofViewerUrl] = useState<string | null>(null);
  const [loadingProofId, setLoadingProofId] = useState<string | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const { data: payments = [] } = useQuery({
    queryKey: ['userPayments', profile?.id],
    queryFn: () => api.listUserPayments(profile!.id),
    enabled: Boolean(profile),
  });

  const isPlus = isPlusSubscription(subscription);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!profile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await api.updateProfile(profile.id, {
      display_name: displayName,
      preferred_language: language,
    });
    await setAppLanguage(language);
    setProfile({ ...profile, ...updated });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);

    if (newPassword.length < 6) {
      setPasswordError(
        isEn ? 'Password must be at least 6 characters.' : 'Password minimal 6 karakter.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(
        isEn ? 'Passwords do not match.' : 'Konfirmasi password tidak cocok.'
      );
      return;
    }

    setUpdatingPassword(true);
    try {
      await api.updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 3000);
    } catch (err) {
      setPasswordError((err as Error).message);
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleVerifyOrder = async (orderId: string) => {
    if (!profile) return;
    setVerifyingOrderId(orderId);
    setPaymentNotice(null);
    try {
      const res = await api.verifyMidtransPayment(orderId);
      await refreshSubscription();
      await queryClient.invalidateQueries({ queryKey: ['userPayments', profile.id] });
      if (res.status === 'paid') {
        setPaymentNotice({
          type: 'success',
          text: isEn
            ? `Payment ${orderId} confirmed! Dearly Plus is now active.`
            : `Pembayaran ${orderId} terkonfirmasi! Dearly Plus sekarang aktif.`,
        });
      } else {
        setPaymentNotice({
          type: 'info',
          text: res.midtransStatus
            ? `Status ${orderId}: ${res.midtransStatus}`
            : `Status ${orderId}: ${res.status.toUpperCase()}.`,
        });
      }
    } catch (err) {
      setPaymentNotice({
        type: 'error',
        text: (err as Error).message,
      });
    } finally {
      setVerifyingOrderId(null);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm(t('settings.deleteConfirm'))) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteAccount(profile.id);
      await signOut();
      navigate('/');
    } catch (err) {
      setDeleteError((err as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-[#2C1E21]">{t('settings.title')}</h1>

      <form
        onSubmit={handleSave}
        className="mt-6 space-y-5 rounded-3xl border border-[#E5D7C6] bg-white p-6 shadow-xs"
      >
        <h2 className="font-serif text-lg font-semibold text-[#2C1E21]">
          {t('settings.profileSection')}
        </h2>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {t('auth.email')}
          </label>
          <input
            type="text"
            disabled
            value={profile.email ?? profile.id}
            className="w-full rounded-xl border border-[#EAE0D2] bg-stone-50 px-3.5 py-2.5 text-sm text-[#6E5D60]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {t('auth.displayName')}
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {t('settings.language')}
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'id' | 'en')}
            className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none"
          >
            <option value="id">Bahasa Indonesia</option>
            <option value="en">English</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-full bg-[#8B2E46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135]"
          >
            {t('settings.saveChanges')}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Check className="h-4 w-4" />
              {isEn ? 'Saved' : 'Tersimpan'}
            </span>
          )}
        </div>
      </form>

      {/* Payment History & Subscription */}
      <section className="mt-8 rounded-3xl border border-[#E5D7C6] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#8B2E46]" />
            <h2 className="font-serif text-lg font-semibold text-[#2C1E21]">
              {t('pricing.historyTitle')}
            </h2>
          </div>
          <Link
            to="/pricing"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isPlus
                ? 'bg-[#C59B48]/20 text-[#8C6821]'
                : 'border border-[#DFD3C3] bg-[#FAF6F0] text-[#5C4B4E] hover:border-[#8B2E46]'
            }`}
          >
            {isPlus && <Crown className="h-3.5 w-3.5 text-[#C59B48]" />}
            {isPlus
              ? subscription?.ends_at
                ? `Dearly Plus · ${t('pricing.validUntil')} ${formatDate(subscription.ends_at, lang)}`
                : 'Dearly Plus'
              : isEn
                ? 'Free Plan · Upgrade'
                : 'Paket Free · Upgrade'}
          </Link>
        </div>

        {paymentNotice && (
          <div
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              paymentNotice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : paymentNotice.type === 'info'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {paymentNotice.text}
          </div>
        )}

        {payments.length === 0 ? (
          <p className="mt-3 text-xs text-[#6E5D60]">{t('pricing.noHistory')}</p>
        ) : (
          <div className="mt-4 space-y-2.5 text-xs">
            {payments.map((pay) => (
              <div
                key={pay.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE0D2] bg-[#FAF7F2]/60 px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-[#261B1E]">
                    {formatCurrencyIDR(pay.amount, pay.currency)} ·{' '}
                    {pay.provider === 'qris_manual' ? 'QRIS Manual' : pay.provider.toUpperCase()}
                  </p>
                  <p className="mt-0.5 text-[#6E5D60]">
                    Order: {pay.provider_reference || '-'} · {formatDate(pay.created_at, lang)}
                  </p>
                  {(pay.sender_name || pay.note) && (
                    <p className="mt-0.5 text-[11px] text-[#6E5D60]">
                      {pay.sender_name ? `${isEn ? 'Sender' : 'Pengirim'}: ${pay.sender_name}` : ''}
                      {pay.sender_name && pay.note ? ' · ' : ''}
                      {pay.note ? `${isEn ? 'Note' : 'Catatan'}: ${pay.note}` : ''}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {pay.proof_path && (
                    <button
                      type="button"
                      disabled={loadingProofId === pay.id}
                      onClick={async () => {
                        setLoadingProofId(pay.id);
                        try {
                          const url = await api.getPaymentProofUrl(pay.proof_path!);
                          if (url) setProofViewerUrl(url);
                        } catch (err) {
                          setPaymentNotice({
                            type: 'error',
                            text: (err as Error).message,
                          });
                        } finally {
                          setLoadingProofId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD4C7] bg-white px-3 py-1 text-[11px] font-semibold text-[#5C4B4E] transition hover:border-[#7A2840] hover:text-[#7A2840] disabled:opacity-50"
                    >
                      <Eye className="h-3 w-3" />
                      {loadingProofId === pay.id
                        ? isEn
                          ? 'Loading...'
                          : 'Memuat...'
                        : isEn
                          ? 'View Proof'
                          : 'Lihat Bukti'}
                    </button>
                  )}
                  {pay.status === 'pending' &&
                    pay.provider === 'midtrans' &&
                    pay.provider_reference && (
                      <button
                        type="button"
                        disabled={verifyingOrderId === pay.provider_reference}
                        onClick={() => handleVerifyOrder(pay.provider_reference!)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DFD4C7] bg-white px-3 py-1 text-[11px] font-semibold text-[#7A2840] transition hover:border-[#7A2840] disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${
                            verifyingOrderId === pay.provider_reference ? 'animate-spin' : ''
                          }`}
                        />
                        {isEn ? 'Check Status' : 'Cek Status'}
                      </button>
                    )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                      pay.status === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : pay.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {pay.status === 'pending'
                      ? isEn
                        ? 'Pending Review'
                        : 'Menunggu Verifikasi'
                      : pay.status === 'paid'
                        ? isEn
                          ? 'Paid'
                          : 'Lunas'
                        : pay.status === 'failed'
                          ? isEn
                            ? 'Rejected'
                            : 'Ditolak'
                          : pay.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="mt-8 space-y-4 rounded-3xl border border-[#E5D7C6] bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#8B2E46]" />
          <h2 className="font-serif text-lg font-semibold text-[#2C1E21]">
            {isEn ? 'Change Password' : 'Ubah Password'}
          </h2>
        </div>

        {api.isDemoMode && (
          <p className="rounded-xl bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
            {isEn
              ? 'Demo Mode: password changes only take effect on live Supabase accounts.'
              : 'Mode Demo: perubahan password hanya berlaku pada akun Supabase live.'}
          </p>
        )}

        {passwordError && (
          <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {passwordError}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {isEn ? 'New Password' : 'Password Baru'}
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            disabled={api.isDemoMode || updatingPassword}
            className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none disabled:bg-stone-50"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#5C4B4E]">
            {isEn ? 'Confirm New Password' : 'Konfirmasi Password Baru'}
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            disabled={api.isDemoMode || updatingPassword}
            className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2.5 text-sm focus:border-[#8B2E46] focus:outline-none disabled:bg-stone-50"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={api.isDemoMode || updatingPassword || !newPassword}
            className="rounded-full bg-[#8B2E46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135] disabled:opacity-50"
          >
            {updatingPassword
              ? isEn
                ? 'Updating...'
                : 'Memperbarui...'
              : isEn
                ? 'Update Password'
                : 'Perbarui Password'}
          </button>
          {passwordSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Check className="h-4 w-4" />
              {isEn ? 'Password updated' : 'Password diperbarui'}
            </span>
          )}
        </div>
      </form>

      <div className="mt-8 rounded-3xl border border-rose-200 bg-rose-50/60 p-6">
        <h2 className="font-serif text-lg font-semibold text-rose-900">
          {t('settings.dangerZone')}
        </h2>
        {deleteError && (
          <div className="mt-3 rounded-xl bg-rose-100 p-3 text-xs text-rose-800">
            {deleteError}
          </div>
        )}
        <button
          type="button"
          disabled={deleting}
          onClick={handleDeleteAccount}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" />
          {deleting ? t('editor.saving') : t('settings.deleteAccount')}
        </button>
      </div>

      {proofViewerUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setProofViewerUrl(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-xl overflow-hidden rounded-3xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-sm font-semibold text-[#2C1E21]">
                {isEn ? 'Payment Proof' : 'Bukti Pembayaran'}
              </p>
              <button
                type="button"
                onClick={() => setProofViewerUrl(null)}
                className="rounded-full p-1 text-[#6E5D60] hover:bg-[#FAF6F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={proofViewerUrl}
              alt="Bukti Pembayaran"
              className="max-h-[75vh] w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
