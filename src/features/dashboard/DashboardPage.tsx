import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Camera, Crown, Eye, Gift, Heart, Mail, PenLine, Send, Sparkles, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { getEffectiveLimits, isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDate } from '@/lib/utils';
import { encodeUrlParam } from '@/lib/urlParam';

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { profile, subscription } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();
  const limits = getEffectiveLimits(subscription, profile?.bonus_letter_slots);
  const isPlus = isPlusSubscription(subscription);

  const { data: letters = [], isLoading } = useQuery({
    queryKey: ['letters', profile?.id],
    queryFn: () => api.listLetters(profile!.id),
    enabled: Boolean(profile),
  });

  const { data: favorites = [] } = useQuery({
    queryKey: ['favorites', profile?.id],
    queryFn: () => api.listFavorites(profile!.id),
    enabled: Boolean(profile),
  });

  const toggleFav = async (letterId: string) => {
    if (!profile) return;
    await api.toggleFavorite(profile.id, letterId);
    queryClient.invalidateQueries({ queryKey: ['favorites', profile.id] });
  };

  const handleDeleteLetter = async (letterId: string) => {
    if (!profile || !window.confirm(t('letters.confirmDelete'))) return;
    await api.deleteLetter(profile.id, letterId);
    await queryClient.invalidateQueries({ queryKey: ['letters', profile.id] });
    await queryClient.invalidateQueries({ queryKey: ['favorites', profile.id] });
    showToast(
      i18n.language === 'en' ? 'Letter deleted.' : 'Surat berhasil dihapus.',
      'info'
    );
  };

  const publishedCount = letters.filter((l) => l.status === 'published').length;
  const draftCount = letters.filter((l) => l.status === 'draft').length;
  const totalViews = letters.reduce((sum, l) => sum + (l.view_count || 0), 0);
  const favoriteLetters = letters.filter((l) => favorites.includes(l.id));
  const lang = i18n.language === 'en' ? 'en' : 'id';

  const stats = [
    { label: t('dashboard.totalLetters'), value: letters.length, icon: Mail },
    { label: t('dashboard.publishedLetters'), value: publishedCount, icon: Send },
    { label: t('dashboard.draftLetters'), value: draftCount, icon: PenLine },
    { label: t('dashboard.totalViews'), value: totalViews, icon: Eye },
  ];

  const quotaReached = limits.max_letters >= 0 && letters.length >= limits.max_letters;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-3xl font-bold text-[#2C1E21]">
              {t('dashboard.welcome', { name: profile?.display_name || 'Writer' })}
            </h1>
            <Link
              to="/pricing"
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                isPlus
                  ? 'bg-[#C59B48]/20 text-[#8C6821]'
                  : 'border border-[#DFD3C3] bg-white text-[#5C4B4E]'
              }`}
            >
              {isPlus && <Crown className="h-3.5 w-3.5 text-[#C59B48]" />}
              {isPlus
                ? 'Dearly Plus'
                : `Free (${letters.length}/${limits.max_letters})`}
            </Link>
          </div>
          <p className="mt-1 text-sm text-[#6E5D60]">{t('dashboard.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!quotaReached && (
            <Link
              to="/letters/create?format=scrapbook"
              className="inline-flex items-center gap-2 rounded-full border border-[#DFD3C3] bg-white px-4 py-2.5 text-sm font-semibold text-[#7A2840] shadow-2xs transition hover:border-[#8B2E46]"
            >
              <Camera className="h-4 w-4" />
              {lang === 'en' ? 'New Scrapbook' : 'Buat Scrapbook'}
            </Link>
          )}
          <Link
            to={quotaReached ? '/pricing' : '/letters/create'}
            className="inline-flex items-center gap-2 rounded-full bg-[#8B2E46] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#6D2135]"
          >
            {quotaReached ? <Crown className="h-4 w-4 text-[#F2D08A]" /> : <Sparkles className="h-4 w-4" />}
            {quotaReached ? 'Upgrade ke Dearly Plus' : t('nav.createLetter')}
          </Link>
        </div>
      </div>

      {/* Referral Banner */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DFD3C3] bg-gradient-to-r from-[#FAF3E8] to-[#F6E8EC] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8B2E46]/10 text-[#8B2E46]">
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <p className="font-serif text-sm font-bold text-[#2C1E21]">
              {lang === 'en'
                ? 'Invite friends, get free letter slots & Dearly Plus!'
                : 'Ajak teman, dapat slot surat & Dearly Plus gratis!'}
            </p>
            <p className="text-xs text-[#6E5D60]">
              {lang === 'en'
                ? '+1 slot per friend. Every 3 friends earns 7 days of Dearly Plus.'
                : '+1 slot per teman. Tiap 3 teman dapat 7 hari Dearly Plus gratis.'}
            </p>
          </div>
        </div>
        <Link
          to="/referrals"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#8B2E46]/30 bg-white px-4 py-2 text-xs font-semibold text-[#8B2E46] transition hover:bg-[#8B2E46] hover:text-white"
        >
          <Gift className="h-3.5 w-3.5" />
          {lang === 'en' ? 'Open Referral Program' : 'Buka Program Referral'}
        </Link>
      </div>

      {/* Stats */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((st) => (
          <div
            key={st.label}
            className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6E5D60]">
                {st.label}
              </span>
              <st.icon className="h-4 w-4 text-[#8B2E46]" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-[#2C1E21]">{st.value}</p>
          </div>
        ))}
      </div>

      {/* Recent & Favorites */}
      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[#2C1E21]">
              {t('dashboard.recentLetters')}
            </h2>
            <Link to="/letters" className="text-xs font-semibold text-[#8B2E46] hover:underline">
              {t('nav.letters')} →
            </Link>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-[#E5D7C6] bg-white p-8 text-center text-sm text-[#6E5D60]">
              Loading...
            </div>
          ) : letters.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8C9B8] bg-white/70 p-10 text-center">
              <p className="text-sm text-[#6E5D60]">{t('dashboard.emptyLetters')}</p>
              <Link
                to="/letters/create"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#8B2E46] px-5 py-2 text-xs font-semibold text-white"
              >
                {t('nav.createLetter')}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {letters.slice(0, 5).map((letter) => {
                const isFav = favorites.includes(letter.id);
                return (
                  <div
                    key={letter.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5D7C6] bg-white p-4 transition hover:border-[#8B2E46]/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={`/letters/${encodeUrlParam(letter.id)}/edit`}
                          className="truncate font-serif text-lg font-semibold text-[#2C1E21] hover:text-[#8B2E46]"
                        >
                          {letter.title}
                        </Link>
                        {letter.design_config?.format === 'scrapbook' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#C59B48]/20 px-2 py-0.5 text-[10px] font-semibold text-[#8C6821]">
                            <Camera className="h-3 w-3" /> Scrapbook
                          </span>
                        )}
                        <StatusBadge status={letter.status} />
                      </div>
                      <p className="mt-1 text-xs text-[#6E5D60]">
                        {t('letters.to')}: <span className="font-medium">{letter.recipient_name || '-'}</span> ·{' '}
                        {formatDate(letter.updated_at, lang)} · {t('letters.views')}: {letter.view_count}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleFav(letter.id)}
                        className={`rounded-full p-2 transition ${
                          isFav ? 'text-[#8B2E46]' : 'text-[#A09092] hover:text-[#8B2E46]'
                        }`}
                        title={t('letters.favorite')}
                      >
                        <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                      <Link
                        to={`/letters/${encodeUrlParam(letter.id)}/edit`}
                        className="rounded-full border border-[#DFD3C3] px-3.5 py-1.5 text-xs font-semibold text-[#2C1E21] hover:border-[#8B2E46] hover:text-[#8B2E46]"
                      >
                        {t('letters.edit')}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteLetter(letter.id)}
                        className="rounded-full border border-[#DFD3C3] p-1.5 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                        title={t('letters.delete')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-4 font-serif text-xl font-bold text-[#2C1E21]">
            {t('dashboard.favorites')}
          </h2>
          <div className="rounded-2xl border border-[#E5D7C6] bg-[#FFFDF8] p-5">
            {favoriteLetters.length === 0 ? (
              <p className="text-xs text-[#6E5D60]">
                Tandai surat dengan ikon hati untuk akses cepat di sini.
              </p>
            ) : (
              <div className="space-y-3">
                {favoriteLetters.map((l) => (
                  <Link
                    key={l.id}
                    to={`/letters/${encodeUrlParam(l.id)}/edit`}
                    className="block rounded-xl border border-[#EAE0D2] bg-white p-3 hover:border-[#8B2E46]/40"
                  >
                    <p className="font-serif text-sm font-semibold text-[#2C1E21]">{l.title}</p>
                    <p className="mt-0.5 text-xs text-[#6E5D60]">
                      {t('letters.to')}: {l.recipient_name || '-'}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
