import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Mic,
  Pause,
  Play,
  ZoomIn,
} from 'lucide-react';
import { formatDuration } from '@/lib/utils';
import { LetterDesignConfig, LetterMedia } from '@/types';

const WASHI_TAPES = [
  'bg-[#E8C5C8]/80',
  'bg-[#C59B48]/45',
  'bg-[#C8D5CB]/85',
  'bg-[#DFD3C3]/85',
];

interface ScrapbookFlipbook3DProps {
  photos: LetterMedia[];
  voices?: LetterMedia[];
  designConfig: LetterDesignConfig;
  title?: string;
  recipientName?: string;
  isLuxury?: boolean;
  isEn?: boolean;
  activeVoiceId?: string | null;
  onToggleVoice?: (voice: LetterMedia) => void;
  onOpenLightbox?: (index: number) => void;
  onImageError?: () => void;
  compactPreview?: boolean;
}

export function ScrapbookFlipbook3D({
  photos,
  voices = [],
  designConfig,
  title,
  recipientName,
  isLuxury = false,
  isEn = false,
  activeVoiceId = null,
  onToggleVoice,
  onOpenLightbox,
  onImageError,
  compactPreview = false,
}: ScrapbookFlipbook3DProps) {
  const prefersReducedMotion = useReducedMotion();
  const [pageIndex, setPageIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const validPhotos = photos.filter((p) => Boolean(p.signedUrl));
  const totalPages = validPhotos.length + 1; // 0 = Cover page, 1..N = Moment pages
  const safePageIndex = Math.min(pageIndex, totalPages - 1);

  useEffect(() => {
    if (pageIndex > totalPages - 1) {
      setPageIndex(Math.max(0, totalPages - 1));
    }
  }, [pageIndex, totalPages]);

  const voiceById = new Map(voices.map((v) => [v.id, v]));

  const goToPage = (target: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, target));
    if (clamped === safePageIndex) return;
    setDirection(clamped > safePageIndex ? 1 : -1);
    setPageIndex(clamped);
  };

  const pageVariants = prefersReducedMotion
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1 },
        exit: { opacity: 0 },
      }
    : {
        enter: (dir: number) => ({
          rotateY: dir > 0 ? 58 : -68,
          opacity: 0,
          scale: 0.97,
        }),
        center: {
          rotateY: 0,
          opacity: 1,
          scale: 1,
        },
        exit: (dir: number) => ({
          rotateY: dir > 0 ? -72 : 55,
          opacity: 0,
          scale: 0.97,
        }),
      };

  const currentPhotoIdx = safePageIndex - 1;
  const currentPhoto = currentPhotoIdx >= 0 ? validPhotos[currentPhotoIdx] : null;

  return (
    <div className="mt-8 select-none">
      {/* 3D Book Stage */}
      <div
        className="relative mx-auto max-w-lg"
        style={{ perspective: '1600px' }}
      >
        {/* Stacked physical pages edge behind the open sheet */}
        <div
          aria-hidden="true"
          className="absolute -bottom-2 -right-2 left-3 top-2 rounded-r-2xl rounded-l-md border border-[#DFD3C3] bg-[#F3ECE0] shadow-md"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 left-2 top-1 rounded-r-2xl rounded-l-md border border-[#DFD3C3] bg-[#FAF4EA]"
        />

        <div className="relative overflow-hidden rounded-r-2xl rounded-l-md border border-[#DFD3C3] bg-[#FFFDF9] shadow-xl">
          {/* Book spine shadow crease on the left */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 top-0 z-20 w-7 bg-gradient-to-r from-[#2C1E21]/14 via-[#2C1E21]/5 to-transparent"
          />

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={safePageIndex}
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
              }}
              className={`relative z-10 flex flex-col justify-between p-6 pl-9 sm:p-8 sm:pl-11 ${
                compactPreview ? 'min-h-[370px]' : 'min-h-[450px]'
              }`}
            >
              {safePageIndex === 0 ? (
                /* Cover Page */
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#C59B48]/55 bg-[#FAF6F0]/65 p-6 text-center">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#8B2E46] text-white shadow-md ring-4 ring-[#C59B48]/25">
                    <BookOpen className="h-5 w-5" />
                  </span>

                  <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8C6821]">
                    {designConfig.scrapbookSubtitle ||
                      (isEn ? '3D Polaroid Memory Book' : 'Buku Kenangan Polaroid 3D')}
                  </p>

                  <h3
                    className="mt-2 text-2xl font-bold text-[#2C1E21] sm:text-3xl"
                    style={{ fontFamily: designConfig.fontFamily }}
                  >
                    {title || (isEn ? 'Our Memory Book' : 'Album Kenangan Kita')}
                  </h3>

                  {recipientName && (
                    <p className="mt-2 font-['Caveat'] text-2xl text-[#8B2E46]">
                      {isEn ? 'For' : 'Untuk'} {recipientName}
                    </p>
                  )}

                  <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#E5D7C6] bg-white px-3.5 py-1 text-xs font-medium text-[#5A4A4E]">
                    <span>
                      {validPhotos.length}{' '}
                      {isEn ? 'Polaroid moments inside' : 'momen Polaroid di dalam'}
                    </span>
                  </div>

                  {validPhotos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => goToPage(1)}
                      className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#8B2E46] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6D2135]"
                    >
                      {isEn ? 'Open First Page' : 'Buka Halaman Pertama'}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : currentPhoto ? (
                /* Polaroid Moment Page */
                (() => {
                  const caption = designConfig.photoCaptions?.[currentPhoto.id]?.trim() || '';
                  const momentDate = designConfig.photoDates?.[currentPhoto.id]?.trim() || '';
                  const story = designConfig.photoStories?.[currentPhoto.id]?.trim() || '';
                  const linkedVoiceId = designConfig.photoVoiceIds?.[currentPhoto.id];
                  const momentVoice = linkedVoiceId ? voiceById.get(linkedVoiceId) : undefined;
                  const isPlayingThis = Boolean(momentVoice && activeVoiceId === momentVoice.id);
                  const tapeClass = WASHI_TAPES[currentPhotoIdx % WASHI_TAPES.length];

                  return (
                    <div className="flex flex-1 flex-col justify-between">
                      {/* Page header */}
                      <div className="mb-3 flex items-center justify-between text-[11px] font-semibold text-[#8C7A7D]">
                        <span className="uppercase tracking-wider">
                          {isEn ? 'Moment' : 'Momen'} #{String(currentPhotoIdx + 1).padStart(2, '0')}
                        </span>
                        {momentDate && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0] px-2.5 py-0.5 font-medium text-[#6E5D60]">
                            <Calendar className="h-3 w-3 text-[#8B2E46]" />
                            {momentDate}
                          </span>
                        )}
                      </div>

                      {/* Polaroid Photo Card */}
                      <div
                        onClick={() => onOpenLightbox?.(currentPhotoIdx)}
                        className={`group relative mx-auto w-full max-w-sm rounded-sm border border-[#E5D7C6] bg-white p-3 pb-4 shadow-md transition hover:shadow-lg ${
                          onOpenLightbox ? 'cursor-zoom-in' : ''
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-2 rounded-xs shadow-2xs ${
                            isLuxury ? tapeClass : 'bg-[#DFD3C3]/80'
                          }`}
                        />

                        <div className="relative overflow-hidden rounded-xs bg-[#F3ECE2]">
                          <img
                            src={currentPhoto.signedUrl!}
                            alt={caption || currentPhoto.original_filename || 'Kenangan'}
                            onError={onImageError}
                            className={`w-full object-cover transition duration-300 group-hover:scale-[1.02] ${
                              compactPreview ? 'h-48' : 'h-56 sm:h-64'
                            }`}
                          />
                          {onOpenLightbox && (
                            <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                              <ZoomIn className="h-2.5 w-2.5" />
                              {isEn ? 'Zoom' : 'Perbesar'}
                            </span>
                          )}
                        </div>

                        {caption && (
                          <p className="mt-3 text-center font-['Caveat'] text-2xl leading-snug text-[#2C1E21]">
                            {caption}
                          </p>
                        )}
                      </div>

                      {/* Story & Per-moment Voice */}
                      <div className="mt-4 space-y-2.5 text-center">
                        {story && (
                          <p className="mx-auto max-w-md text-xs leading-relaxed text-[#5A4A4E] sm:text-sm">
                            {story}
                          </p>
                        )}

                        {momentVoice && (
                          <div className="flex justify-center">
                            {onToggleVoice && momentVoice.signedUrl ? (
                              <button
                                type="button"
                                onClick={() => onToggleVoice(momentVoice)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition print:hidden ${
                                  isPlayingThis
                                    ? 'bg-[#8B2E46] text-white shadow-xs'
                                    : 'border border-[#DFD3C3] bg-[#FAF6F0] text-[#7A2840] hover:border-[#8B2E46]'
                                }`}
                              >
                                {isPlayingThis ? (
                                  <Pause className="h-3.5 w-3.5 fill-current" />
                                ) : (
                                  <Play className="h-3.5 w-3.5 fill-current" />
                                )}
                                <span>
                                  {isPlayingThis
                                    ? isEn
                                      ? 'Playing Moment Voice'
                                      : 'Sedang Diputar'
                                    : isEn
                                      ? 'Play Moment Voice'
                                      : 'Putar Suara Momen'}
                                  {momentVoice.duration_seconds
                                    ? ` · ${formatDuration(momentVoice.duration_seconds)}`
                                    : ''}
                                </span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-semibold text-[#7A2840]">
                                <Mic className="h-3 w-3" />
                                {isEn ? 'Moment voice attached' : 'Ada suara momen'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Flipbook Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE0D2] bg-white/85 px-4 py-2.5 text-xs text-[#5C4B4E] shadow-2xs print:hidden">
        <button
          type="button"
          disabled={safePageIndex === 0}
          onClick={() => goToPage(safePageIndex - 1)}
          className="inline-flex items-center gap-1 rounded-full border border-[#DFD3C3] bg-white px-3 py-1.5 font-semibold text-[#2C1E21] transition hover:border-[#8B2E46] hover:text-[#8B2E46] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {isEn ? 'Prev Page' : 'Sebelumnya'}
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: totalPages }, (_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToPage(idx)}
              aria-label={idx === 0 ? 'Sampul' : `Halaman ${idx}`}
              className={`h-2 rounded-full transition-all ${
                idx === safePageIndex
                  ? 'w-5 bg-[#8B2E46]'
                  : 'w-2 bg-[#DFD3C3] hover:bg-[#C59B48]'
              }`}
            />
          ))}
          <span className="ml-2 text-[11px] font-semibold text-[#6E5D60]">
            {safePageIndex === 0
              ? isEn
                ? 'Cover'
                : 'Sampul'
              : `${safePageIndex} / ${validPhotos.length}`}
          </span>
        </div>

        <button
          type="button"
          disabled={safePageIndex >= totalPages - 1}
          onClick={() => goToPage(safePageIndex + 1)}
          className="inline-flex items-center gap-1 rounded-full bg-[#8B2E46] px-3.5 py-1.5 font-semibold text-white transition hover:bg-[#6D2135] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isEn ? 'Flip Page' : 'Balik Halaman'}
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
