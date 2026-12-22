import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, Square, Upload } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface VoiceRecorderProps {
  maxSeconds: number;
  onRecorded: (blob: Blob, filename: string, durationSeconds: number) => Promise<void>;
  compact?: boolean;
  recordLabel?: string;
}

export function VoiceRecorder({
  maxSeconds,
  onRecorded,
  compact = false,
  recordLabel,
}: VoiceRecorderProps) {
  const { t } = useTranslation();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    };
  }, []);

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      startTimeRef.current = Date.now();
      setSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const duration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const blob = new Blob(chunksRef.current, { type: mimeType });
        await onRecorded(blob, `voice-note-${Date.now()}.webm`, duration);
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setSeconds(elapsed);
        if (elapsed >= maxSeconds) {
          stopRecording();
        }
      }, 500);
    } catch {
      setError('Izin mikrofon ditolak atau browser tidak mendukung rekaman suara.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      setError('Hanya file audio (MP3, WebM, OGG, WAV) yang diizinkan.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Ukuran file audio maksimal 15 MB.');
      return;
    }
    setError(null);
    await onRecorded(file, file.name, 0);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      {error && <p className="text-xs text-rose-600">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            className={`inline-flex items-center gap-1.5 rounded-full bg-[#8B2E46] font-semibold text-white hover:bg-[#6D2135] ${
              compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            {recordLabel || t('editor.recordVoice')}
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className={`inline-flex items-center gap-1.5 rounded-full bg-rose-600 font-semibold text-white animate-pulse ${
              compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'
            }`}
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            {t('editor.stopRecording')} ({formatDuration(seconds)} / {formatDuration(maxSeconds)})
          </button>
        )}

        {!compact && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DFD3C3] bg-white px-4 py-2 text-xs font-semibold text-[#2C1E21] hover:border-[#8B2E46]">
            <Upload className="h-3.5 w-3.5" />
            {t('editor.uploadAudio')}
            <input
              type="file"
              accept="audio/mpeg,audio/mp3,audio/webm,audio/ogg,audio/wav"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  );
}
