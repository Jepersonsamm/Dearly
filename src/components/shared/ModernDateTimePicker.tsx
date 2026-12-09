import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface DateTimePreset {
  labelId: string;
  labelEn: string;
  getDate: () => Date;
}

interface ModernDateTimePickerProps {
  /** Local datetime string in format YYYY-MM-DDTHH:mm or empty string */
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  placeholder?: string;
  minNow?: boolean;
  presets?: DateTimePreset[];
}

export function dateToLocalValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function isoToLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return dateToLocalValue(d);
}

function parseLocalValue(val: string): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const DAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

export function ModernDateTimePicker({
  value,
  onChange,
  disabled = false,
  placeholder,
  minNow = true,
  presets,
}: ModernDateTimePickerProps) {
  const { i18n } = useTranslation();
  const isEn = i18n.language === 'en';
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const selectedDate = useMemo(() => parseLocalValue(value), [value]);

  const [viewYear, setViewYear] = useState(() => (selectedDate ?? new Date()).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (selectedDate ?? new Date()).getMonth());

  useEffect(() => {
    if (selectedDate) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [selectedDate]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const formattedLabel = useMemo(() => {
    if (!selectedDate) return '';
    return new Intl.DateTimeFormat(isEn ? 'en-US' : 'id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(selectedDate);
  }, [selectedDate, isEn]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; date: Date | null }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, date: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, date: new Date(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

  const currentHour = selectedDate ? selectedDate.getHours() : 9;
  const currentMinute = selectedDate ? selectedDate.getMinutes() : 0;
  const minuteOptions = useMemo(() => {
    if (MINUTES.includes(currentMinute)) return MINUTES;
    return [...MINUTES, currentMinute].sort((a, b) => a - b);
  }, [currentMinute]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (dayDate: Date) => {
    const next = new Date(
      dayDate.getFullYear(),
      dayDate.getMonth(),
      dayDate.getDate(),
      currentHour,
      currentMinute
    );
    if (minNow && next.getTime() <= Date.now()) {
      const bumped = new Date(Date.now() + 60 * 60 * 1000);
      bumped.setMinutes(Math.ceil(bumped.getMinutes() / 5) * 5, 0, 0);
      if (
        dayDate.getFullYear() === today.getFullYear() &&
        dayDate.getMonth() === today.getMonth() &&
        dayDate.getDate() === today.getDate()
      ) {
        onChange(dateToLocalValue(bumped));
        return;
      }
    }
    onChange(dateToLocalValue(next));
  };

  const handleTimeChange = (hour: number, minute: number) => {
    const base = selectedDate ?? new Date(Date.now() + 60 * 60 * 1000);
    const next = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      hour,
      minute
    );
    onChange(dateToLocalValue(next));
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
          disabled
            ? 'cursor-not-allowed border-[#DFD4C7] bg-stone-100 text-stone-400'
            : open
              ? 'cursor-pointer border-[#7A2840] bg-white ring-2 ring-[#7A2840]/15'
              : 'cursor-pointer border-[#DFD4C7] bg-white text-[#261B1E] hover:border-[#7A2840]/60'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Calendar
            className={`h-3.5 w-3.5 shrink-0 ${
              disabled ? 'text-stone-400' : 'text-[#7A2840]'
            }`}
          />
          <span className={`truncate ${formattedLabel ? 'font-medium' : 'text-[#8C7A7D]'}`}>
            {formattedLabel ||
              placeholder ||
              (isEn ? 'Select date & time...' : 'Pilih tanggal & waktu...')}
          </span>
        </span>

        {formattedLabel && !disabled && (
          <button
            type="button"
            aria-label={isEn ? 'Clear date' : 'Hapus tanggal'}
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            className="rounded-full p-0.5 text-[#8C7A7D] transition hover:bg-stone-100 hover:text-[#7A2840]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 z-40 mt-2 rounded-2xl border border-[#E5D7C6] bg-[#FFFDF8] p-4 shadow-2xl sm:w-80"
          >
            {/* Quick Presets */}
            {presets && presets.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5 border-b border-[#EFE8DC] pb-3">
                {presets.map((preset) => (
                  <button
                    key={preset.labelId}
                    type="button"
                    onClick={() => {
                      const d = preset.getDate();
                      onChange(dateToLocalValue(d));
                      setViewYear(d.getFullYear());
                      setViewMonth(d.getMonth());
                    }}
                    className="rounded-full border border-[#DFD4C7] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#5A4A4E] transition hover:border-[#7A2840] hover:bg-[#7A2840]/5 hover:text-[#7A2840]"
                  >
                    {isEn ? preset.labelEn : preset.labelId}
                  </button>
                ))}
              </div>
            )}

            {/* Month Navigation */}
            <div className="mb-2.5 flex items-center justify-between">
              <button
                type="button"
                onClick={goPrevMonth}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#EAE0D2] bg-white text-[#5A4A4E] hover:border-[#7A2840] hover:text-[#7A2840]"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-['Fraunces'] text-sm font-semibold text-[#261B1E]">
                {(isEn ? MONTHS_EN : MONTHS_ID)[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#EAE0D2] bg-white text-[#5A4A4E] hover:border-[#7A2840] hover:text-[#7A2840]"
                aria-label="Next month"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wider text-[#8C7A7D]">
              {(isEn ? DAYS_EN : DAYS_ID).map((d) => (
                <span key={d} className="py-1">
                  {d}
                </span>
              ))}
            </div>

            {/* Day Grid */}
            <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.date) {
                  return <span key={`empty-${idx}`} className="h-8" />;
                }
                const cellMs = cell.date.getTime();
                const isPast = minNow && cellMs < todayStart;
                const isToday = cellMs === todayStart;
                const isSelected =
                  Boolean(selectedDate) &&
                  selectedDate!.getFullYear() === cell.date.getFullYear() &&
                  selectedDate!.getMonth() === cell.date.getMonth() &&
                  selectedDate!.getDate() === cell.date.getDate();

                return (
                  <button
                    key={cell.day}
                    type="button"
                    disabled={isPast}
                    onClick={() => handleSelectDay(cell.date!)}
                    className={`flex h-8 w-full items-center justify-center rounded-xl font-medium transition ${
                      isSelected
                        ? 'bg-[#7A2840] font-semibold text-white shadow-xs'
                        : isPast
                          ? 'cursor-not-allowed text-stone-300'
                          : isToday
                            ? 'border border-[#C59B48] bg-[#FAF5E8] font-semibold text-[#7A2840] hover:bg-[#7A2840]/10'
                            : 'text-[#261B1E] hover:bg-[#7A2840]/10 hover:text-[#7A2840]'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Time Picker Row */}
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFE8DC] pt-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5A4A4E]">
                <Clock className="h-3.5 w-3.5 text-[#7A2840]" />
                {isEn ? 'Time' : 'Waktu'}
              </span>

              <div className="flex items-center gap-1">
                <select
                  value={currentHour}
                  onChange={(e) => handleTimeChange(Number(e.target.value), currentMinute)}
                  aria-label="Hour"
                  className="rounded-lg border border-[#DFD4C7] bg-white px-2 py-1 text-xs font-semibold text-[#261B1E] focus:border-[#7A2840] focus:outline-none"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}
                    </option>
                  ))}
                </select>
                <span className="font-bold text-[#5A4A4E]">:</span>
                <select
                  value={currentMinute}
                  onChange={(e) => handleTimeChange(currentHour, Number(e.target.value))}
                  aria-label="Minute"
                  className="rounded-lg border border-[#DFD4C7] bg-white px-2 py-1 text-xs font-semibold text-[#261B1E] focus:border-[#7A2840] focus:outline-none"
                >
                  {minuteOptions.map((m) => (
                    <option key={m} value={m}>
                      {String(m).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full bg-[#7A2840] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#621E32]"
              >
                {isEn ? 'Done' : 'Selesai'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
