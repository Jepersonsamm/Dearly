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
  index = 0,
  onError,
}: {
  src: string;
  alt: string;
  index?: number;
  onError?: () => void;
}) {
  const tilt = index % 2 === 0 ? '-rotate-1' : 'rotate-1';
  const tapeColor = index % 2 === 0 ? 'bg-[#E8C5C8]/80' : 'bg-[#D6E2D7]/85';

  return (
    <figure
      className={`relative rounded-md border border-[#EAE0D2] bg-white p-2.5 pb-6 shadow-md transition-transform duration-200 hover:rotate-0 ${tilt}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-2.5 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-2 rounded-xs shadow-2xs ${tapeColor}`}
      />
      <img
        src={src}
        alt={alt}
        onError={onError}
        className="h-44 w-full rounded-xs object-cover sm:h-48"
      />
      {alt && (
        <figcaption className="mt-2 truncate text-center font-['Caveat'] text-base text-[#5A4A4E]">
          {alt.replace(/\.[^.]+$/, '')}
        </figcaption>
      )}
    </figure>
  );
}
