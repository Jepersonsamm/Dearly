import { useRef, useState } from 'react';
import { Eraser, Undo2 } from 'lucide-react';

interface Point {
  x: number;
  y: number;
}

const INK_COLORS = [
  { hex: '#261B1E', label: 'Hitam Tinta' },
  { hex: '#7A2840', label: 'Burgundy' },
  { hex: '#1E3A5F', label: 'Biru Pena' },
  { hex: '#9A7428', label: 'Emas Klasik' },
];

const VIEW_W = 340;
const VIEW_H = 120;

function pointsToSmoothPath(pts: Point[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) {
    const p = pts[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.5).toFixed(1)} ${(p.y + 0.5).toFixed(1)}`;
  }
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function serializeSignatureSvg(strokes: string[], inkColor: string): string | null {
  if (strokes.length === 0) return null;
  const paths = strokes
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${inkColor}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}">${paths}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface SignaturePadProps {
  value?: string | null;
  onChange: (dataUrl: string | null) => void;
}

export function SignaturePad({ value, onChange }: SignaturePadProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [strokes, setStrokes] = useState<string[]>([]);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [inkColor, setInkColor] = useState('#7A2840');
  const drawingPointerRef = useRef<number | null>(null);

  const getPoint = (clientX: number, clientY: number): Point | null => {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    const pt = getPoint(e.clientX, e.clientY);
    if (!pt) return;
    drawingPointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setCurrentPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drawingPointerRef.current !== e.pointerId) return;
    const pt = getPoint(e.clientX, e.clientY);
    if (!pt) return;
    setCurrentPoints((prev) => {
      const last = prev[prev.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.8) {
        return prev;
      }
      return [...prev, pt];
    });
  };

  const finishStroke = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drawingPointerRef.current !== e.pointerId) return;
    drawingPointerRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (currentPoints.length > 0) {
      const pathD = pointsToSmoothPath(currentPoints);
      const nextStrokes = [...strokes, pathD];
      setStrokes(nextStrokes);
      setCurrentPoints([]);
      onChange(serializeSignatureSvg(nextStrokes, inkColor));
    }
  };

  const handleUndo = () => {
    const nextStrokes = strokes.slice(0, -1);
    setStrokes(nextStrokes);
    onChange(serializeSignatureSvg(nextStrokes, inkColor));
  };

  const handleClear = () => {
    setStrokes([]);
    setCurrentPoints([]);
    onChange(null);
  };

  const handleInkChange = (hex: string) => {
    setInkColor(hex);
    if (strokes.length > 0) {
      onChange(serializeSignatureSvg(strokes, hex));
    }
  };

  const livePath = pointsToSmoothPath(currentPoints);
  const showSavedOverlay = strokes.length === 0 && currentPoints.length === 0 && Boolean(value);

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-xl border border-dashed border-[#C9B9A6] bg-[#FFFDF9]">
        {/* Baseline guide */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 left-5 right-5 border-b border-[#EAE0D2]"
        />
        {strokes.length === 0 && currentPoints.length === 0 && !value && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center font-['Caveat'] text-lg text-[#B0A0A3]">
            Goreskan tanda tanganmu di sini...
          </p>
        )}

        {showSavedOverlay && value && (
          <img
            src={value}
            alt="Tanda tangan tersimpan"
            className="pointer-events-none absolute inset-0 h-full w-full object-contain p-2"
          />
        )}

        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="relative z-10 h-28 w-full cursor-crosshair touch-none select-none"
        >
          {strokes.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke={inkColor}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {livePath && (
            <path
              d={livePath}
              fill="none"
              stroke={inkColor}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold text-[#6E5D60]">Tinta:</span>
          {INK_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => handleInkChange(c.hex)}
              title={c.label}
              style={{ backgroundColor: c.hex }}
              className={`h-5 w-5 rounded-full border-2 transition ${
                inkColor === c.hex
                  ? 'scale-110 border-[#261B1E] ring-1 ring-[#7A2840]/35'
                  : 'border-white shadow-2xs'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {strokes.length > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 rounded-full border border-[#DFD4C7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5A4A4E] hover:border-[#7A2840]"
            >
              <Undo2 className="h-3 w-3" /> Undo
            </button>
          )}
          {(strokes.length > 0 || Boolean(value)) && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Eraser className="h-3 w-3" /> Hapus TTD
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
