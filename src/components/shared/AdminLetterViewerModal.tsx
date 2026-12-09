import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Ban,
  CheckCircle2,
  ExternalLink,
  Eye,
  HelpCircle,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Letter, MusicTrack, Profile } from '@/types';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { InteractiveEnvelope } from '@/features/envelope/InteractiveEnvelope';
import { formatDate } from '@/lib/utils';

interface AdminLetterViewerModalProps {
  letter: Letter | null;
  creator?: Profile | null;
  musicTracks?: MusicTrack[];
  onClose: () => void;
  onToggleDisable?: (letter: Letter) => Promise<void>;
  onOpenActivity?: (letter: Letter) => void;
}

export function AdminLetterViewerModal({
  letter,
  creator,
  musicTracks = [],
  onClose,
  onToggleDisable,
  onOpenActivity,
}: AdminLetterViewerModalProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'id';
  const [viewMode, setViewMode] = useState<'paper' | 'envelope'>('paper');
  const [toggling, setToggling] = useState(false);

  const { data: media = [], isLoading: loadingMedia } = useQuery({
    queryKey: ['adminLetterMedia', letter?.id],
    queryFn: () => api.listLetterMedia(letter!.id),
    enabled: Boolean(letter?.id),
  });

  const rawTrack = letter?.music_track_id
    ? musicTracks.find((t) => t.id === letter.music_track_id) ?? null
    : null;

  const { data: trackPreviewUrl } = useQuery({
    queryKey: ['adminMusicPreview', rawTrack?.storage_path],
    queryFn: () => api.getMusicPreviewUrl(rawTrack!.storage_path),
    enabled: Boolean(rawTrack && !rawTrack.storage_path.startsWith('builtin/')),
  });

  useEffect(() => {
    setViewMode('paper');
  }, [letter?.id]);

  useEffect(() => {
    if (!letter) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [letter, onClose]);

  if (!letter) return null;

  const resolvedTrack: MusicTrack | null = rawTrack
    ? {
        ...rawTrack,
        signedUrl: rawTrack.storage_path.startsWith('builtin/')
          ? null
          : trackPreviewUrl ?? null,
      }
    : null;

  const isRiddle =
    letter.design_config?.lockMode === 'riddle' &&
    Boolean(letter.design_config?.riddleQuestion);

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#FAF7F2]/98 backdrop-blur-sm">
      {/* Top Admin Inspector Bar */}
      <div className="sticky top-0 z-30 border-b border-[#E5D7C6] bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#8B2E46]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8B2E46]">
                Pratinjau Admin
              </span>
              <h2 className="truncate font-serif text-base font-bold text-[#2C1E21] sm:text-lg">
                {letter.title}
              </h2>
              <StatusBadge status={letter.status} />
              {(letter.has_password || Boolean(letter.password_hash)) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                  {isRiddle ? (
                    <>
                      <HelpCircle className="h-3 w-3" />
                      Kuis: “{letter.design_config.riddleQuestion}”
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" />
                      Dilindungi Password
                    </>
                  )}
                </span>
              )}
            </div>

            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5D60]">
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3 text-[#8B2E46]" />
                Oleh:{' '}
                <strong className="font-semibold text-[#2C1E21]">
                  {creator?.display_name || letter.user_id.slice(0, 8)}
                </strong>
                {creator?.email ? ` (${creator.email})` : ''}
              </span>
              <span>
                · Untuk:{' '}
                <strong className="font-semibold text-[#2C1E21]">
                  {letter.recipient_name || '-'}
                </strong>
              </span>
              <span>· Dibuka: {letter.view_count}x</span>
              <span>· Dibuat: {formatDate(letter.created_at, lang)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch between Direct Paper Read & Sealed Envelope Animation */}
            <div className="inline-flex rounded-full border border-[#DFD3C3] bg-[#FAF6F0] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('paper')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
                  viewMode === 'paper'
                    ? 'bg-[#8B2E46] text-white'
                    : 'text-[#5C4B4E] hover:text-[#8B2E46]'
                }`}
              >
                <Eye className="h-3 w-3" /> Isi Surat
              </button>
              <button
                type="button"
                onClick={() => setViewMode('envelope')}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition ${
                  viewMode === 'envelope'
                    ? 'bg-[#8B2E46] text-white'
                    : 'text-[#5C4B4E] hover:text-[#8B2E46]'
                }`}
              >
                <Mail className="h-3 w-3" /> Amplop
              </button>
            </div>

            {onOpenActivity && (
              <button
                type="button"
                onClick={() => onOpenActivity(letter)}
                className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-3 py-1.5 text-xs font-semibold text-[#5C4B4E] hover:border-[#8B2E46] hover:text-[#8B2E46]"
              >
                <Activity className="h-3.5 w-3.5" />
                Riwayat
              </button>
            )}

            {letter.last_share_token && letter.status === 'published' && (
              <a
                href={`/letter/${letter.last_share_token}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-3 py-1.5 text-xs font-semibold text-[#526254] hover:border-[#526254]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Link Publik
              </a>
            )}

            {onToggleDisable && (
              <button
                type="button"
                disabled={toggling}
                onClick={async () => {
                  setToggling(true);
                  try {
                    await onToggleDisable(letter);
                  } finally {
                    setToggling(false);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-3 py-1.5 text-xs font-semibold text-[#2C1E21] hover:border-[#8B2E46] disabled:opacity-50"
              >
                {letter.is_active ? (
                  <>
                    <Ban className="h-3.5 w-3.5 text-rose-600" /> Nonaktifkan
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Aktifkan
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="rounded-full border border-[#DFD3C3] bg-white p-2 text-[#2C1E21] hover:border-[#8B2E46]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Rendered Letter */}
      <div className="mx-auto w-full max-w-4xl flex-1 py-4">
        {loadingMedia ? (
          <div className="flex min-h-[50vh] items-center justify-center text-xs text-[#6E5D60]">
            Memuat isi &amp; media surat...
          </div>
        ) : (
          <InteractiveEnvelope
            key={`${letter.id}-${viewMode}`}
            title={letter.title}
            recipientName={letter.recipient_name}
            content={letter.content}
            designConfig={letter.design_config}
            media={media}
            musicTrack={resolvedTrack}
            initialOpen={viewMode === 'paper'}
          />
        )}
      </div>
    </div>
  );
}
