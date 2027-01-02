import { Tune } from '@/lib/tune';

/*
 * Put a clip at src/assets/song/bairan.mp3 (or .m4a) and the demo plays that. Without one it plays Apple Music's own
 * 30-second preview. Either way it is fetched once and then played from memory.
 */
const [clipFile] = Object.values(import.meta.glob<string>('../assets/song/bairan.{mp3,m4a}', { eager: true, query: '?url', import: 'default' }));

/** The song on Soundrift's front page. */
export const SONG = {
  title: 'Bairan',
  artist: 'Banjaare',
  page: 'https://music.apple.com/in/album/bairan/6788749874?i=6788749876',
  preview:
    'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a6/a8/da/a6a8da54-ffd5-f8bc-a7a8-c85d7146c75a/mzaf_3302464939167936104.plus.aac.p.m4a',
  fromApple: !clipFile,
  /** Twelve bars of the preview that lead back into themselves, so it can go on for as long as anyone listens. */
  loop: [0.88, 21.5],
  /** Sixteen bars of our own clip, before it fades out. A clip of another length simply repeats whole. */
  clip: { length: 35.09, loop: [5.08, 32.54] },
  /** How loud each second of the preview is. A clip of our own is measured when it loads. */
  loud: [0.68, 0.89, 0.89, 0.93, 0.95, 0.95, 0.93, 0.97, 0.88, 0.92, 0.9, 0.95, 1, 0.95, 0.88, 0.9, 0.88, 0.92, 0.96, 1, 0.92, 0.89],
} as const;

let [from, to]: readonly number[] = SONG.loop;
let loud: readonly number[] = SONG.loud;
const SEAM = 0.05; // seconds blended where the end meets the beginning

/** Where in the clip you are after listening for this many seconds. */
const placeInSong = (heard: number) => (heard < to ? heard : from + ((heard - from) % (to - from)));
/** How loud the song is at that point, 0 to 1. */
export const loudness = (heard: number) => loud[Math.floor(placeInSong(heard))] ?? 0.9;

let file: Promise<ArrayBuffer | undefined> | undefined;
/** Called early, when someone reaches for the demo, so the song is there by the time they press Play. */
export const fetchSong = () =>
  (file ??= fetch(clipFile ?? SONG.preview, { signal: AbortSignal.timeout(9000) })
    .then((r) => (r.ok ? r.arrayBuffer() : undefined))
    .catch(() => undefined));

function measure(clip: AudioBuffer) {
  const wave = clip.getChannelData(0);
  const size = clip.sampleRate;
  const levels = Array.from({ length: Math.ceil(clip.duration) }, (_, s) => {
    let sum = 0;
    let n = 0;
    for (let i = s * size; i < Math.min(wave.length, (s + 1) * size); i += 8, n++) sum += wave[i] * wave[i];
    return Math.sqrt(sum / Math.max(1, n));
  });
  const top = Math.max(...levels) || 1;
  return levels.map((v) => v / top);
}

export class Song {
  // Made inside the click, because browsers only let sound start from one.
  private context = new AudioContext();
  private out = this.context.createGain();
  private meter = this.context.createAnalyser();
  private bins = new Uint8Array(1024);
  private usual = 0.6;
  private clip: AudioBuffer | undefined;
  private source: AudioBufferSourceNode | undefined;
  private own: Tune | undefined;

  constructor() {
    void this.context.resume();
    this.meter.fftSize = 2048;
    this.meter.smoothingTimeConstant = 0.5;
    this.out.connect(this.meter);
    this.meter.connect(this.context.destination);
  }

  /** False when the song can't be had. A tune made in the browser plays instead. */
  async load() {
    if (this.clip) return true;
    if (this.own) return false;
    try {
      const bytes = await fetchSong();
      if (!bytes) throw new Error('No preview');
      const clip = await this.context.decodeAudioData(bytes.slice(0));
      if (clipFile) {
        [from, to] = Math.abs(clip.duration - SONG.clip.length) < 0.1 ? SONG.clip.loop : [SEAM, clip.duration - 0.02];
        loud = measure(clip);
      }
      const seam = Math.round(SEAM * clip.sampleRate);
      const start = Math.round(from * clip.sampleRate);
      const end = Math.round(to * clip.sampleRate);
      for (let c = 0; c < clip.numberOfChannels; c++) {
        const wave = clip.getChannelData(c);
        for (let i = 0; i < seam; i++) {
          const t = i / seam;
          wave[end - seam + i] = wave[end - seam + i] * Math.sqrt(1 - t) + wave[start - seam + i] * Math.sqrt(t);
        }
      }
      this.clip = clip;
      return true;
    } catch {
      this.own = new Tune();
      return false;
    }
  }

  start(heard: number) {
    this.stop();
    if (!this.clip) {
      this.own?.start();
      return;
    }
    const now = this.context.currentTime;
    this.source = this.context.createBufferSource();
    this.source.buffer = this.clip;
    this.source.loop = true;
    this.source.loopStart = from;
    this.source.loopEnd = to;
    this.source.connect(this.out);
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setValueAtTime(0, now);
    this.out.gain.linearRampToValueAtTime(0.75, now + 0.12);
    this.source.start(now, placeInSong(heard));
  }

  stop() {
    this.own?.stop();
    if (!this.source) return;
    const now = this.context.currentTime;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, 0.03);
    this.source.stop(now + 0.15);
    this.source = undefined;
  }

  /** How hard the bass is hitting compared with a moment ago, 0 to 1. */
  level() {
    if (this.own) return this.own.level();
    this.meter.getByteFrequencyData(this.bins);
    let bass = 0;
    for (let i = 2; i < 8; i++) bass += this.bins[i] / 255 / 6;
    this.usual += (bass - this.usual) * 0.04;
    return Math.min(1, Math.max(0, 0.3 + (bass - this.usual) * 4.5));
  }

  close() {
    this.stop();
    this.own?.close();
    void this.context.close();
  }
}
