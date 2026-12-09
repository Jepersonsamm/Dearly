import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Flower2,
  Heart,
  Leaf,
  Mail,
  MessageCircleHeart,
  Mic,
  Music,
  Pause,
  Play,
  Printer,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AmbientSynthPlayer } from '@/lib/audioSynth';
import { sanitizeLetterHtml } from '@/lib/sanitize';
import { formatDuration } from '@/lib/utils';
import { LetterDesignConfig, LetterMedia, MusicTrack, SealStyle } from '@/types';
import {
  CornerOrnaments,
  LuxuryWatermark,
  PaperGrainOverlay,
  PolaroidPhoto,
  PostageStamp,
} from '@/components/shared/StationeryDecor';
import { LetterStickersLayer } from '@/components/shared/LetterStickers';

interface InteractiveEnvelopeProps {
  title: string;
  recipientName: string;
  content: string;
  designConfig: LetterDesignConfig;
  media?: LetterMedia[];
  musicTrack?: MusicTrack | null;
  initialOpen?: boolean;
  onOpened?: () => void;
  onAudioPlayed?: () => void;
  onSendFeedback?: (payload: {
    type: 'recipient_reaction' | 'recipient_reply';
    emoji?: string;
    message?: string;
    senderName?: string;
  }) => Promise<void>;
}

const REACTION_OPTIONS = [
  { emoji: '❤️', labelId: 'Tersentuh', labelEn: 'Touched' },
  { emoji: '🥺', labelId: 'Terharu', labelEn: 'Moved' },
  { emoji: '🥰', labelId: 'Sayang', labelEn: 'Loved' },
  { emoji: '🎉', labelId: 'Ikut Senang', labelEn: 'So Happy' },
  { emoji: '🙏', labelId: 'Terima Kasih', labelEn: 'Thankful' },
];

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

const FONT_CLASS_MAP: Record<LetterDesignConfig['fontFamily'], string> = {
  'Playfair Display': "font-['Playfair_Display']",
  'Cormorant Garamond': "font-['Cormorant_Garamond']",
  Lora: "font-['Lora']",
  Caveat: "font-['Caveat']",
  'Plus Jakarta Sans': "font-['Plus_Jakarta_Sans']",
};

const FONT_SIZE_MAP: Record<LetterDesignConfig['fontSize'], string> = {
  sm: 'text-sm sm:text-base',
  md: 'text-base sm:text-lg',
  lg: 'text-lg sm:text-xl',
};

function sliceHtmlByChars(html: string, maxChars: number): { html: string; totalChars: number } {
  if (typeof DOMParser === 'undefined') {
    return { html, totalChars: html.length };
  }
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return { html, totalChars: 0 };

  let totalChars = 0;
  let remaining = maxChars;

  const walk = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? '';
        totalChars += text.length;
        if (remaining <= 0) {
          child.textContent = '';
        } else if (text.length > remaining) {
          child.textContent = text.slice(0, remaining);
          remaining = 0;
        } else {
          remaining -= text.length;
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    }
  };

  walk(root);
  return { html: root.innerHTML, totalChars };
}

function WaxSealIcon({
  style,
  text,
  size = 'lg',
}: {
  style?: SealStyle;
  text?: string;
  size?: 'sm' | 'lg';
}) {
  const iconClass =
    size === 'lg'
      ? 'h-8 w-8 text-white transition-transform group-hover:scale-110'
      : 'h-4.5 w-4.5 text-white';

  switch (style) {
    case 'heart':
      return <Heart className={`${iconClass} fill-current`} />;
    case 'floral':
      return <Flower2 className={iconClass} />;
    case 'star':
      return <Sparkles className={iconClass} />;
    case 'monogram': {
      const initials = (text?.trim() || 'D').slice(0, 3).toUpperCase();
      return (
        <span
          className={`font-['Cormorant_Garamond'] font-bold tracking-wider text-white transition-transform group-hover:scale-110 ${
            size === 'lg'
              ? initials.length > 2
                ? 'text-xl'
                : 'text-2xl'
              : initials.length > 2
                ? 'text-xs'
                : 'text-sm'
          }`}
        >
          {initials}
        </span>
      );
    }
    case 'mail':
    default:
      return <Mail className={iconClass} />;
  }
}

function OrnamentHeader({ ornament, color }: { ornament: LetterDesignConfig['ornament']; color: string }) {
  if (ornament === 'none') return null;
  const Icon =
    ornament === 'floral'
      ? Flower2
      : ornament === 'hearts'
        ? Heart
        : ornament === 'stars'
          ? Sparkles
          : Leaf;
  return (
    <div className="mb-4 flex items-center justify-center gap-3 opacity-75" style={{ color }}>
      <span className="h-px w-10 bg-current opacity-30" />
      <Icon className="h-4 w-4" />
      <span className="h-px w-10 bg-current opacity-30" />
    </div>
  );
}

function FloatingParticles({ effect }: { effect: LetterDesignConfig['animationEffect'] }) {
  if (effect === 'none' || effect === 'typewriter') return null;
  const items = Array.from({ length: 14 }, (_, i) => i);
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden print:hidden" aria-hidden="true">
      {items.map((idx) => {
        const left = `${(idx * 7.3) % 100}%`;
        const delay = (idx % 5) * 0.25;
        const duration = 3.2 + (idx % 4) * 0.6;
        return (
          <motion.span
            key={idx}
            initial={{ y: -30, opacity: 0, rotate: 0 }}
            animate={{ y: '105vh', opacity: [0, 0.9, 0], rotate: 240 }}
            transition={{ duration, delay, ease: 'easeOut' }}
            style={{ left }}
            className={`absolute top-0 inline-block rounded-full ${
              effect === 'petals'
                ? 'h-3 w-4 bg-[#E8C5C8]/80'
                : idx % 2 === 0
                  ? 'h-2.5 w-2.5 bg-[#C59B48]/85'
                  : 'h-2.5 w-2.5 bg-[#8B2E46]/75'
            }`}
          />
        );
      })}
    </div>
  );
}

export function InteractiveEnvelope({
  title,
  recipientName,
  content,
  designConfig,
  media = [],
  musicTrack = null,
  initialOpen = false,
  onOpened,
  onAudioPlayed,
  onSendFeedback,
}: InteractiveEnvelopeProps) {
  const { t, i18n } = useTranslation();
  const isEn = i18n.language === 'en';
  const prefersReducedMotion = useReducedMotion();
  const [stage, setStage] = useState<'sealed' | 'opening' | 'open'>(
    initialOpen ? 'open' : 'sealed'
  );
  const [skipAnimation, setSkipAnimation] = useState(Boolean(prefersReducedMotion));
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(designConfig.musicVolume ?? 0.45);
  const [mediaError, setMediaError] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<{ src: string; caption: string } | null>(null);

  const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null);
  const [replyName, setReplyName] = useState(recipientName || '');
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replySent, setReplySent] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const synthRef = useRef<AmbientSynthPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const photos = useMemo(() => media.filter((m) => m.media_type === 'image'), [media]);
  const voiceNotes = useMemo(() => media.filter((m) => m.media_type === 'voice' || m.media_type === 'audio'), [media]);
  const cleanHtml = useMemo(() => sanitizeLetterHtml(content), [content]);

  const useTypewriter =
    designConfig.animationEffect === 'typewriter' && !skipAnimation && !prefersReducedMotion;
  const totalBodyChars = useMemo(() => sliceHtmlByChars(cleanHtml, Number.MAX_SAFE_INTEGER).totalChars, [cleanHtml]);
  const [typedChars, setTypedChars] = useState(0);
  const [typingDone, setTypingDone] = useState(!useTypewriter);

  useEffect(() => {
    if (stage !== 'open') return;
    if (!useTypewriter || totalBodyChars === 0) {
      setTypedChars(totalBodyChars);
      setTypingDone(true);
      return;
    }

    setTypedChars(0);
    setTypingDone(false);

    // Adaptive step so short letters feel gentle and long letters finish within ~10-12s
    const charsPerTick = Math.max(1, Math.ceil(totalBodyChars / 420));
    const timer = window.setInterval(() => {
      setTypedChars((prev) => {
        const next = prev + charsPerTick;
        if (next >= totalBodyChars) {
          window.clearInterval(timer);
          setTypingDone(true);
          return totalBodyChars;
        }
        return next;
      });
    }, 24);

    return () => window.clearInterval(timer);
  }, [stage, useTypewriter, totalBodyChars]);

  const displayedHtml = useMemo(() => {
    if (!useTypewriter || typingDone) return cleanHtml;
    return sliceHtmlByChars(cleanHtml, typedChars).html;
  }, [cleanHtml, useTypewriter, typingDone, typedChars]);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxPhoto]);

  const handleSelectReaction = async (emoji: string) => {
    if (!onSendFeedback || selectedEmoji === emoji) return;
    setSelectedEmoji(emoji);
    setFeedbackError(null);
    try {
      await onSendFeedback({
        type: 'recipient_reaction',
        emoji,
        senderName: replyName.trim() || recipientName || undefined,
      });
    } catch (err) {
      setFeedbackError((err as Error).message);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSendFeedback || !replyMessage.trim()) return;
    setSendingReply(true);
    setFeedbackError(null);
    try {
      await onSendFeedback({
        type: 'recipient_reply',
        emoji: selectedEmoji || undefined,
        message: replyMessage.trim(),
        senderName: replyName.trim() || recipientName || undefined,
      });
      setReplySent(true);
      setReplyMessage('');
    } catch (err) {
      setFeedbackError((err as Error).message);
    } finally {
      setSendingReply(false);
    }
  };

  useEffect(() => {
    return () => {
      synthRef.current?.stop();
      audioRef.current?.pause();
    };
  }, []);

  const startMusicOnInteraction = () => {
    if (!musicTrack) return;
    try {
      if (musicTrack.storage_path.startsWith('builtin/')) {
        if (!synthRef.current) synthRef.current = new AmbientSynthPlayer();
        synthRef.current.start(musicTrack.storage_path, musicVolume);
        setMusicPlaying(true);
        onAudioPlayed?.();
      } else if (musicTrack.signedUrl && audioRef.current) {
        audioRef.current.volume = musicVolume;
        audioRef.current
          .play()
          .then(() => {
            setMusicPlaying(true);
            onAudioPlayed?.();
          })
          .catch(() => setMediaError(true));
      }
    } catch {
      setMediaError(true);
    }
  };

  const toggleMusic = () => {
    if (!musicTrack) return;
    if (musicPlaying) {
      synthRef.current?.stop();
      audioRef.current?.pause();
      setMusicPlaying(false);
    } else {
      startMusicOnInteraction();
    }
  };

  const handleVolumeChange = (vol: number) => {
    setMusicVolume(vol);
    synthRef.current?.setVolume(vol);
    if (audioRef.current) audioRef.current.volume = vol;
  };

  const handleOpenEnvelope = (instant = false) => {
    if (stage !== 'sealed') return;
    startMusicOnInteraction();
    onOpened?.();

    if (instant || skipAnimation || prefersReducedMotion) {
      setStage('open');
      return;
    }

    setStage('opening');
    window.setTimeout(() => {
      setStage('open');
    }, 950);
  };

  const isMidnight = designConfig.paperStyle === 'paper-midnight';
  const isLuxury = Boolean(designConfig.isPlusEdition);
  const envelopeTextColor = isLightHex(designConfig.envelopeColor) ? '#261B1E' : '#FAF6F0';

  return (
    <div className="relative flex min-h-[75vh] flex-col items-center justify-center px-4 py-10">
      {stage === 'open' && isLuxury && !skipAnimation && !prefersReducedMotion && (
        <FloatingParticles effect={designConfig.animationEffect} />
      )}

      {musicTrack && !musicTrack.storage_path.startsWith('builtin/') && musicTrack.signedUrl && (
        <audio
          ref={audioRef}
          src={musicTrack.signedUrl}
          loop
          onError={() => setMediaError(true)}
        />
      )}

      <AnimatePresence mode="wait">
        {stage !== 'open' ? (
          <motion.div
            key="envelope-closed"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md text-center"
          >
            <div
              className={`relative mx-auto overflow-hidden rounded-3xl border p-8 shadow-2xl ${
                isLuxury ? 'border-[#C59B48]/55 ring-1 ring-[#C59B48]/30' : 'border-black/10'
              }`}
              style={{ backgroundColor: designConfig.envelopeColor }}
            >
              {isLuxury && <PaperGrainOverlay />}

              {/* Animated Envelope Flap (Patterned Inner Liner for Plus, Clean for Free) */}
              <motion.div
                initial={false}
                animate={
                  stage === 'opening'
                    ? { rotateX: 165, y: -24, opacity: 0.7 }
                    : { rotateX: 0, y: 0, opacity: 1 }
                }
                transition={{ duration: 0.7 }}
                className="pointer-events-none relative mx-auto mb-6 h-16 w-full rounded-b-full border-b border-black/10 bg-black/10"
                style={
                  isLuxury
                    ? {
                        backgroundImage:
                          'radial-gradient(rgba(197,155,72,0.38) 1.2px, transparent 1.2px)',
                        backgroundSize: '12px 12px',
                      }
                    : undefined
                }
              />

              {/* Horizontal Satin Ribbon Band (Plus only) */}
              {isLuxury && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 top-[116px] h-5 bg-gradient-to-r from-[#C59B48]/25 via-white/30 to-[#C59B48]/25 shadow-2xs backdrop-blur-[1px]"
                />
              )}

              {/* Wax Seal Trigger */}
              <button
                type="button"
                onClick={() => handleOpenEnvelope(false)}
                className={`group relative z-10 mx-auto flex h-20 w-20 items-center justify-center rounded-full shadow-xl transition-transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-white/40 ${
                  isLuxury
                    ? 'border-4 border-[#F2D08A]/70 ring-2 ring-[#C59B48]/60'
                    : 'border-4 border-white/25'
                }`}
                style={{ backgroundColor: designConfig.sealColor }}
                aria-label={t('recipient.tapEnvelope')}
              >
                <WaxSealIcon
                  style={designConfig.sealStyle}
                  text={designConfig.sealText}
                  size="lg"
                />
              </button>

              <div className="mt-6" style={{ color: envelopeTextColor }}>
                {recipientName && (
                  <p className="font-['Caveat'] text-2xl opacity-90">
                    {t('recipient.dear')} {recipientName},
                  </p>
                )}
                <h2 className="mt-1 font-serif text-xl font-semibold">{title}</h2>
                <p className="mt-4 text-xs uppercase tracking-widest opacity-80">
                  {t('recipient.tapEnvelope')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSkipAnimation(true);
                handleOpenEnvelope(true);
              }}
              className="mt-4 text-xs font-medium text-[#6E5D60] underline underline-offset-4 hover:text-[#8B2E46]"
            >
              {t('recipient.openWithoutAnim')}
            </button>
          </motion.div>
        ) : (
          <motion.article
            key="letter-open"
            initial={skipAnimation || prefersReducedMotion ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="w-full max-w-2xl"
          >
            {/* Music Bar (only interactive / non-blocking) */}
            {musicTrack && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D7C6] bg-white/90 px-4 py-2.5 text-xs shadow-xs print:hidden">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={toggleMusic}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8B2E46] text-white hover:bg-[#6D2135]"
                    aria-label={musicPlaying ? t('recipient.pauseMusic') : t('recipient.playMusic')}
                  >
                    {musicPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>
                  <div>
                    <p className="font-semibold text-[#2C1E21]">{musicTrack.title}</p>
                    <p className="text-[11px] text-[#6E5D60]">{musicTrack.artist}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleVolumeChange(musicVolume === 0 ? 0.45 : 0)}
                    className="text-[#6E5D60] hover:text-[#8B2E46]"
                  >
                    {musicVolume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={musicVolume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="w-20 accent-[#8B2E46]"
                    aria-label="Music volume"
                  />
                </div>
              </div>
            )}

            {mediaError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800 print:hidden">
                <Music className="h-4 w-4 shrink-0" />
                {t('recipient.mediaError')}
              </div>
            )}

            {/* Letter Paper */}
            <div
              className={`dearly-letter-sheet relative overflow-hidden rounded-3xl border p-4 shadow-xl sm:p-6 ${designConfig.paperStyle} ${
                isMidnight
                  ? 'border-white/10'
                  : isLuxury
                    ? 'border-[#C59B48]/50'
                    : 'border-[#E5D7C6]'
              }`}
              style={{ color: designConfig.textColor }}
            >
              <LetterStickersLayer stickers={designConfig.stickers} />
              {isLuxury && (
                <>
                  <PaperGrainOverlay />
                  <LuxuryWatermark
                    ornament={designConfig.ornament}
                    color={designConfig.sealColor}
                  />
                </>
              )}
              <div
                className={`relative rounded-2xl px-6 py-8 sm:px-10 sm:py-10 ${
                  isLuxury
                    ? 'border-2 border-[#C59B48]/45'
                    : 'border border-current/15'
                }`}
              >
                {isLuxury && designConfig.showCorners !== false && (
                  <CornerOrnaments ornament={designConfig.ornament} color="#C59B48" />
                )}

                <div className="mb-4 flex items-start justify-between gap-4">
                  <div className="flex-1">
                    {isLuxury && (
                      <OrnamentHeader ornament={designConfig.ornament} color="#C59B48" />
                    )}
                  </div>
                  {isLuxury && designConfig.showStamp !== false && (
                    <PostageStamp ornament={designConfig.ornament} sealColor="#C59B48" />
                  )}
                </div>

                {designConfig.dateLine && (
                  <p className="mb-3 text-xs tracking-wide opacity-70">{designConfig.dateLine}</p>
                )}

                {designConfig.salutation ? (
                  <p
                    className={`text-xl italic sm:text-2xl ${FONT_CLASS_MAP[designConfig.fontFamily]}`}
                  >
                    {designConfig.salutation}
                  </p>
                ) : (
                  recipientName && (
                    <p className="font-['Caveat'] text-2xl opacity-85 sm:text-3xl">
                      {t('recipient.dear')} {recipientName},
                    </p>
                  )
                )}

                <h1
                  className={`mt-1 text-2xl font-bold sm:text-3xl ${
                    FONT_CLASS_MAP[designConfig.fontFamily]
                  }`}
                >
                  {title}
                </h1>

                {/* Sanitized Letter Body */}
                <div
                  className={`dearly-prose mt-6 ${FONT_CLASS_MAP[designConfig.fontFamily]} ${
                    FONT_SIZE_MAP[designConfig.fontSize]
                  }`}
                  dangerouslySetInnerHTML={{ __html: displayedHtml }}
                />

                {useTypewriter && !typingDone && (
                  <div className="mt-3 flex items-center justify-between print:hidden">
                    <span className="inline-block h-4 w-0.5 animate-pulse bg-current opacity-70" />
                    <button
                      type="button"
                      onClick={() => {
                        setTypedChars(totalBodyChars);
                        setTypingDone(true);
                      }}
                      className="rounded-full border border-current/25 px-3 py-1 text-[11px] font-semibold opacity-75 transition hover:opacity-100"
                    >
                      {t('recipient.skipTyping', { defaultValue: 'Tampilkan semua' })}
                    </button>
                  </div>
                )}

                {/* Photos: Polaroid Washi-Tape for Plus, Clean Cards for Free (click to zoom) */}
                {photos.length > 0 && (
                  <div className="mt-8 grid gap-6 sm:grid-cols-2">
                    {photos.map((photo, idx) => {
                      const customCaption = designConfig.photoCaptions?.[photo.id]?.trim() || '';
                      return photo.signedUrl ? (
                        isLuxury ? (
                          <PolaroidPhoto
                            key={photo.id}
                            src={photo.signedUrl}
                            alt={photo.original_filename || 'Kenangan'}
                            caption={customCaption}
                            index={idx}
                            onError={() => setMediaError(true)}
                            onClick={() =>
                              setLightboxPhoto({
                                src: photo.signedUrl!,
                                caption: customCaption,
                              })
                            }
                          />
                        ) : (
                          <figure
                            key={photo.id}
                            onClick={() =>
                              setLightboxPhoto({
                                src: photo.signedUrl!,
                                caption: customCaption,
                              })
                            }
                            className="cursor-zoom-in overflow-hidden rounded-xl border border-black/10 bg-white/75 p-2 shadow-xs transition hover:shadow-md"
                          >
                            <img
                              src={photo.signedUrl}
                              alt={customCaption || photo.original_filename || 'Letter photo'}
                              className="h-48 w-full rounded-lg object-cover"
                              onError={() => setMediaError(true)}
                            />
                            {customCaption && (
                              <figcaption className="mt-2 text-center font-['Caveat'] text-base text-[#5A4A4E]">
                                {customCaption}
                              </figcaption>
                            )}
                          </figure>
                        )
                      ) : null;
                    })}
                  </div>
                )}

                {/* Voice Notes */}
                {voiceNotes.length > 0 && (
                  <div className="mt-8 space-y-3 rounded-2xl border border-black/10 bg-black/5 p-4 print:hidden">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-80">
                      <Mic className="h-3.5 w-3.5" />
                      {t('recipient.voiceTitle')}
                    </p>
                    {voiceNotes.map((v) =>
                      v.signedUrl ? (
                        <div key={v.id} className="space-y-1">
                          <audio
                            controls
                            src={v.signedUrl}
                            className="w-full"
                            onPlay={() => onAudioPlayed?.()}
                            onError={() => setMediaError(true)}
                          />
                          {v.duration_seconds ? (
                            <p className="text-[11px] opacity-70">
                              {v.original_filename} · {formatDuration(v.duration_seconds)}
                            </p>
                          ) : null}
                        </div>
                      ) : null
                    )}
                  </div>
                )}

                {/* Signature & P.S. */}
                {(designConfig.closingLine ||
                  designConfig.signature ||
                  designConfig.signatureDataUrl ||
                  designConfig.postscript) && (
                  <div className="mt-10 flex flex-col-reverse items-start justify-between gap-4 border-t border-current/15 pt-5 sm:flex-row sm:items-end">
                    {designConfig.postscript ? (
                      <p className="font-['Caveat'] text-lg opacity-80 sm:max-w-xs">
                        {designConfig.postscript}
                      </p>
                    ) : (
                      <span />
                    )}
                    <div className="w-full text-right sm:w-auto">
                      {designConfig.closingLine && (
                        <p className="text-xs opacity-75">{designConfig.closingLine}</p>
                      )}
                      {designConfig.signatureMode === 'drawn' && designConfig.signatureDataUrl ? (
                        <div className="mt-1.5 flex flex-col items-end">
                          <img
                            src={designConfig.signatureDataUrl}
                            alt={designConfig.signature || 'Tanda tangan pengirim'}
                            className="h-16 w-auto max-w-[220px] object-contain"
                          />
                          {designConfig.signature && (
                            <p className="mt-0.5 font-['Caveat'] text-lg opacity-85">
                              {designConfig.signature}
                            </p>
                          )}
                        </div>
                      ) : (
                        designConfig.signature && (
                          <p className="mt-1 font-['Caveat'] text-2xl sm:text-3xl">
                            {designConfig.signature}
                          </p>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-center print:hidden">
              <button
                type="button"
                onClick={() => {
                  if (!typingDone) {
                    setTypedChars(totalBodyChars);
                    setTypingDone(true);
                    window.setTimeout(() => window.print(), 60);
                  } else {
                    window.print();
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#DFD3C3] bg-white/90 px-5 py-2 text-xs font-semibold text-[#5C4B4E] shadow-xs transition hover:border-[#8B2E46] hover:text-[#8B2E46]"
              >
                <Printer className="h-3.5 w-3.5" />
                {t('recipient.printOrSavePdf', {
                  defaultValue: 'Simpan PDF / Cetak Surat',
                })}
              </button>
            </div>

            {/* Recipient Emoji Reactions & Short Reply (No Login Required) */}
            {onSendFeedback && (
              <section className="mt-6 rounded-3xl border border-[#E5D7C6] bg-[#FFFDF8] p-6 shadow-sm print:hidden">
                <div className="flex items-center justify-center gap-2 text-center">
                  <MessageCircleHeart className="h-4 w-4 text-[#8B2E46]" />
                  <h3 className="font-serif text-base font-bold text-[#2C1E21]">
                    {isEn ? 'Send a Reaction or Quick Reply' : 'Kirim Reaksi & Balasan Singkat'}
                  </h3>
                </div>
                <p className="mt-1 text-center text-xs text-[#6E5D60]">
                  {isEn
                    ? 'Let the sender know how this letter made you feel (no account needed)'
                    : 'Beri tahu pengirim perasaanmu setelah membaca surat ini (tanpa perlu login)'}
                </p>

                {/* Emoji Reaction Pills */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {REACTION_OPTIONS.map((item) => {
                    const active = selectedEmoji === item.emoji;
                    return (
                      <button
                        key={item.emoji}
                        type="button"
                        onClick={() => handleSelectReaction(item.emoji)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'scale-105 border-[#8B2E46] bg-[#8B2E46]/10 text-[#8B2E46] shadow-xs'
                            : 'border-[#DFD3C3] bg-white text-[#5C4B4E] hover:border-[#8B2E46]/50'
                        }`}
                      >
                        <span className="text-base leading-none">{item.emoji}</span>
                        <span>{isEn ? item.labelEn : item.labelId}</span>
                      </button>
                    );
                  })}
                </div>

                {feedbackError && (
                  <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-center text-xs text-rose-700">
                    {feedbackError}
                  </p>
                )}

                {replySent ? (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                      <Check className="h-4 w-4" />
                      {isEn
                        ? 'Your reply has been delivered to the sender!'
                        : 'Balasanmu sudah terkirim ke pembuat surat!'}
                    </p>
                    <div className="mt-2">
                      <Link
                        to="/"
                        className="text-xs font-semibold text-[#8B2E46] underline underline-offset-4 hover:text-[#6D2135]"
                      >
                        {isEn
                          ? 'Send your own digital envelope letter on Dearly →'
                          : 'Kirim surat balasanmu sendiri dengan amplop digital di Dearly →'}
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitReply} className="mt-4 space-y-2.5">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        maxLength={40}
                        value={replyName}
                        onChange={(e) => setReplyName(e.target.value)}
                        placeholder={isEn ? 'Your name (optional)' : 'Namamu (opsional)'}
                        className=" rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs text-[#2C1E21] focus:border-[#8B2E46] focus:outline-none sm:w-44"
                      />
                      <input
                        type="text"
                        maxLength={280}
                        value={replyMessage}
                        onChange={(e) => setReplyMessage(e.target.value)}
                        placeholder={
                          isEn
                            ? 'Write a short heartfelt reply (max 280 chars)...'
                            : 'Tulis balasan singkat penuh kesan (maks. 280 karakter)...'
                        }
                        className="flex-1 rounded-xl border border-[#DFD3C3] bg-white px-3 py-2 text-xs text-[#2C1E21] focus:border-[#8B2E46] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingReply || !replyMessage.trim()}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#8B2E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D2135] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sendingReply
                          ? isEn
                            ? 'Sending...'
                            : 'Mengirim...'
                          : isEn
                            ? 'Send Reply'
                            : 'Kirim Balasan'}
                      </button>
                    </div>
                    <p className="text-center text-[11px] text-[#8C7A7D]">
                      <Link to="/" className="font-semibold text-[#8B2E46] hover:underline">
                        {isEn
                          ? 'Or write your own envelope letter on Dearly →'
                          : 'Atau buat surat balasanmu sendiri di Dearly →'}
                      </Link>
                    </p>
                  </form>
                )}
              </section>
            )}
          </motion.article>
        )}
      </AnimatePresence>

      {/* Full-Screen Photo Lightbox */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxPhoto(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs print:hidden"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-3 shadow-2xl sm:p-4"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo"
                className="absolute right-5 top-5 z-10 rounded-full bg-black/60 p-1.5 text-white transition hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={lightboxPhoto.src}
                alt={lightboxPhoto.caption || 'Kenangan'}
                className="max-h-[75vh] w-full rounded-xl object-contain"
              />
              {lightboxPhoto.caption && (
                <p className="mt-3 text-center font-['Caveat'] text-xl text-[#2C1E21]">
                  {lightboxPhoto.caption}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
