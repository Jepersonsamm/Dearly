import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { Megaphone, X } from 'lucide-react';
import { api } from '@/lib/api';

export function AnnouncementBanner() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const isEn = i18n.language === 'en';
  const [dismissed, setDismissed] = useState(false);

  const { data: maint } = useQuery({
    queryKey: ['platformSettings', 'plus_maintenance'],
    queryFn: () => api.getPlusMaintenance(),
    staleTime: 30_000,
  });

  // Hide global announcement banner on recipient letter view so it never distracts from reading a love letter
  if (location.pathname.startsWith('/letter/')) return null;
  if (!maint?.enabled || !maint.banner_enabled || dismissed) return null;

  const title = (isEn ? maint.title_en : maint.title_id) || maint.title_id;
  const message = (isEn ? maint.message_en : maint.message_id) || maint.message_id;

  return (
    <div className="border-b border-[#E5D3A8] bg-gradient-to-r from-[#FDF7E7] via-[#FFF9EC] to-[#FDF7E7] px-4 py-2.5 text-xs text-[#6B4E16] print:hidden">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 sm:items-center">
        <div className="flex items-start gap-2.5 sm:items-center">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C59B48]/20 text-[#8C6821] sm:mt-0">
            <Megaphone className="h-3.5 w-3.5" />
          </span>
          <p className="leading-relaxed">
            <strong className="font-semibold text-[#4E370D]">{title}:</strong>{' '}
            <span>{message}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Tutup pengumuman"
          className="shrink-0 rounded-full p-1 text-[#8C6821] transition hover:bg-[#C59B48]/15"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
