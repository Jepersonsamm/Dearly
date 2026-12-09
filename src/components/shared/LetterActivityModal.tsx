import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Eye,
  Heart,
  MailOpen,
  MessageCircleHeart,
  Music,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Letter, LetterEventType } from '@/types';
import { formatDate } from '@/lib/utils';

interface LetterActivityModalProps {
  letter: Letter | null;
  onClose: () => void;
}

function getEventMeta(
  eventType: LetterEventType,
  metadata: Record<string, unknown>,
  isEn: boolean
) {
  switch (eventType) {
    case 'letter_published':
      return {
        label: isEn ? 'Letter published' : 'Surat dipublikasikan',
        icon: Send,
        colorClass: 'bg-emerald-50 text-emerald-700',
      };
    case 'letter_opened':
      return {
        label: isEn ? 'Letter link opened' : 'Tautan surat dibuka',
        icon: Eye,
        colorClass: 'bg-[#8B2E46]/10 text-[#8B2E46]',
      };
    case 'envelope_opened':
      return {
        label: isEn ? 'Envelope seal opened' : 'Segel amplop dibuka',
        icon: MailOpen,
        colorClass: 'bg-amber-50 text-amber-700',
      };
    case 'audio_played':
      return {
        label: isEn ? 'Music or voice note played' : 'Musik / pesan suara diputar',
        icon: Music,
        colorClass: 'bg-indigo-50 text-indigo-700',
      };
    case 'recipient_reaction': {
      const emoji = typeof metadata?.emoji === 'string' ? metadata.emoji : '❤️';
      const sender = typeof metadata?.sender_name === 'string' ? metadata.sender_name : '';
      return {
        label: isEn
          ? `${sender || 'Recipient'} reacted ${emoji}`
          : `${sender || 'Penerima'} mengirim reaksi ${emoji}`,
        icon: Heart,
        colorClass: 'bg-rose-50 text-[#8B2E46]',
      };
    }
    case 'recipient_reply': {
      const sender = typeof metadata?.sender_name === 'string' ? metadata.sender_name : '';
      return {
        label: isEn
          ? `Reply from ${sender || 'Recipient'}`
          : `Balasan dari ${sender || 'Penerima'}`,
        icon: MessageCircleHeart,
        colorClass: 'bg-[#8B2E46]/15 text-[#8B2E46]',
      };
    }
    case 'password_failed':
      return {
        label: isEn ? 'Incorrect password / answer attempt' : 'Percobaan kunci/jawaban salah',
        icon: ShieldAlert,
        colorClass: 'bg-rose-50 text-rose-700',
      };
    case 'letter_viewed':
    default:
      return {
        label: isEn ? 'Letter viewed' : 'Surat dibaca',
        icon: Sparkles,
        colorClass: 'bg-stone-100 text-[#5C4B4E]',
      };
  }
}

export function LetterActivityModal({ letter, onClose }: LetterActivityModalProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'id';
  const isEn = lang === 'en';

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['letterEvents', letter?.id],
    queryFn: () => api.listLetterEvents(letter!.id),
    enabled: Boolean(letter?.id),
    staleTime: 10_000,
  });

  useEffect(() => {
    if (!letter) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [letter, onClose]);

  if (!letter) return null;

  const openedCount = events.filter(
    (e) => e.event_type === 'letter_opened' || e.event_type === 'envelope_opened'
  ).length;
  const feedbackEvents = events.filter(
    (e) => e.event_type === 'recipient_reply' || e.event_type === 'recipient_reaction'
  );
  const replies = events.filter((e) => e.event_type === 'recipient_reply');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[84vh] w-full max-w-lg flex-col rounded-3xl border border-[#E5D7C6] bg-[#FFFDF8] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#6E5D60] hover:bg-black/5 hover:text-[#2C1E21]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8B2E46]/10 text-[#8B2E46]">
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-serif text-lg font-bold text-[#2C1E21]">
              {isEn ? 'Letter Activity & Replies' : 'Riwayat & Balasan Surat'}
            </h3>
            <p className="truncate text-xs text-[#6E5D60]">
              {letter.title} · {isEn ? 'To' : 'Untuk'} {letter.recipient_name || '-'}
            </p>
          </div>
        </div>

        {/* Summary stats */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-[#EAE0D2] bg-white p-3 text-center">
            <p className="text-[11px] font-medium text-[#6E5D60]">
              {isEn ? 'Total Views' : 'Total Dibuka'}
            </p>
            <p className="mt-0.5 font-serif text-xl font-bold text-[#2C1E21]">
              {letter.view_count}
              {letter.max_views ? `/${letter.max_views}` : ''}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EAE0D2] bg-white p-3 text-center">
            <p className="text-[11px] font-medium text-[#6E5D60]">
              {isEn ? 'Open Events' : 'Sesi Buka'}
            </p>
            <p className="mt-0.5 font-serif text-xl font-bold text-[#2C1E21]">{openedCount}</p>
          </div>
          <div className="rounded-2xl border border-[#EAE0D2] bg-white p-3 text-center">
            <p className="text-[11px] font-medium text-[#6E5D60]">
              {isEn ? 'Reactions/Replies' : 'Reaksi & Balasan'}
            </p>
            <p className="mt-0.5 font-serif text-xl font-bold text-[#8B2E46]">
              {feedbackEvents.length}
            </p>
          </div>
        </div>

        {/* Highlighted Recipient Replies */}
        {replies.length > 0 && (
          <div className="mt-4 space-y-2 rounded-2xl border border-[#8B2E46]/20 bg-[#8B2E46]/5 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8B2E46]">
              <MessageCircleHeart className="h-3.5 w-3.5" />
              {isEn ? 'Messages from Recipient' : 'Pesan Balasan Penerima'}
            </p>
            <div className="max-h-36 space-y-2 overflow-y-auto pr-1">
              {replies.map((rep) => {
                const msg = typeof rep.metadata?.message === 'string' ? rep.metadata.message : '';
                const emoji = typeof rep.metadata?.emoji === 'string' ? rep.metadata.emoji : '';
                const sender =
                  typeof rep.metadata?.sender_name === 'string'
                    ? rep.metadata.sender_name
                    : letter.recipient_name || (isEn ? 'Recipient' : 'Penerima');
                return (
                  <div
                    key={rep.id}
                    className="rounded-xl border border-[#EAE0D2] bg-white px-3 py-2 text-xs shadow-2xs"
                  >
                    <p className="font-medium text-[#2C1E21]">
                      {emoji && <span className="mr-1.5">{emoji}</span>}“{msg}”
                    </p>
                    <p className="mt-1 text-[10px] text-[#8C7A7D]">
                      — {sender} · {formatDate(rep.created_at, lang)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          {isLoading ? (
            <div className="py-10 text-center text-xs text-[#6E5D60]">
              {isEn ? 'Loading activity...' : 'Memuat riwayat aktivitas...'}
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8C9B8] bg-white/70 px-4 py-8 text-center text-xs text-[#6E5D60]">
              {isEn
                ? 'No activity recorded yet. Events appear once the letter is published and opened.'
                : 'Belum ada aktivitas tercatat. Riwayat akan muncul saat surat dipublikasikan dan dibuka penerima.'}
            </div>
          ) : (
            <ol className="space-y-2.5">
              {events.map((ev) => {
                const meta = getEventMeta(ev.event_type, ev.metadata, isEn);
                const Icon = meta.icon;
                const replyMsg =
                  ev.event_type === 'recipient_reply' && typeof ev.metadata?.message === 'string'
                    ? ev.metadata.message
                    : null;
                return (
                  <li
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[#EFE8DC] bg-white px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.colorClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#2C1E21]">
                          {meta.label}
                        </p>
                        {replyMsg && (
                          <p className="mt-0.5 text-xs italic text-[#5C4B4E]">“{replyMsg}”</p>
                        )}
                        <p className="mt-0.5 text-[11px] text-[#8C7A7D]">
                          {formatDate(ev.created_at, lang)}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
