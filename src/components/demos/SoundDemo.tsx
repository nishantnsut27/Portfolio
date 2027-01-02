import { useEffect, useRef, useState } from 'react';
import { SONG, Song, fetchSong, loudness } from '@/lib/song';
import { useReducedMotion, useWidth } from '@/lib/hooks';
import type { DemoProps } from '@/lib/wires';

const FULL = 16;
const DELIVERY_SECONDS = 0.65;
const HEIGHT = 154;
const MID = 90;

/** Where things sit along the wire, for a board this wide. */
const plan = (width: number) => {
  const small = width < 560;
  const router = small ? 6 : 26;
  const box = small ? 40 : 66;
  const speaker = width - (small ? 66 : 94);
  const cut = router + box + (small ? 18 : (speaker - router - box) * 0.13);
  // A resize can briefly leave less room than the two devices occupy.
  const pitch = Math.max(1, Math.min(46, (speaker - cut - (small ? 22 : 60)) / FULL));
  return { small, router, box, speaker, cut, pitch, bead: pitch * 0.72 };
};

const Pipe = ({ d, empty }: { d: string; empty?: boolean }) => (
  <>
    <path className="wire" d={d} />
    {empty && <path className="wire-empty" d={d} />}
  </>
);

const NOTE = 'Each bar holds one second of audio. Taller bars are louder.';

/** A bead is as tall as its second of the song is loud. The mix is loud throughout, so the difference is drawn larger than it is. */
const tall = (second: number) => Math.round(16 + 28 * Math.min(1, Math.max(0, (loudness(second) - 0.8) / 0.2)));

export const SoundDemo = ({ onSignal, onLevel }: DemoProps) => {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [playing, setPlaying] = useState(false);
  const [online, setOnline] = useState(true);
  const [capacity, setCapacity] = useState(FULL);
  const [saved, setSaved] = useState(FULL);
  const refilling = online && !playing && saved < capacity;
  const [state, setState] = useState<'idle' | 'loading' | 'song' | 'own' | 'error'>('idle');
  const song = useRef<Song | null>(null);
  const beads = useRef<(SVGRectElement | null)[]>([]);
  const cone = useRef<SVGCircleElement>(null);
  // Transfer progress stays intact across resizes and playback changes.
  // Each 1 is a fully received second. In-flight bars follow the saved ones.
  const queue = useRef<number[]>(Array(FULL).fill(1));
  const dispatchDelay = useRef(0);
  const played = useRef(0);
  /** Which second of the song the front bead is. */
  const second = useRef(0);
  const received = useRef(FULL);
  const reduced = useReducedMotion();
  const live = useRef({ playing, online, onSignal });
  live.current = { playing, online, onSignal };

  useEffect(
    () => () => {
      song.current?.close();
      song.current = null;
      onLevel(0);
    },
    [onLevel],
  );

  useEffect(() => {
    if (!width) return;
    const { speaker, router, box, pitch, bead } = plan(width);
    const seat = (i: number) => speaker - (i + 1 - (reduced ? 0 : played.current)) * pitch;
    let frame = 0;
    let last = performance.now();
    let swing = 0;

    const draw = (now: number) => {
      // The first frame's timestamp can predate the effect that requested it.
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = now;
      const { playing: on, online: connected } = live.current;
      const line = queue.current;

      if (on && line[0] === 1) {
        played.current += dt;
        if (played.current >= 1) {
          played.current -= 1;
          second.current += 1;
          line.shift();
        }
      }
      dispatchDelay.current -= dt;
      if (connected && line.length < capacity && dispatchDelay.current <= 0) {
        line.push(0);
        dispatchDelay.current = 0.16;
      }
      let available = 0;
      for (let i = 0; i < line.length; i++) {
        line[i] = Math.min(1, line[i] + dt / DELIVERY_SECONDS);
        if (line[i] === 1) available++;
      }
      if (on && !available) {
        song.current?.stop();
        played.current = 0;
        setPlaying(false);
      }

      beads.current.forEach((node, i) => {
        if (!node) return;
        const progress = line[i];
        const visible = progress !== undefined && (!reduced || progress === 1);
        node.style.display = visible ? '' : 'none';
        if (!visible) return;
        node.classList.toggle('in-transit', progress < 1);
        const size = tall(second.current + i);
        const start = router + box - bead;
        node.setAttribute('x', (start + (seat(i) - start) * progress).toFixed(1));
        node.setAttribute('y', String(MID - size / 2));
        node.setAttribute('height', String(size));
      });

      const level = on ? (song.current?.level() ?? 0) : 0;
      onLevel(level);
      const target = on ? 0.15 + level : 0;
      swing += (target - swing) * 0.3;
      if (!reduced) cone.current?.setAttribute('transform', `translate(${speaker + 34} ${MID}) scale(${(1 + swing * 0.42).toFixed(3)})`);

      if (available !== received.current) {
        received.current = available;
        setSaved(available);
        if (!available && !connected) {
          live.current.onSignal({ dryLoop: true, note: 'Playback stopped when the buffer ran out.' });
        }
      }
      const settled = !on && swing < 0.01 && (!connected || available === capacity);
      frame = settled ? 0 : requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [width, playing, online, reduced, onLevel, capacity]);

  // A hidden tab suspends animation frames while Web Audio can keep running.
  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      song.current?.stop();
      setPlaying(false);
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  const toggle = async () => {
    if (playing) {
      song.current?.stop();
      setPlaying(false);
      return;
    }
    if (state === 'loading' || received.current === 0) return;
    try {
      const player = (song.current ??= new Song());
      setState('loading');
      const real = await player.load();
      if (song.current !== player) return;
      setState(real ? 'song' : 'own');
      if (document.hidden) return;
      player.start(second.current + played.current);
      setPlaying(true);
    } catch {
      song.current?.close();
      song.current = null;
      setState('error');
    }
  };

  const resizeBuffer = (n: number) => {
    queue.current.length = Math.min(queue.current.length, n);
    received.current = Math.min(n, received.current);
    setSaved(received.current);
    setCapacity(n);
  };

  const toggleNetwork = () => {
    // A dropped transfer cannot be recovered by toggling the network back on.
    if (online) queue.current.length = received.current;
    dispatchDelay.current = 0;
    onSignal({ dryFeed: online, dryLoop: online && !received.current, note: online ? undefined : NOTE });
    setOnline(!online);
  };

  const { small, router, box, speaker, cut, bead } = plan(width || 900);

  return (
    <div className="sound" onPointerEnter={() => void fetchSong()} onFocus={() => void fetchSong()}>
      <div className="demo-row">
        <p className="ask">Choose a buffer size, start the song and cut the network.</p>
        <div className="demo-options" role="group" aria-label="Buffer capacity in seconds">
          {[4, 8, FULL].map(n => (
            <button type="button" key={n} disabled={!online} aria-pressed={n === capacity} onClick={() => resizeBuffer(n)}>{n} s</button>
          ))}
        </div>
      </div>
      <div className={`sound-board${width ? '' : ' is-unmeasured'}`} ref={ref} data-online={online}>
        <svg width={width} height={HEIGHT} aria-hidden="true">
          {online ? (
            <Pipe d={`M0 ${MID}H${speaker + 4}`} />
          ) : (
            <>
              <Pipe empty d={`M0 ${MID}H${cut - 14}q10 0 14 16`} />
              <Pipe empty={!saved} d={`M${cut + 12} ${MID - 16}q4 16 14 16H${speaker + 4}`} />
            </>
          )}
          <Pipe empty={!online && !saved} d={`M${speaker + 60} ${MID}H${width}`} />
          <g className="router">
            <path d={`M${router + box * 0.22} ${MID - 20}v-26M${router + box * 0.78} ${MID - 20}v-26`} />
            <rect x={router} y={MID - 20} width={box} height={40} rx={4} />
            <circle cx={router + box - 12} cy={MID} r={4} className={online ? 'is-on' : undefined} />
          </g>
          {Array.from({ length: FULL }, (_, i) => (
            <rect
              key={i}
              ref={(node) => {
                beads.current[i] = node;
              }}
              className="bead"
              x={speaker - (i + 1) * plan(width || 900).pitch}
              y={MID - tall(i) / 2}
              width={bead}
              height={tall(i)}
              rx={Math.min(5, bead / 2)}
            />
          ))}
          <g className="speaker">
            <rect x={speaker} y={MID - 52} width={small ? 62 : 68} height={104} rx={5} />
            <circle cx={speaker + 34} cy={MID - 34} r={6} />
            <circle ref={cone} r={22} transform={`translate(${speaker + 34} ${MID})`} />
          </g>
        </svg>
        <div className="audio-readout">
          <span>{refilling ? 'Refilling' : online ? 'Online' : 'Offline'}</span>
          <strong>{saved} / {capacity} s saved</strong>
          <span>{playing ? 'Playing' : 'Silent'}</span>
        </div>
      </div>
      <div className="buttons">
        <button
          type="button"
          className="action action-primary"
          onClick={() => void toggle()}
          disabled={state === 'loading' || (!playing && saved === 0)}
        >
          {playing ? 'Stop audio' : 'Start audio demo'}
        </button>
        <button
          type="button"
          className="action action-secondary"
          onClick={toggleNetwork}
        >
          {online ? 'Cut the network' : 'Reconnect'}
        </button>
        <p className="sound-state" role="status">
          {state === 'error' ? 'Audio could not start. Check browser audio permissions and try again.'
            : state === 'loading'
            ? 'Getting the song.'
            : refilling
              ? 'Refilling the buffer. Only delivered bars count.'
              : online
                ? playing ? 'New audio replaces each second you hear.' : 'Buffer full.'
                : saved > 0
                  ? `Offline${playing ? '. Playing from the buffer.' : '. You can still start the demo.'}`
                  : 'Reconnect to refill the buffer.'}
        </p>
      </div>
      <p className="aside">
        {state === 'own' ? (
          'The song wouldn’t load, so this is a small tune of my own instead.'
        ) : (
          <>
            <a className="link" href={SONG.page} target="_blank" rel="noreferrer">
              {SONG.title} by {SONG.artist}
            </a>
            {SONG.fromApple && ', a preview from Apple Music'}.
          </>
        )}
      </p>
    </div>
  );
};
