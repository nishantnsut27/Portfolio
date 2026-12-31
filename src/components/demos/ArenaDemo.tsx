import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/lib/hooks';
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
  { mode: 'series', label: 'one by one', action: 'One after another' },
  { mode: 'parallel', label: 'all at once', action: 'All at once' },
] as const;

const total = (mode: Mode) => (mode === 'series' ? SERIAL : PARALLEL);
const finishTime = (state: Lane[]) => Math.max(...state.map((lane, i) => lane.from + lanes[i].ms));
const lastConnected = (state: Lane[]) => Math.max(...state.map((lane, i) => lane.cut === null ? lane.from + lanes[i].ms : 0));

export const ArenaDemo = ({ onSignal }: DemoProps) => {
  const [mode, setMode] = useState<Mode>('series');
  const [time, setTime] = useState<number | null>(null);
  const [state, setState] = useState<Lane[]>([]);
  const [vote, setVote] = useState<number | null>(null);
  const [tried, setTried] = useState<Mode[]>([]);
  const [interrupted, setInterrupted] = useState(false);
  const reduced = useReducedMotion();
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
    setInterrupted(false);
    onSignal({ note: next === 'series' ? 'Each model waits for the previous answer.' : 'All three models start together.' });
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
    clock.current = 0;
    setTime(0);
    run(total(next));
  };

  const progress = (i: number) => {
    const lane = state[i];
    if (time === null || !lane) return 0;
    if (lane.cut !== null) return lane.cut;
    if (time >= lane.from + lanes[i].ms) return 1;
    return Math.max(0, (time - lane.from) / lanes[i].ms);
  };
  const disconnected = state.some(lane => lane.cut !== null);
  const running = time !== null && !(mode === 'series' && disconnected) && time < lastConnected(state);
  const finished = time !== null && !running && !disconnected;
  const complete = finished && !interrupted;
  const compared = complete && tried.length === ways.length;
  useEffect(() => {
    if (!complete) return;
    if (!tried.includes(mode)) setTried([...tried, mode]);
    if (vote === null) onSignal({ note: compared
      ? 'Parallel requests saved ' + (SERIAL - PARALLEL) + ' ms in this race.'
      : 'Try the other mode to compare both times.' });
  }, [complete, compared, mode, tried, vote, onSignal]);

  const toggleConnection = (i: number) => {
    if (state[i].cut !== null) {
      let from = clock.current;
      const retry = state.map((lane, k) => {
        if (k < i || (k > i && mode === 'parallel')) return lane;
        const next = { from, cut: null };
        from += lanes[k].ms;
        return next;
      });
      setState(retry);
      run(lastConnected(retry));
    } else if (progress(i) < 1) {
      const next = state.map((l, k) => (k === i ? { ...l, cut: progress(i) } : l));
      setState(next);
      cancelAnimationFrame(frame.current);
      if (mode === 'parallel' && lastConnected(next) > clock.current) run(lastConnected(next));
      setInterrupted(true);
      onSignal({ note: 'Interrupted runs don’t count toward the comparison.' });
    }
  };

  const castVote = (i: number) => {
    if (!finished || vote !== null) return;
    setVote(i);
    onSignal({ note: 'You voted for ' + lanes[i].name + '. Start another run to vote again.' });
  };

  const message = disconnected ? mode === 'series'
    ? 'The queue is paused. Retry the disconnected model to continue.'
    : 'Retry each disconnected model. The other replies are kept.'
    : running ? mode === 'series'
      ? 'Unplug the active model to pause the queue.'
      : 'Unplug a model mid-answer to see how the other replies continue.'
    : interrupted ? 'Run again without interruptions to record a time.'
    : compared ? 'The parallel run finished in the time it took Model C to reply.'
    : null;

  return (
    <div className="arena">
      <div className="arena-top">
        <div>
          <p className="ask"><strong>“Why can two requests oversell the last item in stock?”</strong></p>
          <p className="race-speed">Simulated replies · Playback slowed {SLOWDOWN}×</p>
        </div>
        <div className="buttons run-actions" role="group" aria-label="Run the prompt">
          {ways.map((way) => (
            <button
              type="button"
              key={way.mode}
              className={time !== null && mode === way.mode ? 'action action-primary' : 'action action-secondary'}
              onClick={() => send(way.mode)}
              disabled={running}
            >
              {way.action}
            </button>
          ))}
        </div>
      </div>

      <div className="arena-board">
        <ol className="lanes">
          {lanes.map((lane, i) => {
            const p = progress(i);
            const cut = state[i]?.cut != null;
            const words = lane.text.split(' ');
            return (
              <li key={lane.name} className={cut ? 'is-cut' : undefined}>
                <p>
                  <b>{lane.name} <small>{cut ? "Disconnected" : p === 1 ? lane.ms + " ms" : p > 0 ? "Writing" : time !== null ? "Queued" : ""}</small></b>{' '}
                  <span className="response" data-answer={lane.text}>
                    <span>{time === null ? 'Ready' : reduced && p < 1 ? '' : words.slice(0, Math.round(words.length * p)).join(' ')}{cut && ' …'}</span>
                  </span>
                </p>
                <span className="track" aria-hidden="true">
                  <i style={{ transform: `scaleX(${reduced && p < 1 ? 0 : p})` }} />
                </span>
                {(cut || (p > 0 && p < 1)) && (
                  <button type="button" className="action lane-control action-secondary" onClick={() => toggleConnection(i)}>
                    {cut ? 'Retry' : 'Unplug'}
                    <span className="sr-only"> {lane.name}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {compared ? (
          <output className="clock is-pair" aria-live="off">
            {ways.map((w) => (
              <span key={w.mode}>
                {total(w.mode).toLocaleString('en-IN')} <small>ms {w.label}</small>
                <i style={{ width: (total(w.mode) / SERIAL * 100) + "%" }} />
              </span>
            ))}
          </output>
        ) : (
          <output className="clock" aria-live="off">
            <small>{time === null ? 'Elapsed time' : mode === 'series' ? 'One by one' : 'All at once'}</small>
            <span>{Math.round(time ?? 0).toLocaleString('en-IN')} <small>ms</small></span>
            <span className="race-timing" aria-hidden="true">
              {lanes.map((lane, i) => {
                const start = state[i]?.from ?? lanes.slice(0, i).reduce((sum, l) => sum + l.ms, 0);
                const duration = state.length ? finishTime(state) : SERIAL;
                return (
                  <span key={lane.name}>
                    {lane.name.slice(-1)}
                    <span>
                      <i style={{ left: start / duration * 100 + '%', width: lane.ms / duration * 100 + '%' }}>
                        <i style={{ transform: 'scaleX(' + (reduced && progress(i) < 1 ? 0 : progress(i)) + ')' }} />
                      </i>
                    </span>
                  </span>
                );
              })}
            </span>
          </output>
        )}
      </div>
      {message && <p className="aside" role="status">{message}</p>}
      {finished && (
        <fieldset className="ballot">
          <legend>Which answer explained it best?</legend>
          <div className="demo-options">
            {lanes.map((lane, i) => (
              <button type="button" key={lane.name} aria-pressed={vote === i} disabled={vote !== null}
                onClick={() => castVote(i)} aria-label={'Vote for ' + lane.name}>
                {lane.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
};
