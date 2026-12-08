import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface QrCodeModalProps {
  open: boolean;
  onClose: () => void;
  url: string;
  title: string;
  recipientName?: string;
}

export function QrCodeModal({
  open,
  onClose,
  url,
  title,
  recipientName,
}: QrCodeModalProps) {
  const { i18n } = useTranslation();
  const isEn = i18n.language === 'en';
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !url) return;
    let active = true;
    QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      color: {
        dark: '#3B051E',
        light: '#FFFDF8',
      },
      errorCorrectionLevel: 'M',
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [open, url]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = () => {
    if (!dataUrl) return;
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'surat';
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `dearly-qr-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(isEn ? 'Copy letter link:' : 'Salin tautan surat:', url);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-3xl border border-[#E5D7C6] bg-[#FFFDF8] p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#6E5D60] hover:bg-black/5 hover:text-[#2C1E21]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#8B2E46]/10 text-[#8B2E46]">
          <QrCode className="h-5 w-5" />
        </div>

        <h3 className="font-serif text-lg font-bold text-[#2C1E21]">
          {isEn ? 'Letter QR Code' : 'QR Code Surat'}
        </h3>
        <p className="mt-0.5 text-xs text-[#6E5D60]">
          {isEn
            ? 'Print on a greeting card, gift tag, or bouquet'
            : 'Cocok dicetak di kartu ucapan, kado, atau buket bunga'}
        </p>

        <div className="mt-4 rounded-2xl border border-[#E5D7C6] bg-white p-4 shadow-xs">
          {recipientName && (
            <p className="font-['Caveat'] text-xl text-[#8B2E46]">
              {isEn ? 'For' : 'Untuk'} {recipientName}
            </p>
          )}
          <p className="truncate font-serif text-sm font-semibold text-[#2C1E21]">{title}</p>

          <div className="mt-3 flex items-center justify-center">
            {dataUrl ? (
              <img
                src={dataUrl}
                alt={`QR Code ${title}`}
                className="h-52 w-52 rounded-xl border border-[#EFE8DC]"
              />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center rounded-xl bg-[#FAF6F0] text-xs text-[#6E5D60]">
                {isEn ? 'Generating QR...' : 'Membuat QR...'}
              </div>
            )}
          </div>
          <p className="mt-2 text-[10px] tracking-widest uppercase text-[#8C7A7D]">
            Dearly · Scan to open
          </p>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={!dataUrl}
            onClick={handleDownload}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#8B2E46] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#6D2135] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {isEn ? 'Download PNG' : 'Unduh PNG'}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#DFD3C3] bg-white px-4 py-2.5 text-xs font-semibold text-[#2C1E21] hover:border-[#8B2E46]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                {isEn ? 'Copied' : 'Tersalin'}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                {isEn ? 'Copy' : 'Salin'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
