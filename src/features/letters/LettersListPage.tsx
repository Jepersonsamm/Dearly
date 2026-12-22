import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Archive,
  Ban,
  Camera,
  Check,
  Copy,
  CopyPlus,
  Crown,
  ExternalLink,
  Heart,
  PenLine,
  QrCode,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { getEffectiveLimits, isPlusSubscription } from '@/lib/planLimits';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useToastStore } from '@/hooks/useToastStore';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { QrCodeModal } from '@/components/shared/QrCodeModal';
import { LetterActivityModal } from '@/components/shared/LetterActivityModal';
import { Letter, LetterStatus } from '@/types';
import { formatDate } from '@/lib/utils';
import { encodeUrlParam } from '@/lib/urlParam';

const STATUSES: Array<LetterStatus | 'all'> = [
  'all',
  'draft',
  'scheduled',
  'published',
  'expired',
  'archived',
  'disabled',
];

export function LettersListPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { profile, subscription } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();
  const limits = getEffectiveLimits(subscription, profile?.bonus_letter_slots);
  const isPlus = isPlusSubscription(subscription);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LetterStatus | 'all'>('all');
  const [formatFilter, setFormatFilter] = useState<'all' | 'letter' | 'scrapbook'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [qrLetter, setQrLetter] = useState<Letter | null>(null);
  const [activityLetter, setActivityLetter] = useState<Letter | null>(null);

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

  const filtered = letters.filter((l) => {
    const matchStatus = statusFilter === 'all' || l.status === statusFilter;
    const itemFormat = l.design_config?.format === 'scrapbook' ? 'scrapbook' : 'letter';
    const matchFormat = formatFilter === 'all' || itemFormat === formatFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.recipient_name.toLowerCase().includes(q);
    return matchStatus && matchFormat && matchSearch;
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['letters', profile?.id] });

  const handleArchive = async (id: string) => {
    if (!profile) return;
    await api.updateLetter(profile.id, id, { status: 'archived' });
    refresh();
  };

  const handleDisable = async (id: string) => {
    if (!profile) return;
    await api.updateLetter(profile.id, id, { status: 'disabled', is_active: false });
    refresh();
    showToast(
      lang === 'en' ? 'Letter link disabled.' : 'Tautan surat dinonaktifkan.',
      'info'
    );
  };

  const handleReactivate = async (letter: Letter) => {
    if (!profile) return;
    const nextStatus: LetterStatus =
      letter.last_share_token || letter.published_at ? 'published' : 'draft';
    await api.updateLetter(profile.id, letter.id, {
      status: nextStatus,
      is_active: true,
    });
    refresh();
    showToast(
      lang === 'en'
        ? `Letter reactivated as ${nextStatus}.`
        : nextStatus === 'published'
          ? 'Surat dan tautannya berhasil diaktifkan kembali.'
          : 'Surat dikembalikan ke Draft.',
      'success'
    );
  };

  const handleDuplicate = async (letter: Letter) => {
    if (!profile) return;
    if (quotaReached) {
      showToast(
        lang === 'en'
          ? 'Free plan letter limit reached. Upgrade to Dearly Plus for unlimited letters.'
          : 'Kuota surat paket Free penuh. Upgrade ke Dearly Plus untuk surat tanpa batas.',
        'info'
      );
      navigate('/pricing');
      return;
    }
    setDuplicatingId(letter.id);
    try {
      const suffix = lang === 'en' ? ' (Copy)' : ' (Salinan)';
      await api.createLetter(profile.id, {
        title: `${letter.title}${suffix}`,
        recipient_name: letter.recipient_name,
        content: letter.content,
        template_id: letter.template_id,
        music_track_id: letter.music_track_id,
        design_config: letter.design_config,
      });
      await refresh();
      showToast(
        lang === 'en'
          ? 'Letter duplicated as a new draft!'
          : 'Surat berhasil diduplikasi sebagai draft baru!',
        'success'
      );
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!profile || !window.confirm(t('letters.confirmDelete'))) return;
    await api.deleteLetter(profile.id, id);
    await refresh();
    await queryClient.invalidateQueries({ queryKey: ['favorites', profile.id] });
    showToast(lang === 'en' ? 'Letter deleted.' : 'Surat berhasil dihapus.', 'info');
  };

  const handleToggleFav = async (id: string) => {
    if (!profile) return;
    await api.toggleFavorite(profile.id, id);
    queryClient.invalidateQueries({ queryKey: ['favorites', profile.id] });
  };

  const handleCopyShareLink = async (letterId: string, token: string) => {
    const url = `${window.location.origin}/letter/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(letterId);
      setTimeout(() => setCopiedId((prev) => (prev === letterId ? null : prev)), 2000);
    } catch {
      window.prompt('Salin tautan surat:', url);
    }
  };

  const lang = i18n.language === 'en' ? 'en' : 'id';
  const quotaReached = limits.max_letters >= 0 && letters.length >= limits.max_letters;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-3xl font-bold text-[#2C1E21]">{t('letters.title')}</h1>
          <Link
            to="/pricing"
            className="rounded-full border border-[#DFD3C3] bg-white px-3 py-1 text-xs font-semibold text-[#5C4B4E]"
          >
            {isPlus ? 'Dearly Plus' : `${letters.length}/${limits.max_letters} (Free)`}
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!quotaReached && (
            <Link
              to="/letters/create?format=scrapbook"
              className="inline-flex items-center gap-2 rounded-full border border-[#DFD3C3] bg-white px-4 py-2.5 text-sm font-semibold text-[#7A2840] hover:border-[#8B2E46]"
            >
              <Camera className="h-4 w-4" />
              {lang === 'en' ? 'New Scrapbook' : 'Buat Scrapbook'}
            </Link>
          )}
          <Link
            to={quotaReached ? '/pricing' : '/letters/create'}
            className="inline-flex items-center gap-2 rounded-full bg-[#8B2E46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135]"
          >
            {quotaReached ? <Crown className="h-4 w-4 text-[#F2D08A]" /> : <PenLine className="h-4 w-4" />}
            {quotaReached ? 'Upgrade Dearly Plus' : t('nav.createLetter')}
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C7A7D]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('letters.searchPlaceholder')}
            className="w-full rounded-full border border-[#DFD3C3] bg-white py-2 pl-10 pr-4 text-sm focus:border-[#8B2E46] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: lang === 'en' ? 'All Formats' : 'Semua Format' },
              { id: 'letter', label: lang === 'en' ? 'Letters' : 'Surat' },
              { id: 'scrapbook', label: 'Scrapbook' },
            ] as const
          ).map((fmt) => (
            <button
              key={fmt.id}
              type="button"
              onClick={() => setFormatFilter(fmt.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                formatFilter === fmt.id
                  ? 'bg-[#C59B48]/25 text-[#6B4E16] ring-1 ring-[#C59B48]'
                  : 'border border-[#DFD3C3] bg-white text-[#5C4B4E] hover:border-[#C59B48]'
              }`}
            >
              {fmt.label}
            </button>
          ))}
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-[#8B2E46] text-white'
                  : 'border border-[#DFD3C3] bg-white text-[#5C4B4E] hover:border-[#8B2E46]/40'
              }`}
            >
              {st === 'all' ? t('letters.allStatuses') : t(`letters.status.${st}`)}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="mt-6 space-y-3">
        {isLoading ? (
          <div className="rounded-2xl border border-[#E5D7C6] bg-white p-10 text-center text-sm text-[#6E5D60]">
            Loading...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8C9B8] bg-white/70 p-10 text-center text-sm text-[#6E5D60]">
            {t('dashboard.emptyLetters')}
          </div>
        ) : (
          filtered.map((letter) => {
            const isFav = favorites.includes(letter.id);
            return (
              <div
                key={letter.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5D7C6] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      to={`/letters/${encodeUrlParam(letter.id)}/edit`}
                      className="font-serif text-xl font-semibold text-[#2C1E21] hover:text-[#8B2E46]"
                    >
                      {letter.title}
                    </Link>
                    {letter.design_config?.format === 'scrapbook' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C59B48]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#8C6821]">
                        <Camera className="h-3 w-3" /> Scrapbook
                      </span>
                    )}
                    <StatusBadge status={letter.status} />
                  </div>
                  <p className="mt-1 text-xs text-[#6E5D60]">
                    {t('letters.to')}: <span className="font-semibold">{letter.recipient_name || '-'}</span> ·{' '}
                    {formatDate(letter.updated_at, lang)} · {t('letters.views')}: {letter.view_count}
                    {letter.max_views ? ` / ${letter.max_views}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleFav(letter.id)}
                    className={`rounded-full border border-[#EAE0D2] p-2 ${
                      isFav ? 'text-[#8B2E46]' : 'text-[#8C7A7D]'
                    }`}
                    title={t('letters.favorite')}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActivityLetter(letter)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#EAE0D2] px-2.5 py-1.5 text-xs font-semibold text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46]"
                    title={lang === 'en' ? 'Activity log' : 'Riwayat aktivitas'}
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{lang === 'en' ? 'Activity' : 'Riwayat'}</span>
                  </button>

                  {letter.last_share_token &&
                    (letter.status === 'published' || letter.status === 'scheduled') && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCopyShareLink(letter.id, letter.last_share_token!)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-3 py-1.5 text-xs font-semibold text-[#8B2E46] hover:border-[#8B2E46]"
                        >
                          {copiedId === letter.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              {t('editor.copied')}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              {t('editor.copyLink')}
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrLetter(letter)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-2.5 py-1.5 text-xs font-semibold text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46]"
                          title="QR Code"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}

                  {letter.last_share_token && letter.status === 'published' && (
                    <Link
                      to={`/letter/${letter.last_share_token}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-3 py-1.5 text-xs font-semibold text-[#5B7065] hover:border-[#5B7065]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {t('letters.preview')}
                    </Link>
                  )}

                  <Link
                    to={`/letters/${encodeUrlParam(letter.id)}/edit`}
                    className="rounded-full bg-[#8B2E46] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#6D2135]"
                  >
                    {t('letters.edit')}
                  </Link>

                  <button
                    type="button"
                    disabled={duplicatingId === letter.id}
                    onClick={() => handleDuplicate(letter)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-2.5 py-1.5 text-xs font-semibold text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46] disabled:opacity-50"
                    title={lang === 'en' ? 'Duplicate letter' : 'Duplikat surat'}
                  >
                    <CopyPlus className="h-3.5 w-3.5" />
                  </button>

                  {(letter.status === 'disabled' || letter.status === 'archived') && (
                    <button
                      type="button"
                      onClick={() => handleReactivate(letter)}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      title={lang === 'en' ? 'Reactivate letter' : 'Aktifkan kembali'}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {letter.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => handleDisable(letter.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-3 py-1.5 text-xs font-semibold text-[#6E5D60] hover:border-rose-400 hover:text-rose-700"
                      title={t('letters.disableLink')}
                    >
                      <Ban className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {letter.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => handleArchive(letter.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-3 py-1.5 text-xs font-semibold text-[#6E5D60] hover:border-[#8B2E46]"
                      title={t('letters.archive')}
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(letter.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    title={t('letters.delete')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
      <QrCodeModal
        open={Boolean(qrLetter?.last_share_token)}
        onClose={() => setQrLetter(null)}
        url={
          qrLetter?.last_share_token
            ? `${window.location.origin}/letter/${qrLetter.last_share_token}`
            : ''
        }
        title={qrLetter?.title || 'Surat Dearly'}
        recipientName={qrLetter?.recipient_name}
      />

      <LetterActivityModal
        letter={activityLetter}
        onClose={() => setActivityLetter(null)}
      />
    </div>
  );
}
