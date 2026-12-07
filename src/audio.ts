// Web Audio API Solo Acoustic Piano Synthesizer for "생일 축하합니다" (Happy Birthday - Korean Arrangement)
// 100% self-contained in-browser piano synthesis with warm felt-hammer dynamics and 3/4 waltz accompaniment

interface PianoNoteEvent {
  beat: number;
  freq: number;
  dur: number;
  velocity: number;
  isMelody?: boolean;
}

const BEAT_SEC = 0.56; // ~107 BPM gentle, expressive piano waltz
const LOOP_BEATS = 27;

// Right-hand piano melody (Korean "생일 축하합니다" rhythmic phrasing: C-B-B / D-C-C / C-C endings)
const MELODY_NOTES: PianoNoteEvent[] = [
  // Phrase 1: 생일 축하합니다
  { beat: 0.0, freq: 392.00, dur: 0.48, velocity: 0.72, isMelody: true }, // G4
  { beat: 0.5, freq: 392.00, dur: 0.48, velocity: 0.78, isMelody: true }, // G4
  { beat: 1.0, freq: 440.00, dur: 0.96, velocity: 0.88, isMelody: true }, // A4
  { beat: 2.0, freq: 392.00, dur: 0.96, velocity: 0.82, isMelody: true }, // G4
  { beat: 3.0, freq: 523.25, dur: 0.98, velocity: 0.90, isMelody: true }, // C5
  { beat: 4.0, freq: 493.88, dur: 0.98, velocity: 0.84, isMelody: true }, // B4
  { beat: 5.0, freq: 493.88, dur: 1.05, velocity: 0.78, isMelody: true }, // B4

  // Phrase 2: 생일 축하합니다
  { beat: 6.0, freq: 392.00, dur: 0.48, velocity: 0.72, isMelody: true }, // G4
  { beat: 6.5, freq: 392.00, dur: 0.48, velocity: 0.78, isMelody: true }, // G4
  { beat: 7.0, freq: 440.00, dur: 0.96, velocity: 0.88, isMelody: true }, // A4
  { beat: 8.0, freq: 392.00, dur: 0.96, velocity: 0.82, isMelody: true }, // G4
  { beat: 9.0, freq: 587.33, dur: 0.98, velocity: 0.92, isMelody: true }, // D5
  { beat: 10.0, freq: 523.25, dur: 0.98, velocity: 0.86, isMelody: true }, // C5
  { beat: 11.0, freq: 523.25, dur: 1.05, velocity: 0.78, isMelody: true }, // C5

  // Phrase 3: 사랑하는 티아야
  { beat: 12.0, freq: 392.00, dur: 0.48, velocity: 0.74, isMelody: true }, // G4
  { beat: 12.5, freq: 392.00, dur: 0.48, velocity: 0.80, isMelody: true }, // G4
  { beat: 13.0, freq: 783.99, dur: 1.02, velocity: 0.94, isMelody: true }, // G5
  { beat: 14.0, freq: 659.25, dur: 0.98, velocity: 0.88, isMelody: true }, // E5
  { beat: 15.0, freq: 523.25, dur: 0.98, velocity: 0.84, isMelody: true }, // C5
  { beat: 16.0, freq: 493.88, dur: 0.98, velocity: 0.82, isMelody: true }, // B4
  { beat: 17.0, freq: 440.00, dur: 1.05, velocity: 0.80, isMelody: true }, // A4

  // Phrase 4: 생일 축하합니다
  { beat: 18.0, freq: 698.46, dur: 0.48, velocity: 0.84, isMelody: true }, // F5
  { beat: 18.5, freq: 698.46, dur: 0.48, velocity: 0.88, isMelody: true }, // F5
  { beat: 19.0, freq: 659.25, dur: 0.98, velocity: 0.90, isMelody: true }, // E5
  { beat: 20.0, freq: 523.25, dur: 0.98, velocity: 0.84, isMelody: true }, // C5
  { beat: 21.0, freq: 587.33, dur: 0.98, velocity: 0.88, isMelody: true }, // D5
  { beat: 22.0, freq: 523.25, dur: 0.74, velocity: 0.85, isMelody: true }, // C5
  { beat: 22.75, freq: 523.25, dur: 2.8, velocity: 0.82, isMelody: true }, // C5 (warm sustain)
];

// Left-hand 3/4 waltz piano accompaniment + gentle turnaround
const ACCOMPANIMENT_NOTES: PianoNoteEvent[] = [
  // Bar 1: C major
  { beat: 1.0, freq: 130.81, dur: 2.8, velocity: 0.56 }, // C3
  { beat: 1.05, freq: 196.00, dur: 1.4, velocity: 0.36 }, // G3
  { beat: 2.0, freq: 261.63, dur: 1.1, velocity: 0.40 }, // C4
  { beat: 2.04, freq: 329.63, dur: 1.1, velocity: 0.36 }, // E4
  { beat: 3.0, freq: 261.63, dur: 1.0, velocity: 0.36 }, // C4
  { beat: 3.04, freq: 329.63, dur: 1.0, velocity: 0.34 }, // E4

  // Bar 2: G7
  { beat: 4.0, freq: 98.00, dur: 2.8, velocity: 0.54 }, // G2
  { beat: 4.05, freq: 196.00, dur: 1.4, velocity: 0.34 }, // G3
  { beat: 5.0, freq: 246.94, dur: 1.1, velocity: 0.38 }, // B3
  { beat: 5.04, freq: 293.66, dur: 1.1, velocity: 0.35 }, // D4
  { beat: 6.0, freq: 246.94, dur: 1.0, velocity: 0.34 }, // B3
  { beat: 6.04, freq: 349.23, dur: 1.0, velocity: 0.32 }, // F4

  // Bar 3: G7
  { beat: 7.0, freq: 98.00, dur: 2.8, velocity: 0.54 }, // G2
  { beat: 7.05, freq: 174.61, dur: 1.4, velocity: 0.34 }, // F3
  { beat: 8.0, freq: 246.94, dur: 1.1, velocity: 0.38 }, // B3
  { beat: 8.04, freq: 293.66, dur: 1.1, velocity: 0.35 }, // D4
  { beat: 9.0, freq: 246.94, dur: 1.0, velocity: 0.35 }, // B3
  { beat: 9.04, freq: 349.23, dur: 1.0, velocity: 0.33 }, // F4

  // Bar 4: C major
  { beat: 10.0, freq: 130.81, dur: 2.8, velocity: 0.56 }, // C3
  { beat: 10.05, freq: 196.00, dur: 1.4, velocity: 0.36 }, // G3
  { beat: 11.0, freq: 261.63, dur: 1.1, velocity: 0.38 }, // C4
  { beat: 11.04, freq: 329.63, dur: 1.1, velocity: 0.35 }, // E4
  { beat: 12.0, freq: 261.63, dur: 1.0, velocity: 0.35 }, // C4
  { beat: 12.04, freq: 329.63, dur: 1.0, velocity: 0.33 }, // E4

  // Bar 5: C -> C7
  { beat: 13.0, freq: 130.81, dur: 2.8, velocity: 0.58 }, // C3
  { beat: 13.06, freq: 196.00, dur: 1.6, velocity: 0.38 }, // G3
  { beat: 14.0, freq: 233.08, dur: 1.1, velocity: 0.38 }, // Bb3
  { beat: 14.04, freq: 329.63, dur: 1.1, velocity: 0.36 }, // E4
  { beat: 15.0, freq: 233.08, dur: 1.0, velocity: 0.35 }, // Bb3
  { beat: 15.04, freq: 329.63, dur: 1.0, velocity: 0.34 }, // E4

  // Bar 6: Em7 -> Fmaj7
  { beat: 16.0, freq: 164.81, dur: 1.2, velocity: 0.52 }, // E3
  { beat: 16.05, freq: 246.94, dur: 1.1, velocity: 0.36 }, // B3
  { beat: 17.0, freq: 174.61, dur: 2.0, velocity: 0.56 }, // F3
  { beat: 17.05, freq: 220.00, dur: 1.4, velocity: 0.38 }, // A3
  { beat: 18.0, freq: 261.63, dur: 1.0, velocity: 0.38 }, // C4
  { beat: 18.04, freq: 329.63, dur: 1.0, velocity: 0.34 }, // E4

  // Bar 7: C/G -> G7
  { beat: 19.0, freq: 98.00, dur: 2.0, velocity: 0.56 }, // G2
  { beat: 19.05, freq: 261.63, dur: 1.5, velocity: 0.38 }, // C4
  { beat: 20.0, freq: 196.00, dur: 1.1, velocity: 0.38 }, // G3
  { beat: 20.04, freq: 329.63, dur: 1.1, velocity: 0.36 }, // E4
  { beat: 21.0, freq: 98.00, dur: 1.3, velocity: 0.54 }, // G2
  { beat: 21.05, freq: 246.94, dur: 1.1, velocity: 0.38 }, // B3
  { beat: 21.09, freq: 349.23, dur: 1.1, velocity: 0.34 }, // F4

  // Bar 8-9: Cmaj7 resolution + gentle turnaround arpeggio
  { beat: 22.0, freq: 130.81, dur: 3.4, velocity: 0.58 }, // C3
  { beat: 22.05, freq: 196.00, dur: 3.0, velocity: 0.38 }, // G3
  { beat: 22.10, freq: 329.63, dur: 2.8, velocity: 0.38 }, // E4
  { beat: 23.0, freq: 392.00, dur: 2.0, velocity: 0.36 }, // G4
  { beat: 24.5, freq: 329.63, dur: 1.5, velocity: 0.34 }, // E4
  { beat: 25.25, freq: 98.00, dur: 1.7, velocity: 0.42 }, // G2
  { beat: 25.32, freq: 293.66, dur: 1.5, velocity: 0.34 }, // D4
  { beat: 26.0, freq: 349.23, dur: 1.1, velocity: 0.32 }, // F4
];

const ALL_PIANO_EVENTS: PianoNoteEvent[] = [...MELODY_NOTES, ...ACCOMPANIMENT_NOTES].sort(
  (a, b) => a.beat - b.beat
);

class PianoBirthdayBgmEngine {
  private ctx: AudioContext | null = null;
  private busNode: AudioNode | null = null;
  private masterGain: GainNode | null = null;
  private pianoWave: PeriodicWave | null = null;
  private isPlaying = false;
  private schedulerTimer: number | null = null;
  private loopStartTime = 0;
  private nextEventIdx = 0;

  public init() {
    if (this.ctx) return;
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    this.ctx = new AudioContextClass();

    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-15, this.ctx.currentTime);
    compressor.knee.setValueAtTime(16, this.ctx.currentTime);
    compressor.ratio.setValueAtTime(3.2, this.ctx.currentTime);
    compressor.attack.setValueAtTime(0.008, this.ctx.currentTime);
    compressor.release.setValueAtTime(0.22, this.ctx.currentTime);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.45, this.ctx.currentTime);

    compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    this.busNode = compressor;

    // Acoustic piano harmonic profile (warm fundamental + overtones)
    const harmonics = [0, 1.0, 0.44, 0.24, 0.13, 0.075, 0.04, 0.02, 0.01];
    const real = new Float32Array(harmonics.length);
    const imag = new Float32Array(harmonics.length);
    for (let n = 1; n < harmonics.length; n++) {
      imag[n] = harmonics[n];
    }
    this.pianoWave = this.ctx.createPeriodicWave(real, imag);
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public start() {
    this.init();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.isPlaying) return;

    this.isPlaying = true;
    // Slight 0.34s lead-in so celebratory chime blends smoothly into the first piano pickup
    this.loopStartTime = this.ctx.currentTime + 0.34;
    this.nextEventIdx = 0;

    this.scheduleAhead();
    this.schedulerTimer = window.setInterval(() => {
      this.scheduleAhead();
    }, 120);
  }

  public stop() {
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  // Soft ascending piano arpeggio chime on celebratory unlock / cake wish
  public playWishChime() {
    this.init();
    if (!this.ctx || !this.busNode) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, idx) => {
      this.playPianoNote(freq, now + idx * 0.06, 1.25, 0.55, true);
    });
  }

  private scheduleAhead() {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const horizon = now + 0.45;
    const loopDurSec = LOOP_BEATS * BEAT_SEC;

    // Prevent catch-up note bursts if the browser tab was backgrounded
    if (this.loopStartTime + loopDurSec < now - 0.15) {
      this.loopStartTime = now + 0.06;
      this.nextEventIdx = 0;
    }

    while (true) {
      if (this.nextEventIdx >= ALL_PIANO_EVENTS.length) {
        if (this.loopStartTime + loopDurSec > horizon) {
          break;
        }
        this.loopStartTime += loopDurSec;
        this.nextEventIdx = 0;
      }

      const ev = ALL_PIANO_EVENTS[this.nextEventIdx];
      const eventTime = this.loopStartTime + ev.beat * BEAT_SEC;
      if (eventTime > horizon) {
        break;
      }

      if (eventTime >= now - 0.03) {
        this.playPianoNote(
          ev.freq,
          Math.max(now, eventTime),
          ev.dur * BEAT_SEC,
          ev.velocity,
          Boolean(ev.isMelody)
        );
      }
      this.nextEventIdx++;
    }
  }

  private playPianoNote(
    freq: number,
    startTime: number,
    durSec: number,
    velocity: number,
    isMelody: boolean
  ) {
    if (!this.ctx || !this.busNode || !this.pianoWave) return;

    const totalDecay = Math.max(0.85, durSec * 1.45);
    const peakGain = (isMelody ? 0.165 : 0.11) * velocity;

    // Primary piano string oscillator
    const oscA = this.ctx.createOscillator();
    oscA.setPeriodicWave(this.pianoWave);
    oscA.frequency.setValueAtTime(freq, startTime);

    // Subtle unison string detune for warm acoustic piano chorus on melody/mid notes
    const oscB = this.ctx.createOscillator();
    oscB.setPeriodicWave(this.pianoWave);
    oscB.frequency.setValueAtTime(freq * 1.0011, startTime);

    const mixA = this.ctx.createGain();
    const mixB = this.ctx.createGain();
    mixA.gain.setValueAtTime(0.62, startTime);
    mixB.gain.setValueAtTime(0.38, startTime);

    // Dynamic hammer-strike brightness filter decaying into warm wooden body tone
    const toneFilter = this.ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    const attackCutoff = Math.min(4600, freq * (isMelody ? 6.8 : 4.2));
    const sustainCutoff = Math.min(1800, Math.max(360, freq * 2.1));
    toneFilter.frequency.setValueAtTime(attackCutoff, startTime);
    toneFilter.frequency.exponentialRampToValueAtTime(
      sustainCutoff,
      startTime + Math.min(0.85, totalDecay * 0.55)
    );

    // Piano hammer strike -> swift initial transient drop -> singing sustain decay
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.52, startTime + 0.13);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDecay);

    oscA.connect(mixA);
    oscB.connect(mixB);
    mixA.connect(toneFilter);
    mixB.connect(toneFilter);
    toneFilter.connect(env);
    env.connect(this.busNode);

    oscA.start(startTime);
    oscB.start(startTime);
    oscA.stop(startTime + totalDecay + 0.06);
    oscB.stop(startTime + totalDecay + 0.06);
  }
}

export const koreanBirthdayBgm = new PianoBirthdayBgmEngine();
export const lofiBgm = koreanBirthdayBgm;
