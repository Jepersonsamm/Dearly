import { Flower2, Heart, Leaf, Sparkles } from 'lucide-react';
import { OrnamentType } from '@/types';

/** Subtle SVG cotton-paper grain overlay */
export function PaperGrainOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-[0.045]"
      style={{
        backgroundImage:
          'radial-gradient(#261B1E 0.65px, transparent 0.65px), radial-gradient(#8B2E46 0.45px, transparent 0.45px)',
        backgroundSize: '18px 18px, 11px 11px',
        backgroundPosition: '0 0, 7px 5px',
      }}
    />
  );
}

/** Delicate 4-corner botanical / celestial / filigree SVG flourishes */
export function CornerOrnaments({
  ornament,
  color = '#8B2E46',
}: {
  ornament: OrnamentType;
  color?: string;
}) {
  if (ornament === 'none') return null;

  const renderCornerSvg = (flipClass: string) => (
    <svg
      viewBox="0 0 64 64"
      className={`pointer-events-none h-11 w-11 opacity-35 sm:h-13 sm:w-13 ${flipClass}`}
      fill="none"
      aria-hidden="true"
    >
      {ornament === 'botanical' && (
        <g stroke={color} strokeWidth="1.35" strokeLinecap="round">
          <path d="M8 54C10 34 22 18 52 10" />
          <path d="M18 38C12 31 12 24 19 20C23 26 22 33 18 38Z" fill={color} fillOpacity="0.15" />
          <path d="M31 24C27 17 29 11 36 9C39 15 36 21 31 24Z" fill={color} fillOpacity="0.15" />
          <path d="M22 39C29 40 35 37 37 30C31 29 25 32 22 39Z" fill={color} fillOpacity="0.12" />
        </g>
      )}
      {ornament === 'stars' && (
        <g stroke={color} strokeWidth="1.2" strokeLinecap="round">
          <path d="M8 46V12C8 9.8 9.8 8 12 8H46" />
          <path d="M18 18L20 22L24 24L20 26L18 30L16 26L12 24L16 22Z" fill={color} fillOpacity="0.28" />
          <circle cx="34" cy="16" r="1.5" fill={color} />
          <circle cx="16" cy="37" r="1.3" fill={color} />
        </g>
      )}
      {(ornament === 'floral' || ornament === 'hearts') && (
        <g stroke={color} strokeWidth="1.25" strokeLinecap="round">
          <path d="M8 50V14C8 10.7 10.7 8 14 8H50" />
          <path d="M14 42V18C14 15.8 15.8 14 18 14H42" strokeOpacity="0.5" />
          <circle cx="20" cy="20" r="2.2" fill={color} fillOpacity="0.35" />
          <path d="M26 14C29 14 31 16 31 19" strokeOpacity="0.6" />
          <path d="M14 26C14 29 16 31 19 31" strokeOpacity="0.6" />
        </g>
      )}
    </svg>
  );

  return (
    <>
      <div className="pointer-events-none absolute left-2.5 top-2.5">{renderCornerSvg('')}</div>
      <div className="pointer-events-none absolute right-2.5 top-2.5">{renderCornerSvg('scale-x-[-1]')}</div>
      <div className="pointer-events-none absolute bottom-2.5 left-2.5">{renderCornerSvg('scale-y-[-1]')}</div>
      <div className="pointer-events-none absolute bottom-2.5 right-2.5">{renderCornerSvg('scale-[-1]')}</div>
    </>
  );
}

/** Vintage perforated postage stamp + circular postmark */
export function PostageStamp({
  ornament,
  sealColor = '#8B2E46',
  postmarkText = 'DEARLY POST',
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
        className="pointer-events-none -mr-4 hidden h-12 w-12 flex-col items-center justify-center rounded-full border border-dashed text-[6.5px] font-bold uppercase tracking-wider opacity-45 sm:flex"
        style={{ borderColor: sealColor, color: sealColor, transform: 'rotate(-14deg)' }}
      >
        <span>{postmarkText.slice(0, 10)}</span>
        <span className="my-0.5 h-px w-7 bg-current opacity-60" />
        <span>AIR MAIL</span>
      </div>

      {/* Perforated Stamp Frame */}
      <div
        className="relative flex h-14 w-12 flex-col items-center justify-between rounded-sm border-2 border-dashed bg-[#FFFDF9]/90 p-1.5 shadow-xs"
        style={{ borderColor: sealColor }}
      >
        <span
          className="text-[6px] font-bold uppercase tracking-widest opacity-70"
          style={{ color: sealColor }}
        >
          DEARLY
        </span>
        <div
          className="flex h-6 w-6 items-center justify-center rounded-full"
          style={{ backgroundColor: `${sealColor}18`, color: sealColor }}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <span
          className="text-[6px] font-semibold tracking-wider opacity-65"
          style={{ color: sealColor }}
        >
          LOVE 26
        </span>
      </div>
    </div>
  );
}

/** Polaroid frame with translucent washi tape on top */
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
  const tapeColor = index % 2 === 0 ? 'bg-[#E8C5C8]/75' : 'bg-[#D6E2D7]/80';

  return (
    <figure
      className={`relative rounded-md border border-[#EAE0D2] bg-white p-2.5 pb-6 shadow-md transition-transform duration-200 hover:rotate-0 ${tilt}`}
    >
      {/* Washi tape */}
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
