import { useEffect, useRef, useState } from 'react';
import { SONG, Song, fetchSong, loudness } from '@/lib/song';
import { useReducedMotion, useWidth } from '@/lib/hooks';
import type { DemoProps } from '@/lib/wires';

const FULL = 16;
const HEIGHT = 200;
const MID = 118;

/** Where things sit along the wire, for a board this wide. */
const plan = (width: number) => {
  const small = width < 560;
  const router = small ? 16 : 34;
  const box = small ? 40 : 66;
  const speaker = width - (small ? 66 : 112);
  const cut = router + box + (small ? 18 : (speaker - router - box) * 0.13);
  const pitch = Math.min(34, (speaker - cut - (small ? 22 : 60)) / FULL);
  return { small, router, box, speaker, cut, pitch, bead: pitch * 0.72 };
};

const Pipe = ({ d, empty }: { d: string; empty?: boolean }) => (
  <>
    <path className="wire" d={d} />
    {empty && <path className="wire-empty" d={d} />}
  </>
);

const NOTE = 'this side only needs the beads';

/** A bead is as tall as its second of the song is loud. The mix is loud throughout, so the difference is drawn larger than it is. */
const tall = (second: number) => Math.round(16 + 28 * Math.min(1, Math.max(0, (loudness(second) - 0.8) / 0.2)));

export const SoundDemo = ({ onTouch, onSignal, beat }: DemoProps) => {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [playing, setPlaying] = useState(false);
  const [online, setOnline] = useState(true);
  const [saved, setSaved] = useState(FULL);
  const [state, setState] = useState<'idle' | 'loading' | 'song' | 'own'>('idle');
  const song = useRef<Song | null>(null);
  const beads = useRef<(SVGRectElement | null)[]>([]);
  const cone = useRef<SVGCircleElement>(null);
  /** Position of each saved second, front of the queue first. */
  const queue = useRef<number[]>([]);
  const played = useRef(0);
  /** Which second of the song the front bead is. */
  const second = useRef(0);
  /** Beads on screen at the last count, or -1 before the first. */
  const shown = useRef(-1);
  const reduced = useReducedMotion();
  const live = useRef({ playing, online, onSignal });
  live.current = { playing, online, onSignal };

  useEffect(
    () => () => {
      song.current?.close();
      song.current = null;
      beat.current = 0;
    },
    [beat],
  );

  useEffect(() => {
    if (!width) return;
    const { speaker, router, box, cut, pitch, bead } = plan(width);
    const seat = (i: number) => speaker - (i + 1 - played.current) * pitch;
    // Keep the count through a resize, but seat every bead for the new width.
    const count = shown.current < 0 ? FULL : queue.current.length;
    queue.current = Array.from({ length: count }, (_, i) => seat(i));
    let frame = 0;
    let last = performance.now();
    let wait = 0;
    let swing = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { playing: on, online: connected } = live.current;
      const line = queue.current;

      if (on && line.length) {
        played.current += dt;
        if (played.current >= 1) {
          played.current -= 1;
          second.current += 1;
          line.shift();
        }
      }
      wait -= dt;
      if (connected && line.length < FULL && wait <= 0) {
        line.push(router + box - bead);
        wait = 0.16;
      }
      // Seconds that had not crossed the gap yet are lost with the connection.
      if (!connected) while (line.length && line[line.length - 1] < cut + 20) line.pop();
      if (on && !line.length && !connected) {
        song.current?.stop();
        played.current = 0;
        setPlaying(false);
      }

      let moving = false;
      line.forEach((x, i) => {
        const goal = seat(i);
        const next = x < goal ? Math.min(goal, x + dt * Math.max(420, width * 0.7)) : goal;
        if (Math.abs(next - x) > 0.05) moving = true;
        line[i] = next;
      });
      beads.current.forEach((node, i) => {
        if (!node) return;
        node.style.display = i < line.length ? '' : 'none';
        if (i >= line.length) return;
        const size = tall(second.current + i);
        node.setAttribute('x', line[i].toFixed(1));
        node.setAttribute('y', String(MID - size / 2));
        node.setAttribute('height', String(size));
      });

      const level = on ? (song.current?.level() ?? 0) : 0;
      beat.current = level;
      const target = on ? 0.15 + level : 0;
      swing += (target - swing) * 0.3;
      if (!reduced) cone.current?.setAttribute('transform', `translate(${speaker + 34} ${MID}) scale(${(1 + swing * 0.42).toFixed(3)})`);

      if (line.length !== shown.current) {
        if (!shown.current !== !line.length) {
          const dry = !connected && !line.length;
          live.current.onSignal({ dryLoop: dry, note: dry ? 'no beads left, so this side is empty too' : NOTE });
        }
        shown.current = line.length;
        setSaved(line.length);
      }
      const settled = !on && !moving && swing < 0.01 && (!connected || line.length === FULL);
      frame = settled ? 0 : requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [width, playing, online, reduced, beat]);

  const toggle = async () => {
    onTouch();
    if (playing) {
      song.current?.stop();
      setPlaying(false);
      return;
    }
    if (state === 'loading' || (!online && !queue.current.length)) return;
    const player = (song.current ??= new Song());
    if (state === 'idle') setState('loading');
    const real = await player.load();
    if (song.current !== player) return;
    setState(real ? 'song' : 'own');
    player.start(second.current + played.current);
    setPlaying(true);
  };

  const { small, router, box, speaker, cut, bead } = plan(width || 900);

  return (
    <div className="sound" onPointerEnter={() => void fetchSong()} onFocus={() => void fetchSong()}>
      <p className="ask">
        <strong>Press Play, then cut the network.</strong> Every bead is one second of the song, already saved on your device and as tall as that
        second is loud. The music runs on beads, not on the network.
      </p>
      <div className={`sound-board${width ? '' : ' is-unmeasured'}`} ref={ref}>
        <span className="end end-in" data-wire="in-3" />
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
        <span className="pen" style={{ left: router, top: 34 }}>
          {small ? 'internet' : 'the internet'}
        </span>
        <span className="pen" style={small ? { left: cut + 24, top: 158 } : { right: width - speaker + 14, top: 66 }}>
          {saved ? `${saved} s ${small ? 'saved' : `of ${SONG.title}, saved on your device`}` : 'nothing left'}
        </span>
        <span className="pen pen-right" style={{ right: 0, top: 34 }}>
          {small ? 'you hear' : 'what you hear'}
        </span>
        <span className="end end-out" data-wire="out-3" />
      </div>
      <div className="buttons">
        <button
          type="button"
          className="btn btn-solid"
          onClick={() => void toggle()}
          disabled={!playing && !online && saved === 0}
        >
          {playing ? 'Stop' : `Play ${SONG.title}`}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            onTouch();
            onSignal({ dryFeed: online });
            setOnline(!online);
          }}
        >
          {online ? 'Cut the network' : 'Reconnect'}
        </button>
        <p className="sound-state" role="status">
          {state === 'loading'
            ? 'Getting the song.'
            : online
            ? playing
              ? 'Playing. New beads arrive as old ones are used up.'
              : 'Connected.'
            : saved > 0
              ? `No network${playing ? ', and the song is still playing.' : '. Press Play, it still works.'}`
              : 'Out of beads. Reconnect and they fill up again.'}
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
