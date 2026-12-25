import { useEffect, useRef, useState } from 'react';
import type { DemoProps } from '@/lib/wires';

const lanes = [
  { name: 'Model A', ms: 420, text: 'Both requests can read a stock count of 1 before either one updates it.' },
  { name: 'Model B', ms: 388, text: 'A sale is a read and a write. If two sales interleave, both see the same item.' },
  { name: 'Model C', ms: 701, text: 'Checking the shelf and taking the item are two steps, and somebody can walk in between them.' },
];
const SERIAL = lanes.reduce((sum, l) => sum + l.ms, 0);
const PARALLEL = Math.max(...lanes.map((l) => l.ms));
const SLOWDOWN = 5;

type Mode = 'series' | 'parallel';
/** When each lane starts, and how far it got if it was unplugged. */
type Lane = { from: number; cut: number | null };

const ways = [
  { mode: 'series', label: 'one by one' },
  { mode: 'parallel', label: 'all at once' },
] as const;

const total = (mode: Mode) => (mode === 'series' ? SERIAL : PARALLEL);

export const ArenaDemo = ({ onTouch, onSignal }: DemoProps) => {
  const [mode, setMode] = useState<Mode>('series');
  const [time, setTime] = useState<number | null>(null);
  const [state, setState] = useState<Lane[]>([]);
  const [vote, setVote] = useState<number | null>(null);
  const [note, setNote] = useState<'none' | 'cut' | 'refused'>('none');
  const [tried, setTried] = useState<Mode[]>([]);
  const frame = useRef(0);
  const clock = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const run = (until: number) => {
    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const step = (now: number) => {
      clock.current = Math.min(until, clock.current + Math.max(0, now - last) / SLOWDOWN);
      last = now;
      setTime(clock.current);
      if (clock.current < until) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const send = (next: Mode) => {
    onTouch();
    onSignal({ print: undefined });
    let start = 0;
    setState(
      lanes.map((l) => {
        const from = next === 'series' ? start : 0;
        start += l.ms;
        return { from, cut: null };
      }),
    );
    setMode(next);
    setVote(null);
    setNote('none');
    setTried((t) => (t.includes(next) ? t : [...t, next]));
    clock.current = 0;
    setTime(0);
    run(total(next));
  };

  const progress = (i: number) => {
    const lane = state[i];
    if (time === null || !lane) return 0;
    return lane.cut ?? Math.max(0, Math.min(1, (time - lane.from) / lanes[i].ms));
  };
  const running = time !== null && time < total(mode);
  /** Both ways have been seen, so the clock can hold the two times side by side. */
  const compared = tried.length === 2 && !running && note !== 'cut';

  const act = (i: number) => {
    onTouch();
    if (state[i].cut !== null) {
      setState(state.map((l, k) => (k === i ? { from: clock.current, cut: null } : l)));
      setNote('none');
      run(Math.max(total(mode), clock.current + lanes[i].ms));
    } else if (progress(i) < 1) {
      setState(state.map((l, k) => (k === i ? { ...l, cut: progress(i) } : l)));
      setNote('cut');
    } else if (vote === null) {
      setVote(i);
      onSignal({ print: `${lanes[i].name.toUpperCase()}\u2002${lanes[i].ms} MS\u2002YOUR VOTE` });
    } else if (vote !== i) setNote('refused');
  };

  const message =
    note === 'refused'
      ? 'Nice try. One vote per prompt, and the database is the one saying no.'
      : note === 'cut'
        ? 'You unplugged one. The others carry on, and only that answer needs a retry.'
        : running
          ? 'Unplug one while it is still answering and see what happens to the rest.'
          : tried.length === 2
            ? 'All at once takes only as long as the slowest model. Both times are medians from the repository’s benchmark, shown slowed down.'
            : 'Slowed down so you can see it. Answers A and B are cut down from the project’s sample battle. C is my stand-in, because in the sample it never finishes.';

  return (
    <div className="arena">
      <div className="arena-top">
        <p className="ask">
          <strong>“Why can two requests oversell the last item in stock?”</strong> Ask three models, two ways.
        </p>
        <div className="buttons">
          <button type="button" className="btn" onClick={() => send('series')} disabled={running}>
            One after another
          </button>
          <button type="button" className="btn" onClick={() => send('parallel')} disabled={running}>
            All at once
          </button>
        </div>
      </div>

      <div className="arena-board">
        <span className="end end-in" data-wire="in-2" />
        <div className="split" aria-hidden="true">
          <svg viewBox="0 0 100 300" preserveAspectRatio="none">
            <path d="M0 150H20Q50 150 50 125V75Q50 50 80 50H100" />
            <path d="M0 150H100" />
            <path d="M0 150H20Q50 150 50 175V225Q50 250 80 250H100" />
          </svg>
        </div>
        <ol className="lanes">
          {lanes.map((lane, i) => {
            const p = progress(i);
            const cut = state[i]?.cut != null;
            const words = lane.text.split(' ');
            const label = cut ? 'Retry' : p < 1 ? 'Unplug' : vote === i ? 'Voted' : 'Vote';
            return (
              <li key={lane.name} className={cut ? 'is-cut' : undefined}>
                <p>
                  <b>{lane.name}</b> {words.slice(0, Math.round(words.length * p)).join(' ')}
                  {cut && ' …'}
                </p>
                <span className="track" aria-hidden="true">
                  <i style={{ transform: `scaleX(${p})` }} />
                </span>
                {(p > 0 || cut) && (
                  <button type="button" className={`vote${vote === i ? ' is-picked' : ''}`} onClick={() => act(i)}>
                    {label}
                    <span className="sr-only">: {lane.name}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {compared ? (
          <output className="clock is-pair">
            {ways.map((w) => (
              <span key={w.mode}>
                {total(w.mode).toLocaleString('en-IN')} <small>ms {w.label}</small>
              </span>
            ))}
          </output>
        ) : (
          <output className="clock">
            {Math.round(Math.min(time ?? 0, total(mode))).toLocaleString('en-IN')}
            <small>ms</small>
          </output>
        )}
        <span className="end end-out" data-wire="out-2" />
      </div>
      <p className="aside" aria-live="polite">
        {message}
      </p>
    </div>
  );
};
