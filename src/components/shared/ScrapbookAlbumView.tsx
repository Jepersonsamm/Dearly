import { Calendar, Camera, Mic, Pause, Play, ZoomIn } from 'lucide-react';
import { formatDuration } from '@/lib/utils';
import { LetterDesignConfig, LetterMedia } from '@/types';
import { ScrapbookFlipbook3D } from './ScrapbookFlipbook3D';

const POLAROID_TILTS = ['-rotate-1', 'rotate-1', '-rotate-[1.5deg]', 'rotate-[1.5deg]'];
const WASHI_TAPES = [
  'bg-[#E8C5C8]/80',
  'bg-[#C59B48]/45',
  'bg-[#C8D5CB]/85',
  'bg-[#DFD3C3]/85',
];

interface ScrapbookAlbumViewProps {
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

export function ScrapbookAlbumView({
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
}: ScrapbookAlbumViewProps) {
  const layout =
    designConfig.scrapbookLayout === 'flipbook'
      ? 'flipbook'
      : designConfig.scrapbookLayout === 'timeline'
        ? 'timeline'
        : 'board';
  const voiceById = new Map(voices.map((v) => [v.id, v]));

  if (photos.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-current/25 bg-black/[0.02] p-8 text-center">
        <Camera className="mx-auto h-7 w-7 opacity-45" />
        <p className="mt-2 text-xs font-medium opacity-75">
          {isEn
            ? 'Upload 6–12 photos to fill this Polaroid Scrapbook with memories.'
            : 'Unggah 6–12 foto kenangan untuk mengisi Album Polaroid ini.'}
        </p>
      </div>
    );
  }

  if (layout === 'flipbook') {
    return (
      <ScrapbookFlipbook3D
        photos={photos}
        voices={voices}
        designConfig={designConfig}
        title={title}
        recipientName={recipientName}
        isLuxury={isLuxury}
        isEn={isEn}
        activeVoiceId={activeVoiceId}
        onToggleVoice={onToggleVoice}
        onOpenLightbox={onOpenLightbox}
        onImageError={onImageError}
        compactPreview={compactPreview}
      />
    );
  }

  const renderMomentCard = (photo: LetterMedia, idx: number) => {
    const caption = designConfig.photoCaptions?.[photo.id]?.trim() || '';
    const momentDate = designConfig.photoDates?.[photo.id]?.trim() || '';
    const story = designConfig.photoStories?.[photo.id]?.trim() || '';
    const linkedVoiceId = designConfig.photoVoiceIds?.[photo.id];
    const momentVoice = linkedVoiceId ? voiceById.get(linkedVoiceId) : undefined;
    const isPlayingThis = Boolean(momentVoice && activeVoiceId === momentVoice.id);

    const tilt =
      layout === 'board'
        ? POLAROID_TILTS[idx % POLAROID_TILTS.length]
        : idx % 2 === 0
          ? '-rotate-[0.6deg]'
          : 'rotate-[0.6deg]';
    const tapeClass = WASHI_TAPES[idx % WASHI_TAPES.length];

    if (!photo.signedUrl) return null;

    return (
      <article
        key={photo.id}
        onClick={() => onOpenLightbox?.(idx)}
        className={`group relative flex flex-col rounded-sm border border-[#E5D7C6] bg-[#FFFDF9] p-3 pb-4 text-[#2C1E21] shadow-md transition duration-200 hover:z-10 hover:rotate-0 hover:shadow-xl ${tilt} ${
          onOpenLightbox ? 'cursor-zoom-in' : ''
        }`}
      >
        {/* Washi tape top strip */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 -rotate-2 rounded-xs shadow-2xs ${
            isLuxury ? tapeClass : 'bg-[#DFD3C3]/80'
          }`}
        />

        {/* Moment number & optional date stamp */}
        <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#8C7A7D]">
          <span>#{String(idx + 1).padStart(2, '0')}</span>
          {momentDate && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0] px-2 py-0.5 text-[10px] font-medium normal-case tracking-normal text-[#6E5D60]">
              <Calendar className="h-2.5 w-2.5 text-[#8B2E46]" />
              {momentDate}
            </span>
          )}
        </div>

        {/* Polaroid photo frame */}
        <div className="relative overflow-hidden rounded-xs bg-[#F3ECE2]">
          <img
            src={photo.signedUrl}
            alt={caption || photo.original_filename || `Momen ${idx + 1}`}
            onError={onImageError}
            className={`w-full object-cover transition duration-300 group-hover:scale-[1.02] ${
              compactPreview ? 'h-40 sm:h-44' : 'h-52 sm:h-56'
            }`}
          />
          {onOpenLightbox && (
            <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
              <ZoomIn className="h-2.5 w-2.5" />
              {isEn ? 'Zoom' : 'Perbesar'}
            </span>
          )}
        </div>

        {/* Handwritten caption + brief story */}
        {(caption || story) && (
          <div className="mt-3 space-y-1 text-center">
            {caption && (
              <p className="font-['Caveat'] text-xl leading-snug text-[#2C1E21]">
                {caption}
              </p>
            )}
            {story && (
              <p className="text-xs leading-relaxed text-[#5A4A4E]">
                {story}
              </p>
            )}
          </div>
        )}

        {/* Per-moment Voice Note player button */}
        {momentVoice && (
          <div className="mt-3 flex justify-center">
            {onToggleVoice && momentVoice.signedUrl ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVoice(momentVoice);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition print:hidden ${
                  isPlayingThis
                    ? 'bg-[#8B2E46] text-white shadow-xs'
                    : 'border border-[#DFD3C3] bg-[#FAF6F0] text-[#7A2840] hover:border-[#8B2E46]'
                }`}
              >
                {isPlayingThis ? (
                  <Pause className="h-3 w-3 fill-current" />
                ) : (
                  <Play className="h-3 w-3 fill-current" />
                )}
                <span>
                  {isPlayingThis
                    ? isEn
                      ? 'Playing Moment Voice'
                      : 'Sedang Diputar'
                    : isEn
                      ? 'Moment Voice'
                      : 'Suara Momen'}
                  {momentVoice.duration_seconds
                    ? ` · ${formatDuration(momentVoice.duration_seconds)}`
                    : ''}
                </span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-semibold text-[#7A2840]">
                <Mic className="h-3 w-3" />
                {isEn ? 'Moment voice attached' : 'Ada rekaman suara momen'}
                {momentVoice.duration_seconds
                  ? ` (${formatDuration(momentVoice.duration_seconds)})`
                  : ''}
              </span>
            )}
          </div>
        )}
      </article>
    );
  };

  if (layout === 'timeline') {
    return (
      <div className="relative mt-8 space-y-6 pl-6 before:absolute before:bottom-2 before:left-2.5 before:top-2 before:w-0.5 before:bg-current/20">
        {photos.map((photo, idx) => (
          <div key={photo.id} className="relative">
            <span
              aria-hidden="true"
              className="absolute -left-[22px] top-4 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FFFDF9] bg-[#8B2E46] text-[9px] font-bold text-white shadow-xs"
            >
              {idx + 1}
            </span>
            {renderMomentCard(photo, idx)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-2">
      {photos.map((photo, idx) => renderMomentCard(photo, idx))}
    </div>
  );
}
