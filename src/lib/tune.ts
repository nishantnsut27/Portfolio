/** A short original loop, synthesised in the browser so there is no audio file to load. */
const NOTES = [0, 7, 12, 16, 14, 12, 7, 4, 5, 9, 12, 17, 16, 12, 9, 7];
const BASS = [0, 0, 5, 5];
const STEP = 0.21;
const ROOT = 220;

export class Tune {
  private context = new AudioContext();
  private out = this.context.createGain();
  private meter = this.context.createAnalyser();
  private samples = new Uint8Array(256);
  private step = 0;
  private next = 0;
  private timer = 0;

  constructor() {
    this.meter.fftSize = 512;
    this.out.gain.value = 0.5;
    this.out.connect(this.meter);
    this.meter.connect(this.context.destination);
  }

  private pluck(semitone: number, when: number, length: number, level: number, shape: OscillatorType) {
    const tone = this.context.createOscillator();
    const gain = this.context.createGain();
    tone.type = shape;
    tone.frequency.value = ROOT * 2 ** (semitone / 12);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(level, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + length);
    tone.connect(gain).connect(this.out);
    tone.start(when);
    tone.stop(when + length + 0.02);
  }

  start() {
    void this.context.resume();
    this.next = this.context.currentTime + 0.06;
    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      while (this.next < this.context.currentTime + 0.12) {
        this.pluck(NOTES[this.step % NOTES.length], this.next, 0.5, 0.26, 'triangle');
        if (this.step % 4 === 0) this.pluck(BASS[(this.step / 4) % BASS.length] - 12, this.next, 0.8, 0.3, 'sine');
        this.step += 1;
        this.next += STEP;
      }
    }, 30);
  }

  stop() {
    window.clearInterval(this.timer);
  }

  /** Loudness right now, 0 to 1. */
  level() {
    this.meter.getByteTimeDomainData(this.samples);
    let peak = 0;
    for (const s of this.samples) peak = Math.max(peak, Math.abs(s - 128));
    return Math.min(1, peak / 70);
  }

  close() {
    this.stop();
    void this.context.close();
  }
}
