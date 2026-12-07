// Gentle ambient music synthesizer for Dearly builtin tracks (no external copyright files needed)
const MELODIES: Record<string, { notes: number[]; tempoMs: number; wave: OscillatorType }> = {
  'builtin/piano-rain': {
    notes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66],
    tempoMs: 750,
    wave: 'sine',
  },
  'builtin/golden-waltz': {
    notes: [293.66, 369.99, 440.0, 587.33, 440.0, 369.99],
    tempoMs: 650,
    wave: 'triangle',
  },
  'builtin/paper-boat': {
    notes: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63],
    tempoMs: 820,
    wave: 'sine',
  },
  'builtin/midnight-lullaby': {
    notes: [196.0, 246.94, 293.66, 369.99, 329.63, 246.94],
    tempoMs: 920,
    wave: 'sine',
  },
};

export class AmbientSynthPlayer {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private volume = 0.45;
  private isPlaying = false;

  start(trackKey: string, initialVolume = 0.45) {
    this.stop();
    const config = MELODIES[trackKey] ?? MELODIES['builtin/piano-rain'];
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.gainNode = this.ctx.createGain();
    this.volume = initialVolume;
    this.gainNode.gain.value = this.volume * 0.18;
    this.gainNode.connect(this.ctx.destination);
    this.isPlaying = true;
    this.step = 0;

    const playNote = () => {
      if (!this.ctx || !this.gainNode || !this.isPlaying) return;
      const freq = config.notes[this.step % config.notes.length];
      this.step += 1;

      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = config.wave;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      const now = this.ctx.currentTime;
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.7, now + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + config.tempoMs / 1000);

      osc.connect(noteGain);
      noteGain.connect(this.gainNode);
      osc.start(now);
      osc.stop(now + config.tempoMs / 1000 + 0.05);
    };

    playNote();
    this.timer = window.setInterval(playNote, config.tempoMs);
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(this.volume * 0.18, this.ctx.currentTime);
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.gainNode = null;
    }
  }
}
