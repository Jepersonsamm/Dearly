import { useTranslation } from 'react-i18next';
import { LetterStatus } from '@/types';

const STATUS_STYLES: Record<LetterStatus, string> = {
  draft: 'bg-stone-100 text-stone-700 border-stone-200',
  scheduled: 'bg-amber-50 text-amber-800 border-amber-200',
  published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  expired: 'bg-orange-50 text-orange-800 border-orange-200',
  archived: 'bg-slate-100 text-slate-600 border-slate-200',
  disabled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function StatusBadge({ status }: { status: LetterStatus }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {t(`letters.status.${status}`)}
    </span>
  );
}
