import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import json from '@/data/leetcode.json';
import { ActionLink } from '@/components/ActionLink';
import './leetcode.css';

type Level = 'easy' | 'medium' | 'hard';
type Tally = { solved: number; total: number };
type Data = {
  updated: string;
  rank?: number;
  solved: Record<Level | 'all', Tally>;
  contest?: { rating: number; ranking?: number; participants?: number; attended?: number; top?: number };
  contests: { time: number; title: string; rating: number; rank: number }[];
  days: number[];
};

const data: Data = json;
const PROFILE = 'https://leetcode.com/u/yourNishantRaj/';
const DAY = 86_400_000;

// Fixed locale and UTC, so the prerendered page and the browser write the same text.
const num = (n: number) => n.toLocaleString('en-US');
const date = (ms: number, options: Intl.DateTimeFormatOptions, locale = 'en-US') =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(ms);
const short = (ms: number) => date(ms, { month: 'short', day: 'numeric', year: 'numeric' });

/* Solved */
const levels: { id: Level; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];
// Degrees. The ring opens at the bottom and each arc is as long as its share of all problems.
const OPENING = 84;
const NOTCH = 9;
const SWEEP = 360 - OPENING - NOTCH * (levels.length - 1);
const problems = levels.reduce((sum, l) => sum + data.solved[l.id].total, 0);
const arcs = levels.map(({ id }, i) => {
  const before = levels.slice(0, i).reduce((sum, l) => sum + data.solved[l.id].total, 0);
  const { solved, total } = data.solved[id];
  return {
    id,
    turn: (90 + OPENING / 2 + (before / problems) * SWEEP + NOTCH * i).toFixed(2),
    all: ((total / problems) * SWEEP).toFixed(2),
    done: ((solved / problems) * SWEEP).toFixed(2),
  };
});

const Solved = () => (
  <section className="lc-card lc-solved" aria-labelledby="lc-solved">
    <div className="lc-head">
      <h3 id="lc-solved">Solved problems</h3>
      {data.rank !== undefined && (
        <p>
          Rank <b>{num(data.rank)}</b>
        </p>
      )}
    </div>
    <div className="lc-gauge">
      <div className="lc-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {arcs.map((a) => (
            <g key={a.id} className={`lc-${a.id}`} transform={`rotate(${a.turn} 50 50)`}>
              <circle cx="50" cy="50" r="47" pathLength="360" strokeDasharray={`${a.all} 360`} />
              <circle cx="50" cy="50" r="47" pathLength="360" strokeDasharray={`${a.done} 360`} />
            </g>
          ))}
        </svg>
        <p>
          <b>{data.solved.all.solved}</b> / {data.solved.all.total}
          <span>Solved</span>
        </p>
      </div>
      <dl className="lc-levels">
        {levels.map(({ id, label }) => (
          <div key={id} className={`lc-${id}`}>
            <dt>{label}</dt>
            <dd>
              {data.solved[id].solved}/{data.solved[id].total}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

/* Contests */
const contests = data.contests;
const start = contests[0]?.time ?? 0;
const span = (contests[contests.length - 1]?.time ?? 0) - start || 1;
const ratings = contests.map((c) => c.rating);
const low = Math.floor(Math.min(...ratings) / 50) * 50;
const high = Math.ceil((Math.max(...ratings) + 1) / 50) * 50;
const across = (seconds: number) => +(((seconds - start) / span) * 100).toFixed(2);
const down = (rating: number) => +((1 - (rating - low) / (high - low)) * 100).toFixed(2);
const points = contests.map((c) => ({ ...c, x: across(c.time), y: down(c.rating) }));

const lines: number[] = [];
for (let r = Math.ceil(low / 100) * 100; r <= high; r += 100) lines.push(r);

const monthStarts: number[] = [];
if (contests.length) {
  const from = new Date(start * 1000);
  for (let m = 1; ; m++) {
    const at = Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + m, 1) / 1000;
    if (at > start + span) break;
    monthStarts.push(at);
  }
}
const every = Math.ceil(monthStarts.length / 4);
const ticks = monthStarts.filter((_, i) => i % every === 0);

const Contests = ({ contest }: { contest: NonNullable<Data['contest']> }) => {
  const [at, setAt] = useState<number | null>(null);
  const last = points.length - 1;
  const point = points[at ?? last];

  const track = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    setAt(points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0));
  };

  return (
    <section className="lc-card lc-contests" aria-labelledby="lc-contests">
      <div className="lc-stats">
        <div className="lc-rating">
          <h3 id="lc-contests">Contest rating</h3>
          <p>{num(contest.rating)}</p>
        </div>
        <dl>
          {contest.ranking !== undefined && (
            <div>
              <dt>Global ranking</dt>
              <dd>
                {num(contest.ranking)}
                {contest.participants !== undefined && <span>/{num(contest.participants)}</span>}
              </dd>
            </div>
          )}
          {contest.attended !== undefined && (
            <div>
              <dt>Attended</dt>
              <dd>{contest.attended}</dd>
            </div>
          )}
          {contest.top !== undefined && (
            <div>
              <dt>Top</dt>
              <dd>{contest.top}%</dd>
            </div>
          )}
        </dl>
      </div>

      {point && (
        <>
          <p className="sr-only">
            Rating went from {num(points[0].rating)} on {short(start * 1000)} to {num(points[last].rating)} on{' '}
            {short(points[last].time * 1000)}, over {points.length} contests.
          </p>
          <div className="lc-chart">
            {lines.map((r) => (
              <span key={r} className="lc-line" style={{ top: `${down(r)}%` }} aria-hidden="true">
                {num(r)}
              </span>
            ))}
            {ticks.map((t) => (
              <span key={t} className="lc-tick" style={{ left: `${across(t)}%` }} aria-hidden="true">
                {date(t * 1000, { month: 'short', year: 'numeric' })}
              </span>
            ))}
            <div
              className="lc-plot"
              onPointerDown={track}
              onPointerMove={track}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
            >
              <input
                type="range"
                className="lc-range"
                min={0}
                max={last}
                value={at ?? last}
                aria-label="Contest history"
                aria-valuetext={`${point.title}, ${short(point.time * 1000)}, rating ${num(point.rating)}, rank ${num(point.rank)}`}
                onFocus={() => setAt(last)}
                onBlur={() => setAt(null)}
                onChange={(e) => setAt(+e.target.value)}
              />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} />
              </svg>
              {at !== null && <i className="lc-guide" style={{ left: `${point.x}%` }} />}
              <i className="lc-dot" style={{ left: `${point.x}%`, top: `${point.y}%` }} />
              {at !== null && (
                <div
                  className={`lc-tip ${point.y > 50 ? 'is-above' : 'is-below'}`}
                  style={{ left: `clamp(88px, ${point.x}%, 100% - 88px)`, top: `${point.y}%` }}
                  aria-hidden="true"
                >
                  <b>{point.title}</b>
                  <span>{short(point.time * 1000)}</span>
                  <span>
                    Rating {num(point.rating)}, rank {num(point.rank)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

/* Heatmap */
const CELL = 10;
const PITCH = 12;
const MONTH_GAP = 8;
const STEPS: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
const { days } = data;
const lastDay = days.length - 1;
const dayAt = (i: number) => Date.parse(data.updated) - (lastDay - i) * DAY;
const shade = (n: number) => (n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4);
const counted = (n: number) => `${n || 'No'} submission${n === 1 ? '' : 's'}`;
const said = (i: number) => `${counted(days[i])} on ${short(dayAt(i))}`;

const cells: { x: number; y: number }[] = [];
const months: { name: string; year: number; x: number; sum: number }[] = [];
let streak = 0;
let run = 0;
days.forEach((n, i) => {
  const day = new Date(dayAt(i));
  const opens = i === 0 || day.getUTCDate() === 1;
  const before = cells[i - 1]?.x ?? 0;
  const x = i === 0 ? 0 : opens ? before + PITCH + MONTH_GAP : day.getUTCDay() === 0 ? before + PITCH : before;
  if (opens) months.push({ name: date(+day, { month: 'short' }), year: day.getUTCFullYear(), x, sum: 0 });
  months[months.length - 1].sum += n;
  cells.push({ x, y: day.getUTCDay() * PITCH });
  run = n ? run + 1 : 0;
  streak = Math.max(streak, run);
});
const WIDTH = cells[lastDay].x + CELL;
const HEIGHT = 6 * PITCH + CELL;
const submissions = days.reduce((sum, n) => sum + n, 0);
const active = days.filter(Boolean).length;

// Built once: hovering re-renders the tooltip, not 365 squares.
const squares = cells.map((c, i) => (
  <rect key={i} data-day={i} className={`lc-s${shade(days[i])}`} x={c.x} y={c.y} width={CELL} height={CELL} rx="2" />
));
const labels = months.map((m, i) => (
  <span key={m.x} style={{ left: `${(((m.x + (months[i + 1]?.x ?? WIDTH + MONTH_GAP) - MONTH_GAP) / 2 / WIDTH) * 100).toFixed(2)}%` }}>
    {m.name}
  </span>
));

const Heatmap = () => {
  const [tip, setTip] = useState<{ day: number; x: number; y: number; size: number } | null>(null);
  const card = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<SVGSVGElement>(null);
  const day = tip?.day ?? lastDay;

  // The tooltip hangs off the card, because the scroller would clip it.
  const show = (i: number, follow = false) => {
    if (!card.current || !scroller.current || !grid.current) return;
    const size = (grid.current.getBoundingClientRect().width / WIDTH) * CELL;
    const place = () => {
      const box = grid.current!.getBoundingClientRect();
      return { x: box.left + (cells[i].x * size) / CELL, y: box.top + (cells[i].y * size) / CELL };
    };
    const view = scroller.current.getBoundingClientRect();
    let { x, y } = place();
    if (follow) {
      const pad = size * 3;
      scroller.current.scrollLeft += Math.min(0, x - pad - view.left) + Math.max(0, x + pad - view.right);
      ({ x, y } = place());
    }
    const home = card.current.getBoundingClientRect();
    if (x + size < view.left || x > view.right) setTip(null);
    else setTip({ day: i, x: x - home.left, y: y - home.top, size });
  };

  const step = (e: KeyboardEvent) => {
    const by = STEPS[e.key];
    if (!by) return;
    e.preventDefault();
    if (days[day + by] !== undefined) show(day + by, true);
  };

  return (
    <section className="lc-card lc-year" aria-labelledby="lc-year" ref={card}>
      <div className="lc-head">
        <h3 id="lc-year">
          <b>{num(submissions)}</b> submissions in the past one year
        </h3>
        <p>
          Total active days: <b>{active}</b>
        </p>
        <p>
          Max streak: <b>{streak}</b>
        </p>
      </div>
      <p className="sr-only">By month: {months.map((m) => `${m.name} ${m.year}, ${m.sum}`).join('; ')}.</p>

      <div className="lc-scroll" ref={scroller} onScroll={() => tip && show(tip.day)}>
        <div
          className="lc-days"
          onPointerOver={(e) => {
            const over = (e.target as Element).getAttribute('data-day');
            if (over) show(+over);
            else setTip(null);
          }}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setTip(null)}
        >
          <input
            type="range"
            className="lc-range"
            min={0}
            max={lastDay}
            value={day}
            aria-label="Submissions by day. Up and down move by a day, left and right by a week"
            aria-valuetext={said(day)}
            onFocus={() => show(lastDay, true)}
            onBlur={() => setTip(null)}
            onKeyDown={step}
            onChange={(e) => show(+e.target.value, true)}
          />
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" ref={grid}>
            {squares}
          </svg>
          <div className="lc-months" aria-hidden="true">
            {labels}
          </div>
        </div>
      </div>

      <p className="lc-key" aria-hidden="true">
        Fewer
        {[0, 1, 2, 3, 4].map((s) => (
          <svg key={s} viewBox="0 0 10 10">
            <rect className={`lc-s${s}`} width="10" height="10" rx="2" />
          </svg>
        ))}
        More
      </p>

      {tip && (
        <>
          <i className="lc-here" style={{ left: tip.x, top: tip.y, width: tip.size, height: tip.size }} />
          <div
            className="lc-tip is-day"
            style={{ left: `clamp(112px, ${tip.x + tip.size / 2}px, 100% - 112px)`, top: tip.y }}
            aria-hidden="true"
          >
            {said(tip.day)}
          </div>
        </>
      )}
    </section>
  );
};

export const LeetCode = () => (
  <div className="lc">
    <div className="lc-cards">
      <Solved />
      {data.contest && <Contests contest={data.contest} />}
      <Heatmap />
    </div>
    <p className="lc-foot">
      Updated {date(Date.parse(data.updated), { day: 'numeric', month: 'long', year: 'numeric' }, 'en-GB')}
      <ActionLink href={PROFILE} external>
        See the live profile on LeetCode
      </ActionLink>
    </p>
  </div>
);
