import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarClock, HelpCircle, Hourglass, Lightbulb, Lock, MailX, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { PublicLetterResponse } from '@/types';
import { InteractiveEnvelope } from '../envelope/InteractiveEnvelope';

function getRemainingParts(targetIso: string, nowMs: number) {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { diff, days, hours, minutes, seconds };
}

export function PublicLetterPage() {
  const { token } = useParams<{ token: string }>();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'id';

  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [payload, setPayload] = useState<PublicLetterResponse | null>(null);
  const [password, setPassword] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadLetter = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setErrorCode(null);
    try {
      const res = await api.getPublicLetter(token);
      setPayload(res);
    } catch (err) {
      setErrorCode((err as Error).message || 'unavailable');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    loadLetter();
  }, [loadLetter]);

  // Live 1-second ticker for Time Capsule / scheduled letters
  useEffect(() => {
    if (!payload?.isScheduled || !payload.scheduledAt) return;
    const targetMs = new Date(payload.scheduledAt).getTime();
    setNowMs(Date.now());

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs) {
        window.clearInterval(timer);
        loadLetter();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [payload?.isScheduled, payload?.scheduledAt, loadLetter]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !password.trim()) return;
    setUnlocking(true);
    setUnlockError(null);
    try {
      const unlocked = await api.unlockPublicLetter(token, password);
      setPayload(unlocked);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg === 'invalid_password') {
        const isRiddle =
          payload?.letterMeta?.lockMode === 'riddle' &&
          Boolean(payload.letterMeta.riddleQuestion);
        setUnlockError(
          isRiddle
            ? lang === 'en'
              ? 'Hmm, not quite right yet. Try recalling again!'
              : 'Jawaban belum tepat. Coba ingat-ingat lagi ya!'
            : t('recipient.wrongPassword')
        );
      } else if (msg === 'too_many_attempts') {
        setUnlockError(t('recipient.tooManyAttempts'));
      } else {
        setErrorCode(msg);
      }
    } finally {
      setUnlocking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center px-4 text-sm text-[#6E5D60]">
        {t('recipient.loading')}
      </div>
    );
  }

  if (errorCode || !payload) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#8B2E46]">
          <MailX className="h-7 w-7" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-[#2C1E21]">
          {t('recipient.unavailableTitle')}
        </h1>
        <p className="mt-2 text-sm text-[#5C4B4E]">{t('recipient.unavailableDesc')}</p>
        <Link
          to="/"
          className="mt-6 rounded-full bg-[#8B2E46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135]"
        >
          {t('recipient.backHome')}
        </Link>
      </div>
    );
  }

  if (payload.isScheduled && payload.scheduledAt) {
    const { diff, days, hours, minutes, seconds } = getRemainingParts(payload.scheduledAt, nowMs);
    const envelopeColor = payload.letterMeta?.envelopeColor || '#8B2E46';
    const sealColor = payload.letterMeta?.sealColor || '#C59B48';
    const timeUnits = [
      { value: days, label: t('recipient.countdownDays') },
      { value: hours, label: t('recipient.countdownHours') },
      { value: minutes, label: t('recipient.countdownMinutes') },
      { value: seconds, label: t('recipient.countdownSeconds') },
    ];

    return (
      <div className="mx-auto flex min-h-[78vh] max-w-lg items-center px-4 py-12">
        <div className="relative w-full overflow-hidden rounded-3xl border border-[#E5D7C6] bg-[#FFFDF8] p-8 text-center shadow-xl">
          <div
            className="pointer-events-none absolute -top-20 left-1/2 h-44 w-72 -translate-x-1/2 rounded-full opacity-15 blur-3xl"
            style={{ backgroundColor: envelopeColor }}
          />

          <div
            className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md ring-4 ring-[#FAF6F0]"
            style={{ backgroundColor: envelopeColor }}
          >
            <Hourglass className="h-7 w-7" style={{ color: '#FFFDF8' }} />
            <span
              className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full shadow-xs"
              style={{ backgroundColor: sealColor }}
            >
              <Sparkles className="h-3 w-3 text-white" />
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D7C6] bg-[#FAF6F0] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#8B2E46]">
            {t('recipient.timeCapsuleBadge')}
          </span>

          {payload.letterMeta?.recipient_name && (
            <p className="mt-4 font-['Caveat'] text-3xl text-[#8B2E46]">
              {t('recipient.dear')} {payload.letterMeta.recipient_name},
            </p>
          )}

          <h1 className="mt-1 font-serif text-2xl font-bold text-[#2C1E21]">
            {payload.letterMeta?.title || t('recipient.scheduledTitle')}
          </h1>

          <p className="mt-2 text-sm text-[#5C4B4E]">{t('recipient.scheduledSubtitle')}</p>

          <div className="mt-6 grid grid-cols-4 gap-2.5 sm:gap-3">
            {timeUnits.map((unit) => (
              <div
                key={unit.label}
                className="rounded-2xl border border-[#E5D7C6] bg-white px-2 py-3.5 shadow-xs"
              >
                <p className="font-serif text-2xl font-bold tabular-nums text-[#2C1E21] sm:text-3xl">
                  {String(unit.value).padStart(2, '0')}
                </p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#8C7A7D]">
                  {unit.label}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] px-4 py-1.5 text-xs text-[#5C4B4E]">
            <CalendarClock className="h-3.5 w-3.5 text-[#8B2E46]" />
            <span>
              {t('recipient.opensAt')}:{' '}
              <strong className="font-semibold text-[#2C1E21]">
                {formatDate(payload.scheduledAt, lang)}
              </strong>
            </span>
          </div>

          {diff === 0 && (
            <div className="mt-5">
              <button
                type="button"
                onClick={loadLetter}
                className="rounded-full bg-[#8B2E46] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#6D2135]"
              >
                {t('recipient.openNow')}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (payload.requiresPassword) {
    const isRiddle =
      payload.letterMeta?.lockMode === 'riddle' &&
      Boolean(payload.letterMeta?.riddleQuestion);

    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-[#E5D7C6] bg-[#FFFDF8] p-8 text-center shadow-lg">
          <div
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-sm"
            style={{ backgroundColor: payload.letterMeta?.envelopeColor || '#8B2E46' }}
          >
            {isRiddle ? <HelpCircle className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
          </div>
          {payload.letterMeta?.recipient_name && (
            <p className="font-['Caveat'] text-2xl text-[#8B2E46]">
              {t('recipient.dear')} {payload.letterMeta.recipient_name},
            </p>
          )}
          <h1 className="mt-1 font-serif text-xl font-bold text-[#2C1E21]">
            {isRiddle
              ? lang === 'en'
                ? 'Memory Question to Unlock'
                : 'Pertanyaan Kenangan Pembuka Amplop'
              : t('recipient.lockedTitle')}
          </h1>
          <p className="mt-1.5 text-xs text-[#6E5D60]">
            {isRiddle
              ? lang === 'en'
                ? 'Answer this little memory question from the sender to break the seal.'
                : 'Jawab pertanyaan spesial dari pengirim ini untuk membuka segel amplop.'
              : t('recipient.lockedSubtitle')}
          </p>

          {isRiddle && payload.letterMeta?.riddleQuestion && (
            <div className="mt-4 rounded-2xl border border-[#E5D7C6] bg-white p-4 text-center shadow-2xs">
              <p className="font-serif text-base font-semibold italic text-[#2C1E21]">
                “{payload.letterMeta.riddleQuestion}”
              </p>
              {payload.letterMeta.riddleHint && (
                <div className="mt-2.5">
                  {showHint ? (
                    <p className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800">
                      <Lightbulb className="h-3 w-3 shrink-0" />
                      {payload.letterMeta.riddleHint}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8B2E46] hover:underline"
                    >
                      <Lightbulb className="h-3 w-3" />
                      {lang === 'en' ? 'Need a hint?' : 'Lihat petunjuk (hint)'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {unlockError && (
            <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {unlockError}
            </div>
          )}

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type={isRiddle ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isRiddle
                  ? lang === 'en'
                    ? 'Write your answer...'
                    : 'Tulis jawabanmu di sini...'
                  : t('recipient.passwordPlaceholder')
              }
              className="w-full rounded-xl border border-[#DFD3C3] bg-white px-3.5 py-2.5 text-center text-sm focus:border-[#8B2E46] focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={unlocking}
              className="w-full rounded-full bg-[#8B2E46] py-2.5 text-sm font-semibold text-white hover:bg-[#6D2135] disabled:opacity-60"
            >
              {t('recipient.unlockBtn')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!payload.letter) return null;

  return (
    <InteractiveEnvelope
      title={payload.letter.title}
      recipientName={payload.letter.recipient_name}
      content={payload.letter.content}
      designConfig={payload.letter.design_config}
      media={payload.media}
      musicTrack={payload.musicTrack}
      onOpened={() => token && api.logPublicEvent(token, 'envelope_opened')}
      onAudioPlayed={() => token && api.logPublicEvent(token, 'audio_played')}
      onSendFeedback={
        token ? (fb) => api.sendRecipientFeedback(token, fb) : undefined
      }
    />
  );
}
