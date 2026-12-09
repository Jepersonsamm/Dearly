import { useRef } from 'react';
import { LetterSticker } from '@/types';

export type StickerGroup = 'romantic' | 'birthday' | 'holiday' | 'celebration';

export interface StickerDefinition {
  id: string;
  label: string;
  group: StickerGroup;
}

export const STICKER_CATALOG: StickerDefinition[] = [
  // Romantis
  { id: 'rose', label: 'Mawar', group: 'romantic' },
  { id: 'heart-seal', label: 'Hati', group: 'romantic' },
  { id: 'ribbon', label: 'Pita Satin', group: 'romantic' },
  { id: 'butterfly', label: 'Kupu-kupu', group: 'romantic' },
  // Ulang Tahun
  { id: 'cake', label: 'Kue Lilin', group: 'birthday' },
  { id: 'balloon', label: 'Balon', group: 'birthday' },
  { id: 'gift', label: 'Kado', group: 'birthday' },
  { id: 'confetti', label: 'Confetti', group: 'birthday' },
  // Hari Raya
  { id: 'crescent', label: 'Bulan Sabit', group: 'holiday' },
  { id: 'lantern', label: 'Lentera', group: 'holiday' },
  { id: 'ketupat', label: 'Ketupat', group: 'holiday' },
  // Selamat & Tahun Baru
  { id: 'fireworks', label: 'Kembang Api', group: 'celebration' },
  { id: 'trophy', label: 'Medali', group: 'celebration' },
  { id: 'sparkle-gold', label: 'Bintang', group: 'celebration' },
];

export function StickerGraphic({
  stickerId,
  className = 'h-full w-full',
}: {
  stickerId: string;
  className?: string;
}) {
  switch (stickerId) {
    case 'rose':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 36 C32 46 31 53 28 58" stroke="#4E6557" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M31 46 C23 44 19 39 22 35 C27 36 31 40 31 46Z" fill="#5E7B68" />
          <path d="M32 49 C40 48 45 43 42 39 C37 40 33 43 32 49Z" fill="#4E6557" />
          <circle cx="32" cy="24" r="14" fill="#B63A59" />
          <path d="M23 22 C25 14 39 14 41 22 C41 30 23 30 23 22Z" fill="#8B2E46" />
          <path d="M27 22 C29 17 35 17 37 22 C37 26 27 26 27 22Z" fill="#E8A5B4" />
          <circle cx="32" cy="22" r="2.5" fill="#7A2840" />
        </svg>
      );

    case 'heart-seal':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#8B2E46" fillOpacity="0.18" />
          <circle cx="32" cy="32" r="19" fill="#8B2E46" stroke="#F2D08A" strokeWidth="2" />
          <path
            d="M32 42 C32 42 20 34.5 20 26.8 C20 23 23 20.5 26.4 20.5 C28.8 20.5 30.8 21.8 32 23.7 C33.2 21.8 35.2 20.5 37.6 20.5 C41 20.5 44 23 44 26.8 C44 34.5 32 42 32 42Z"
            fill="#FFFDF8"
          />
        </svg>
      );

    case 'ribbon':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M28 32 L18 54 L25 50 L30 56 L33 34Z" fill="#B63A59" />
          <path d="M36 32 L46 54 L39 50 L34 56 L31 34Z" fill="#8B2E46" />
          <path d="M32 28 C20 14 8 20 12 31 C16 39 27 35 32 30Z" fill="#D96882" />
          <path d="M32 28 C44 14 56 20 52 31 C48 39 37 35 32 30Z" fill="#B63A59" />
          <circle cx="32" cy="29" r="5.5" fill="#F2D08A" stroke="#8B2E46" strokeWidth="1.5" />
        </svg>
      );

    case 'butterfly':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 30 C22 12 8 14 10 28 C12 37 22 36 32 32Z" fill="#D6A5AC" stroke="#8B2E46" strokeWidth="1.4" />
          <path d="M32 30 C42 12 56 14 54 28 C52 37 42 36 32 32Z" fill="#E8C5C8" stroke="#8B2E46" strokeWidth="1.4" />
          <path d="M32 33 C22 36 14 44 18 50 C23 54 30 46 32 37Z" fill="#C59B48" fillOpacity="0.7" />
          <path d="M32 33 C42 36 50 44 46 50 C41 54 34 46 32 37Z" fill="#C59B48" fillOpacity="0.7" />
          <line x1="32" y1="22" x2="32" y2="44" stroke="#561B33" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 22 C29 17 26 15 24 16 M32 22 C35 17 38 15 40 16" stroke="#561B33" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'cake':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="14" y="34" width="36" height="20" rx="5" fill="#F5D3DA" stroke="#8B2E46" strokeWidth="1.6" />
          <path d="M14 40 Q20 45 26 40 T38 40 T50 40" stroke="#8B2E46" strokeWidth="2" fill="none" />
          <rect x="20" y="26" width="24" height="10" rx="3" fill="#FFFDF8" stroke="#C59B48" strokeWidth="1.5" />
          <line x1="27" y1="18" x2="27" y2="26" stroke="#C59B48" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="37" y1="18" x2="37" y2="26" stroke="#8B2E46" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27 11 C29 14 29 17 27 18 C25 17 25 14 27 11Z" fill="#F59E0B" />
          <path d="M37 11 C39 14 39 17 37 18 C35 17 35 14 37 11Z" fill="#F59E0B" />
        </svg>
      );

    case 'balloon':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="25" cy="24" rx="12" ry="15" fill="#E8A5B4" stroke="#8B2E46" strokeWidth="1.4" />
          <ellipse cx="40" cy="28" rx="11" ry="14" fill="#F2D08A" stroke="#8C6821" strokeWidth="1.4" />
          <path d="M25 39 Q22 48 27 56" stroke="#8B2E46" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M40 42 Q43 50 38 57" stroke="#8C6821" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="21" cy="19" rx="2.5" ry="4.5" transform="rotate(-15 21 19)" fill="#FFFDF8" fillOpacity="0.6" />
          <ellipse cx="36" cy="23" rx="2" ry="4" transform="rotate(-15 36 23)" fill="#FFFDF8" fillOpacity="0.6" />
        </svg>
      );

    case 'gift':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="14" y="28" width="36" height="26" rx="4" fill="#F6E6C9" stroke="#8C6821" strokeWidth="1.6" />
          <rect x="11" y="22" width="42" height="9" rx="3" fill="#8B2E46" />
          <rect x="29" y="22" width="6" height="32" fill="#C59B48" />
          <path d="M32 22 C24 11 16 15 20 22 Z" fill="#C59B48" />
          <path d="M32 22 C40 11 48 15 44 22 Z" fill="#D9B15F" />
        </svg>
      );

    case 'confetti':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 50 L24 22 L42 40 Z" fill="#C59B48" stroke="#8C6821" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 39 L31 45 M21 30 L36 37" stroke="#FFFDF8" strokeWidth="1.6" />
          <circle cx="38" cy="18" r="3.5" fill="#8B2E46" />
          <circle cx="49" cy="26" r="3" fill="#4E6557" />
          <circle cx="48" cy="14" r="2.5" fill="#C59B48" />
          <rect x="29" y="12" width="7" height="3.5" rx="1.5" transform="rotate(-30 29 12)" fill="#E8A5B4" />
          <rect x="46" y="34" width="7" height="3.5" rx="1.5" transform="rotate(25 46 34)" fill="#8B2E46" />
        </svg>
      );

    case 'crescent':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path
            d="M36 12 A20 20 0 1 0 52 42 A15 15 0 1 1 36 12 Z"
            fill="#C59B48"
            stroke="#8C6821"
            strokeWidth="1.5"
          />
          <path d="M44 16 L46 21 L51 23 L46 25 L44 30 L42 25 L37 23 L42 21 Z" fill="#4E6557" />
          <circle cx="52" cy="31" r="2" fill="#C59B48" />
        </svg>
      );

    case 'lantern':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <line x1="32" y1="6" x2="32" y2="14" stroke="#8C6821" strokeWidth="2" />
          <path d="M24 18 L32 13 L40 18 Z" fill="#C59B48" />
          <rect x="22" y="18" width="20" height="28" rx="4" fill="#FFF4D6" stroke="#C59B48" strokeWidth="2" />
          <path d="M27 18 V46 M37 18 V46" stroke="#C59B48" strokeWidth="1.2" strokeOpacity="0.6" />
          <circle cx="32" cy="32" r="5" fill="#F59E0B" fillOpacity="0.65" />
          <path d="M24 46 L32 52 L40 46 Z" fill="#8C6821" />
          <line x1="32" y1="52" x2="32" y2="58" stroke="#C59B48" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'ketupat':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 10 L52 30 L32 50 L12 30 Z" fill="#DCE6DF" stroke="#4E6557" strokeWidth="2" />
          <path d="M22 20 L42 40 M42 20 L22 40" stroke="#4E6557" strokeWidth="1.6" />
          <path d="M27 15 L47 35 M17 25 L37 45" stroke="#C59B48" strokeWidth="1.3" />
          <path d="M29 50 L25 58 M35 50 L39 58" stroke="#4E6557" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'fireworks':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <g stroke="#C59B48" strokeWidth="2" strokeLinecap="round">
            <line x1="32" y1="10" x2="32" y2="21" />
            <line x1="32" y1="43" x2="32" y2="54" />
            <line x1="10" y1="32" x2="21" y2="32" />
            <line x1="43" y1="32" x2="54" y2="32" />
          </g>
          <g stroke="#8B2E46" strokeWidth="2" strokeLinecap="round">
            <line x1="16" y1="16" x2="24" y2="24" />
            <line x1="40" y1="40" x2="48" y2="48" />
            <line x1="48" y1="16" x2="40" y2="24" />
            <line x1="24" y1="40" x2="16" y2="48" />
          </g>
          <circle cx="32" cy="32" r="5" fill="#F2D08A" stroke="#8B2E46" strokeWidth="1.6" />
        </svg>
      );

    case 'trophy':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M22 38 L16 56 L26 51 L31 57 L34 39Z" fill="#8B2E46" />
          <path d="M42 38 L48 56 L38 51 L33 57 L30 39Z" fill="#B63A59" />
          <circle cx="32" cy="26" r="15" fill="#F2D08A" stroke="#8C6821" strokeWidth="2" />
          <path d="M32 17 L34.6 22.8 L41 23.4 L36.1 27.6 L37.6 33.8 L32 30.5 L26.4 33.8 L27.9 27.6 L23 23.4 L29.4 22.8 Z" fill="#FFFDF8" />
        </svg>
      );

    case 'sparkle-gold':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path
            d="M30 8 L35 24 L51 29 L35 34 L30 50 L25 34 L9 29 L25 24 Z"
            fill="#C59B48"
            stroke="#8C6821"
            strokeWidth="1.4"
          />
          <path
            d="M49 11 L51 16 L56 18 L51 20 L49 25 L47 20 L42 18 L47 16 Z"
            fill="#8B2E46"
          />
          <circle cx="16" cy="48" r="2.5" fill="#C59B48" />
        </svg>
      );
  }
}

interface LetterStickersLayerProps {
  stickers?: LetterSticker[];
  interactive?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, x: number, y: number) => void;
  onRemove?: (id: string) => void;
}

export function LetterStickersLayer({
  stickers = [],
  interactive = false,
  selectedId = null,
  onSelect,
  onMove,
  onRemove,
}: LetterStickersLayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ id: string; pointerId: number } | null>(null);

  if (stickers.length === 0) return null;

  const updatePointerPosition = (clientX: number, clientY: number, id: string) => {
    const el = containerRef.current;
    if (!el || !onMove) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(94, Math.max(6, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(94, Math.max(6, ((clientY - rect.top) / rect.height) * 100));
    onMove(id, Math.round(x * 10) / 10, Math.round(y * 10) / 10);
  };

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit]"
    >
      {stickers.map((st) => {
        const isSelected = interactive && selectedId === st.id;
        return (
          <div
            key={st.id}
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: `${st.size}px`,
              height: `${st.size}px`,
              transform: `translate(-50%, -50%) rotate(${st.rotation}deg)`,
            }}
            onClick={
              interactive
                ? (e) => {
                    e.stopPropagation();
                    onSelect?.(st.id);
                  }
                : undefined
            }
            onPointerDown={
              interactive
                ? (e) => {
                    e.stopPropagation();
                    onSelect?.(st.id);
                    draggingRef.current = { id: st.id, pointerId: e.pointerId };
                    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                  }
                : undefined
            }
            onPointerMove={
              interactive
                ? (e) => {
                    if (
                      draggingRef.current?.id === st.id &&
                      draggingRef.current.pointerId === e.pointerId
                    ) {
                      updatePointerPosition(e.clientX, e.clientY, st.id);
                    }
                  }
                : undefined
            }
            onPointerUp={
              interactive
                ? (e) => {
                    if (draggingRef.current?.id === st.id) {
                      draggingRef.current = null;
                      if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
                        (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
                      }
                    }
                  }
                : undefined
            }
            className={`absolute select-none drop-shadow-sm ${
              interactive
                ? 'pointer-events-auto cursor-grab touch-none active:cursor-grabbing'
                : 'pointer-events-none'
            } ${
              isSelected
                ? 'rounded-xl ring-2 ring-[#8B2E46] ring-offset-2 ring-offset-white/70'
                : interactive
                  ? 'hover:ring-1 hover:ring-[#8B2E46]/45 hover:rounded-xl'
                  : ''
            }`}
            title={interactive ? 'Geser untuk memindahkan stiker' : undefined}
          >
            <StickerGraphic stickerId={st.stickerId} />
            {isSelected && onRemove && (
              <button
                type="button"
                aria-label="Hapus stiker"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(st.id);
                }}
                className="absolute -right-2.5 -top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold leading-none text-white shadow-md hover:bg-rose-700"
                title="Hapus stiker"
              >
                ×
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
