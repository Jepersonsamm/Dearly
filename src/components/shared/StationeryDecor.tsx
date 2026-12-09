import { Flower2, Heart, Leaf, Sparkles } from 'lucide-react';
import { OrnamentType } from '@/types';

/** Subtle SVG cotton-paper grain overlay */
export function PaperGrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-[0.055]"
      style={{
        backgroundImage:
          'radial-gradient(#261B1E 0.65px, transparent 0.65px), radial-gradient(#8B2E46 0.45px, transparent 0.45px)',
        backgroundSize: '18px 18px, 11px 11px',
        backgroundPosition: '0 0, 7px 5px',
      }}
    />
  );
}

/** Soft translucent center floral/celestial watermark for Dearly Plus papers */
export function LuxuryWatermark({
  ornament,
  color = '#C59B48',
}: {
  ornament: OrnamentType;
  color?: string;
}) {
  if (ornament === 'none') return null;
  const Icon =
    ornament === 'botanical'
      ? Leaf
      : ornament === 'stars'
        ? Sparkles
        : ornament === 'hearts'
          ? Heart
          : Flower2;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.045]"
      style={{ color }}
    >
      <Icon className="h-56 w-56 stroke-[1]" />
    </div>
  );
}

/** Delicate 4-corner botanical / celestial / filigree SVG flourishes */
export function CornerOrnaments({
  ornament,
  color = '#C59B48',
}: {
  ornament: OrnamentType;
  color?: string;
}) {
  if (ornament === 'none') return null;

  const renderCornerSvg = (flipClass: string) => (
    <svg
      viewBox="0 0 64 64"
      className={`pointer-events-none h-12 w-12 opacity-60 sm:h-14 sm:w-14 ${flipClass}`}
      fill="none"
      aria-hidden="true"
    >
      {ornament === 'botanical' && (
        <g stroke={color} strokeWidth="1.4" strokeLinecap="round">
          <path d="M8 54C10 34 22 18 52 10" />
          <path d="M18 38C12 31 12 24 19 20C23 26 22 33 18 38Z" fill={color} fillOpacity="0.18" />
          <path d="M31 24C27 17 29 11 36 9C39 15 36 21 31 24Z" fill={color} fillOpacity="0.18" />
          <path d="M22 39C29 40 35 37 37 30C31 29 25 32 22 39Z" fill={color} fillOpacity="0.14" />
        </g>
      )}
      {ornament === 'stars' && (
        <g stroke={color} strokeWidth="1.35" strokeLinecap="round">
          <path d="M8 48V12C8 9.8 9.8 8 12 8H48" />
          <path d="M14 40V16C14 14.9 14.9 14 16 14H40" strokeOpacity="0.45" />
          <path d="M21 19L23 23L27 25L23 27L21 31L19 27L15 25L19 23Z" fill={color} fillOpacity="0.35" />
          <circle cx="36" cy="18" r="1.7" fill={color} />
          <circle cx="18" cy="38" r="1.4" fill={color} />
        </g>
      )}
      {(ornament === 'floral' || ornament === 'hearts') && (
        <g stroke={color} strokeWidth="1.35" strokeLinecap="round">
          <path d="M8 52V14C8 10.7 10.7 8 14 8H52" />
          <path d="M14 44V18C14 15.8 15.8 14 18 14H44" strokeOpacity="0.55" />
          <circle cx="21" cy="21" r="2.4" fill={color} fillOpacity="0.4" />
          <path d="M28 14C31 14 33 16 33 19" strokeOpacity="0.7" />
          <path d="M14 28C14 31 16 33 19 33" strokeOpacity="0.7" />
        </g>
      )}
    </svg>
  );

  return (
    <>
      <div className="pointer-events-none absolute left-2 top-2">{renderCornerSvg('')}</div>
      <div className="pointer-events-none absolute right-2 top-2">{renderCornerSvg('scale-x-[-1]')}</div>
      <div className="pointer-events-none absolute bottom-2 left-2">{renderCornerSvg('scale-y-[-1]')}</div>
      <div className="pointer-events-none absolute bottom-2 right-2">{renderCornerSvg('scale-[-1]')}</div>
    </>
  );
}

/** Vintage perforated postage stamp + circular postmark (Dearly Plus signature) */
export function PostageStamp({
  ornament,
  sealColor = '#C59B48',
  postmarkText = 'DEARLY PLUS',
}: {
  ornament: OrnamentType;
  sealColor?: string;
  postmarkText?: string;
}) {
  const Icon =
    ornament === 'botanical'
      ? Leaf
      : ornament === 'stars'
        ? Sparkles
        : ornament === 'hearts'
          ? Heart
          : Flower2;

  return (
    <div className="relative inline-flex items-center select-none" aria-hidden="true">
      {/* Circular Postmark Ring overlapping left edge */}
      <div
        className="pointer-events-none -mr-4 hidden h-12 w-12 flex-col items-center justify-center rounded-full border border-dashed text-[6.5px] font-bold uppercase tracking-wider opacity-55 sm:flex"
        style={{ borderColor: sealColor, color: sealColor, transform: 'rotate(-14deg)' }}
      >
        <span>{postmarkText.slice(0, 11)}</span>
        <span className="my-0.5 h-px w-7 bg-current opacity-60" />
        <span>GOLD POST</span>
      </div>

      {/* Perforated Stamp Frame */}
      <div
        className="relative flex h-14 w-12 flex-col items-center justify-between rounded-sm border-2 border-dashed bg-[#FFFDF9]/95 p-1.5 shadow-sm"
        style={{ borderColor: sealColor }}
      >
        <span
          className="text-[6px] font-bold uppercase tracking-widest opacity-80"
          style={{ color: sealColor }}
        >
          DEARLY
        </span>
        <div
          className="flex h-6 w-6 items-center justify-center rounded-full"
          style={{ backgroundColor: `${sealColor}22`, color: sealColor }}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <span
          className="text-[6px] font-semibold tracking-wider opacity-75"
          style={{ color: sealColor }}
        >
          PLUS 26
        </span>
      </div>
    </div>
  );
}

/** Polaroid frame with translucent washi tape on top (Dearly Plus photo frame) */
export function PolaroidPhoto({
  src,
  alt,
  caption,
  index = 0,
  onError,
  onClick,
}: {
  src: string;
  alt: string;
  caption?: string;
  index?: number;
  onError?: () => void;
  onClick?: () => void;
}) {
  const tilt = index % 2 === 0 ? '-rotate-1' : 'rotate-1';
  const tapeColor = index % 2 === 0 ? 'bg-[#E8C5C8]/80' : 'bg-[#D6E2D7]/85';
  const displayCaption = caption?.trim() || '';

  return (
    <figure
      onClick={onClick}
      className={`relative rounded-md border border-[#EAE0D2] bg-white p-2.5 pb-6 shadow-md transition-transform duration-200 hover:rotate-0 ${tilt} ${
        onClick ? 'cursor-zoom-in' : ''
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-2.5 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-2 rounded-xs shadow-2xs ${tapeColor}`}
      />
      <img
        src={src}
        alt={displayCaption || alt}
        onError={onError}
        className="h-44 w-full rounded-xs object-cover sm:h-48"
      />
      {displayCaption && (
        <figcaption className="mt-2 line-clamp-2 text-center font-['Caveat'] text-base leading-snug text-[#5A4A4E]">
          {displayCaption}
        </figcaption>
      )}
    </figure>
  );
}

/** Envelope V-flap crease + warm radial sheen for template gallery & preview backdrops */
export function EnvelopeFlapBackdrop({ dark = false }: { dark?: boolean }) {
  const stroke = dark ? 'rgba(242, 208, 138, 0.28)' : 'rgba(122, 40, 64, 0.14)';
  const fill = dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.22)';
  return (
    <svg
      viewBox="0 0 400 240"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <path d="M0,0 L200,122 L400,0 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <path d="M0,240 L155,130 M400,240 L245,130" stroke={stroke} strokeWidth="1" opacity="0.7" />
    </svg>
  );
}

/** Rich occasion-specific decorative SVG artwork for template cards & previews */
export function OccasionBackdropArt({
  occasion,
  accentColor = '#C59B48',
  dark = false,
}: {
  occasion: 'romantic' | 'Ulang Tahun' | 'Ucapan Selamat' | 'Hari Raya' | 'Tahun Baru';
  accentColor?: string;
  dark?: boolean;
}) {
  const softStroke = dark ? 'rgba(242, 208, 138, 0.55)' : accentColor;
  const secondary = dark ? '#F2D08A' : '#8B2E46';

  return (
    <svg
      viewBox="0 0 400 240"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      fill="none"
    >
      {occasion === 'Ulang Tahun' && (
        <g>
          {/* Festive confetti & ribbon curls */}
          <circle cx="38" cy="42" r="5" fill={softStroke} fillOpacity="0.45" />
          <circle cx="72" cy="76" r="3" fill={secondary} fillOpacity="0.35" />
          <circle cx="352" cy="54" r="6" fill={softStroke} fillOpacity="0.4" />
          <circle cx="332" cy="186" r="4.5" fill={secondary} fillOpacity="0.35" />
          <circle cx="52" cy="188" r="4" fill={softStroke} fillOpacity="0.4" />
          <rect x="44" y="114" width="10" height="5" rx="2.5" transform="rotate(-25 44 114)" fill={secondary} fillOpacity="0.35" />
          <rect x="344" y="118" width="11" height="5" rx="2.5" transform="rotate(28 344 118)" fill={softStroke} fillOpacity="0.5" />
          {/* Four-point celebration stars */}
          <path d="M36 154 L40 162 L48 166 L40 170 L36 178 L32 170 L24 166 L32 162 Z" fill={softStroke} fillOpacity="0.55" />
          <path d="M362 92 L365 98 L371 101 L365 104 L362 110 L359 104 L353 101 L359 98 Z" fill={secondary} fillOpacity="0.45" />
          {/* Delicate party bunting on top corners */}
          <path d="M12 20 Q56 42 98 22" stroke={softStroke} strokeWidth="1.2" strokeOpacity="0.55" />
          <path d="M302 22 Q344 42 388 20" stroke={softStroke} strokeWidth="1.2" strokeOpacity="0.55" />
        </g>
      )}

      {occasion === 'Ucapan Selamat' && (
        <g>
          {/* Laurel wreath sprigs left & right */}
          <g stroke={softStroke} strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.55">
            <path d="M28 196 C18 148 26 98 54 58" />
            <path d="M26 164 C16 156 14 146 24 142 C30 150 30 158 26 164 Z" fill={softStroke} fillOpacity="0.2" />
            <path d="M30 132 C20 124 20 112 30 108 C36 116 36 124 30 132 Z" fill={softStroke} fillOpacity="0.2" />
            <path d="M40 98 C30 90 32 78 42 74 C48 82 46 92 40 98 Z" fill={softStroke} fillOpacity="0.2" />

            <path d="M372 196 C382 148 374 98 346 58" />
            <path d="M374 164 C384 156 386 146 376 142 C370 150 370 158 374 164 Z" fill={softStroke} fillOpacity="0.2" />
            <path d="M370 132 C380 124 380 112 370 108 C364 116 364 124 370 132 Z" fill={softStroke} fillOpacity="0.2" />
            <path d="M360 98 C370 90 368 78 358 74 C352 82 354 92 360 98 Z" fill={softStroke} fillOpacity="0.2" />
          </g>
          <path d="M62 42 L65 48 L71 51 L65 54 L62 60 L59 54 L53 51 L59 48 Z" fill={softStroke} fillOpacity="0.6" />
          <path d="M338 42 L341 48 L347 51 L341 54 L338 60 L335 54 L329 51 L335 48 Z" fill={softStroke} fillOpacity="0.6" />
        </g>
      )}

      {occasion === 'Hari Raya' && (
        <g>
          {/* Crescent moon & hanging lantern stars */}
          <path
            d="M46 42 A16 16 0 1 0 64 62 A12 12 0 1 1 46 42 Z"
            fill={softStroke}
            fillOpacity="0.5"
          />
          {/* Subtle ornamental arch frame */}
          <path
            d="M24 222 L24 94 Q24 34 74 26 M376 222 L376 94 Q376 34 326 26"
            stroke={softStroke}
            strokeWidth="1.2"
            strokeDasharray="4 4"
            strokeOpacity="0.45"
          />
          {/* Hanging geometric lantern motif right */}
          <line x1="354" y1="0" x2="354" y2="48" stroke={softStroke} strokeWidth="1.2" strokeOpacity="0.55" />
          <path
            d="M354 48 L364 62 L354 78 L344 62 Z"
            fill={softStroke}
            fillOpacity="0.28"
            stroke={softStroke}
            strokeWidth="1.2"
            strokeOpacity="0.6"
          />
          <circle cx="354" cy="63" r="2.5" fill={softStroke} fillOpacity="0.75" />
          {/* 8-point festive stars */}
          <path d="M44 168 L48 175 L55 179 L48 183 L44 190 L40 183 L33 179 L40 175 Z" fill={softStroke} fillOpacity="0.45" />
          <path d="M352 162 L355 168 L361 171 L355 174 L352 180 L349 174 L343 171 L349 168 Z" fill={softStroke} fillOpacity="0.45" />
        </g>
      )}

      {occasion === 'Tahun Baru' && (
        <g>
          {/* Starburst fireworks left & right */}
          <g stroke={softStroke} strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.6">
            <line x1="48" y1="54" x2="48" y2="34" />
            <line x1="48" y1="54" x2="48" y2="74" />
            <line x1="48" y1="54" x2="28" y2="54" />
            <line x1="48" y1="54" x2="68" y2="54" />
            <line x1="48" y1="54" x2="34" y2="40" />
            <line x1="48" y1="54" x2="62" y2="68" />
            <line x1="48" y1="54" x2="62" y2="40" />
            <line x1="48" y1="54" x2="34" y2="68" />

            <line x1="352" y1="68" x2="352" y2="46" />
            <line x1="352" y1="68" x2="352" y2="90" />
            <line x1="352" y1="68" x2="330" y2="68" />
            <line x1="352" y1="68" x2="374" y2="68" />
            <line x1="352" y1="68" x2="337" y2="53" />
            <line x1="352" y1="68" x2="367" y2="83" />
            <line x1="352" y1="68" x2="367" y2="53" />
            <line x1="352" y1="68" x2="337" y2="83" />
          </g>
          <circle cx="48" cy="54" r="3" fill={softStroke} fillOpacity="0.85" />
          <circle cx="352" cy="68" r="3.5" fill={softStroke} fillOpacity="0.85" />
          <circle cx="36" cy="176" r="3" fill={softStroke} fillOpacity="0.5" />
          <circle cx="64" cy="196" r="2" fill={softStroke} fillOpacity="0.45" />
          <circle cx="348" cy="182" r="3.5" fill={softStroke} fillOpacity="0.5" />
          <circle cx="372" cy="158" r="2" fill={softStroke} fillOpacity="0.45" />
        </g>
      )}

      {occasion === 'romantic' && (
        <g>
          {/* Floating petals & delicate floral stem accents */}
          <ellipse cx="44" cy="58" rx="9" ry="5" transform="rotate(-32 44 58)" fill={softStroke} fillOpacity="0.32" />
          <ellipse cx="64" cy="182" rx="7" ry="4" transform="rotate(24 64 182)" fill={softStroke} fillOpacity="0.28" />
          <ellipse cx="356" cy="64" rx="8" ry="4.5" transform="rotate(35 356 64)" fill={softStroke} fillOpacity="0.32" />
          <ellipse cx="344" cy="184" rx="9" ry="5" transform="rotate(-22 344 184)" fill={softStroke} fillOpacity="0.28" />
          <path d="M38 144 L41 150 L47 153 L41 156 L38 162 L35 156 L29 153 L35 150 Z" fill={softStroke} fillOpacity="0.45" />
          <path d="M362 128 L364.5 133 L369.5 135.5 L364.5 138 L362 143 L359.5 138 L354.5 135.5 L359.5 133 Z" fill={softStroke} fillOpacity="0.45" />
        </g>
      )}
    </svg>
  );
}
