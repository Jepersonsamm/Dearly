import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, MailX } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicLetterResponse } from '@/types';
import { InteractiveEnvelope } from '../envelope/InteractiveEnvelope';

export function PublicLetterPage() {
  const { token } = useParams<{ token: string }>();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [payload, setPayload] = useState<PublicLetterResponse | null>(null);
  const [password, setPassword] = useState('');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setErrorCode(null);

    api
      .getPublicLetter(token)
      .then((res) => {
        if (!active) return;
        setPayload(res);
      })
      .catch((err) => {
        if (!active) return;
        setErrorCode((err as Error).message || 'unavailable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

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
        setUnlockError(t('recipient.wrongPassword'));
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

  if (payload.requiresPassword) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-[#E5D7C6] bg-white p-8 text-center shadow-lg">
          <div
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-sm"
            style={{ backgroundColor: payload.letterMeta?.envelopeColor || '#8B2E46' }}
          >
            <Lock className="h-6 w-6" />
          </div>
          {payload.letterMeta?.recipient_name && (
            <p className="font-['Caveat'] text-2xl text-[#8B2E46]">
              {t('recipient.dear')} {payload.letterMeta.recipient_name},
            </p>
          )}
          <h1 className="mt-1 font-serif text-xl font-bold text-[#2C1E21]">
            {t('recipient.lockedTitle')}
          </h1>
          <p className="mt-1.5 text-xs text-[#6E5D60]">{t('recipient.lockedSubtitle')}</p>

          {unlockError && (
            <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {unlockError}
            </div>
          )}

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('recipient.passwordPlaceholder')}
              className="w-full rounded-xl border border-[#DFD3C3] px-3.5 py-2.5 text-center text-sm focus:border-[#8B2E46] focus:outline-none"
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
    />
  );
}
