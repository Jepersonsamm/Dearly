import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Copy,
  Crown,
  Gift,
  MailPlus,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';
import { formatDate } from '@/lib/utils';

export function ReferralPage() {
  const { i18n } = useTranslation();
  const isEn = i18n.language === 'en';
  const queryClient = useQueryClient();
  const { profile, setProfile, refreshSubscription } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [claimCode, setClaimCode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState<string | null>(null);

  const { data: summary, isLoading } = useQuery({
    queryKey: ['referralSummary', profile?.id],
    queryFn: () => api.getMyReferralSummary(),
    enabled: Boolean(profile),
  });

  if (!profile) return null;

  const referralCode = summary?.referral_code || '';
  const inviteLink =
    typeof window !== 'undefined' && referralCode
      ? `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`
      : '';
  const progress = summary?.next_plus_milestone_progress ?? 0;
  const remainingForPlus = 3 - progress;
  const progressPct = Math.round((progress / 3) * 100);

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
      showToast(
        isEn ? 'Copied to clipboard!' : 'Berhasil disalin ke clipboard!',
        'success'
      );
    } catch {
      showToast(isEn ? 'Failed to copy.' : 'Gagal menyalin.', 'error');
    }
  };

  const handleShareWhatsApp = () => {
    const message = isEn
      ? `Write interactive digital love letters on Dearly! Use my referral code ${referralCode} to get +1 bonus free letter slot: ${inviteLink}`
      : `Yuk tulis surat digital interaktif di Dearly! Pakai kode referralku ${referralCode} buat dapat +1 bonus slot surat gratis: ${inviteLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const handleClaimCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimCode.trim()) return;
    setClaiming(true);
    setClaimError(null);
    setClaimSuccess(null);
    try {
      const res = await api.applyReferralCode(claimCode.trim());
      setClaimCode('');
      setClaimSuccess(
        isEn
          ? `Referral applied! You received +${res.bonus_slots_awarded} bonus letter slot from ${res.referrer_name}.`
          : `Kode referral berhasil digunakan! Kamu mendapat +${res.bonus_slots_awarded} bonus slot surat dari ${res.referrer_name}.`
      );
      const refreshedProfile = await api.getSessionProfile();
      if (refreshedProfile) setProfile(refreshedProfile);
      await refreshSubscription();
      await queryClient.invalidateQueries({ queryKey: ['referralSummary', profile.id] });
    } catch (err) {
      setClaimError((err as Error).message);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="rounded-3xl border border-[#DFD3C3] bg-gradient-to-br from-[#FAF4EB] via-white to-[#F7E8EC] p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B2E46]/10 px-3 py-1 text-xs font-semibold text-[#8B2E46]">
              <Gift className="h-3.5 w-3.5" />
              {isEn ? 'Referral Program' : 'Program Referral'}
            </span>
            <h1 className="mt-3 font-serif text-3xl font-bold text-[#2C1E21]">
              {isEn
                ? 'Invite Friends, Earn Free Slots & Dearly Plus'
                : 'Ajak Teman, Dapat Slot & Dearly Plus Gratis'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#6E5D60]">
              {isEn
                ? 'Every friend who signs up with your code gives both of you +1 free letter slot. Every 3 friends earns you 7 days of Dearly Plus for free!'
                : 'Setiap teman yang mendaftar dengan kodemu akan memberi kalian berdua +1 slot surat gratis. Setiap kelipatan 3 teman, kamu langsung dapat 7 hari Dearly Plus gratis!'}
            </p>
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#8B2E46] text-white shadow-sm">
            <Sparkles className="h-7 w-7 text-[#F2D08A]" />
          </div>
        </div>

        {/* Code & Invite Link */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5D60]">
              {isEn ? 'Your Referral Code' : 'Kode Referral Anda'}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="font-mono text-xl font-bold tracking-wider text-[#8B2E46]">
                {isLoading ? '...' : referralCode}
              </span>
              <button
                type="button"
                disabled={!referralCode}
                onClick={() => copyText(referralCode, 'code')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD3C3] px-3 py-1.5 text-xs font-semibold text-[#5C4B4E] transition hover:border-[#8B2E46] hover:text-[#8B2E46] disabled:opacity-50"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCode ? (isEn ? 'Copied' : 'Disalin') : (isEn ? 'Copy' : 'Salin')}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5D7C6] bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5D60]">
              {isEn ? 'Shareable Invite Link' : 'Tautan Undangan'}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={inviteLink}
                className="w-full truncate rounded-lg bg-[#FAF6F0] px-2.5 py-1.5 text-xs text-[#5C4B4E] focus:outline-none"
              />
              <button
                type="button"
                disabled={!inviteLink}
                onClick={() => copyText(inviteLink, 'link')}
                className="shrink-0 rounded-full bg-[#8B2E46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6D2135] disabled:opacity-50"
              >
                {copiedLink ? (isEn ? 'Copied' : 'Disalin') : (isEn ? 'Copy' : 'Salin')}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={!referralCode}
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Share2 className="h-3.5 w-3.5" />
            {isEn ? 'Share via WhatsApp' : 'Bagikan via WhatsApp'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5">
          <div className="flex items-center justify-between text-[#6E5D60]">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isEn ? 'Friends Joined' : 'Teman Bergabung'}
            </span>
            <Users className="h-4 w-4 text-[#8B2E46]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-[#2C1E21]">
            {summary?.total_referred ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5">
          <div className="flex items-center justify-between text-[#6E5D60]">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isEn ? 'Bonus Letter Slots' : 'Bonus Slot Surat'}
            </span>
            <MailPlus className="h-4 w-4 text-[#8B2E46]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-[#2C1E21]">
            +{summary?.bonus_letter_slots ?? profile.bonus_letter_slots ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5">
          <div className="flex items-center justify-between text-[#6E5D60]">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {isEn ? 'Free Plus Earned' : 'Plus Gratis Didapat'}
            </span>
            <Crown className="h-4 w-4 text-[#C59B48]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-[#2C1E21]">
            {summary?.total_plus_days_earned ?? 0}{' '}
            <span className="text-sm font-normal text-[#6E5D60]">
              {isEn ? 'days' : 'hari'}
            </span>
          </p>
        </div>
      </div>

      {/* Milestone Progress */}
      <div className="mt-6 rounded-2xl border border-[#E5D7C6] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-[#C59B48]" />
            <h2 className="font-serif text-lg font-bold text-[#2C1E21]">
              {isEn ? 'Progress to Free 7-Day Dearly Plus' : 'Progres ke 7 Hari Dearly Plus Gratis'}
            </h2>
          </div>
          <span className="rounded-full bg-[#C59B48]/15 px-3 py-1 text-xs font-semibold text-[#8C6821]">
            {progress} / 3 {isEn ? 'friends' : 'teman'}
          </span>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#F1E8DC]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8B2E46] to-[#C59B48] transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="mt-2.5 text-xs text-[#6E5D60]">
          {isEn
            ? `Invite ${remainingForPlus} more ${remainingForPlus === 1 ? 'friend' : 'friends'} to unlock 7 days of Dearly Plus automatically.`
            : `Ajak ${remainingForPlus} teman lagi untuk langsung membuka 7 hari Dearly Plus gratis secara otomatis.`}
        </p>
      </div>

      {/* Claim a Referral Code */}
      {!summary?.referred_by && (
        <div className="mt-6 rounded-2xl border border-[#E5D7C6] bg-white p-6">
          <h2 className="font-serif text-lg font-bold text-[#2C1E21]">
            {isEn ? 'Have a Referral Code?' : 'Punya Kode Referral dari Teman?'}
          </h2>
          <p className="mt-1 text-xs text-[#6E5D60]">
            {isEn
              ? 'Enter your friend’s code once to claim +1 bonus free letter slot for both of you.'
              : 'Masukkan kode dari temanmu sekali saja untuk klaim +1 bonus slot surat gratis.'}
          </p>
          <form onSubmit={handleClaimCode} className="mt-4 flex flex-wrap gap-2.5">
            <input
              type="text"
              value={claimCode}
              onChange={(e) => setClaimCode(e.target.value.toUpperCase())}
              placeholder="DEAR-XXXXXX"
              className="w-full max-w-xs rounded-xl border border-[#DFD3C3] bg-[#FAF6F0]/40 px-3.5 py-2 font-mono text-sm uppercase focus:border-[#8B2E46] focus:outline-none"
            />
            <button
              type="submit"
              disabled={claiming || !claimCode.trim()}
              className="rounded-full bg-[#8B2E46] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#6D2135] disabled:opacity-50"
            >
              {claiming
                ? isEn
                  ? 'Applying...'
                  : 'Memproses...'
                : isEn
                  ? 'Claim Bonus'
                  : 'Klaim Bonus'}
            </button>
          </form>
          {claimError && (
            <p className="mt-2.5 text-xs font-medium text-rose-600">{claimError}</p>
          )}
          {claimSuccess && (
            <p className="mt-2.5 text-xs font-medium text-emerald-700">{claimSuccess}</p>
          )}
        </div>
      )}

      {/* Referral History */}
      <div className="mt-6 rounded-2xl border border-[#E5D7C6] bg-white p-6">
        <h2 className="font-serif text-lg font-bold text-[#2C1E21]">
          {isEn ? 'Invited Friends History' : 'Riwayat Teman yang Bergabung'}
        </h2>
        {!summary?.referrals.length ? (
          <div className="mt-4 rounded-xl bg-[#FAF6F0]/60 p-6 text-center text-sm text-[#6E5D60]">
            {isEn
              ? 'No friends have used your code yet. Share your link to start earning!'
              : 'Belum ada teman yang menggunakan kodemu. Bagikan tautanmu untuk mulai dapat bonus!'}
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#F0E6DA]">
            {summary.referrals.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#2C1E21]">{item.referred_name}</p>
                  <p className="text-xs text-[#6E5D60]">{formatDate(item.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#8B2E46]/10 px-2.5 py-0.5 text-xs font-semibold text-[#8B2E46]">
                    +{item.bonus_slots_awarded} {isEn ? 'slot' : 'slot'}
                  </span>
                  {item.plus_days_awarded > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C59B48]/20 px-2.5 py-0.5 text-xs font-semibold text-[#8C6821]">
                      <Crown className="h-3 w-3" />+{item.plus_days_awarded}{' '}
                      {isEn ? 'days Plus' : 'hari Plus'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
