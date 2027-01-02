import { useEffect, useMemo, useState } from 'react';
import { useWidth } from '@/lib/hooks';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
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

const API = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const PROFILE = 'https://leetcode.com/u/yourNishantRaj/';
const DAY = 86_400_000;

// Fixed locale and UTC, so the prerendered page and the browser write the same text.
const num = (n: number) => n.toLocaleString('en-US');
const date = (ms: number, options: Intl.DateTimeFormatOptions, locale = 'en-US') =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(ms);
const dayFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const short = (ms: number) => dayFormatter.format(ms);

/* Solved */
const levels: { id: Level; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

const Solved = ({data}: {data: Data}) => (
  <section className="lc-solved" aria-labelledby="lc-solved">
    <h4 id="lc-solved">Problems solved</h4>
    <p className="lc-total"><b>{num(data.solved.all.solved)}</b> of {num(data.solved.all.total)}</p>
    <dl className="lc-levels">
      {levels.map(({ id, label }) => {
        const { solved, total } = data.solved[id];
        return (
          <div key={id}>
            <dt>{label}</dt>
            <dd>
              <span aria-hidden="true"><i style={{ width: (solved / total) * 100 + '%' }} /></span>
              <span><strong>{num(solved)}</strong> / {num(total)}</span>
            </dd>
          </div>
        );
      })}
    </dl>
    {data.rank !== undefined && <p>Problem-solving rank <strong>{num(data.rank)}</strong></p>}
  </section>
);

/* Contests */
const Contests = ({ contest, contests }: { contest: NonNullable<Data['contest']>; contests: Data['contests'] }) => {
  const start = contests[0]?.time ?? 0;
  const span = (contests[contests.length - 1]?.time ?? 0) - start || 1;
  const ratings = contests.map((c) => c.rating);
  const low = Math.floor(Math.min(...ratings) / 50) * 50;
  const high = Math.ceil((Math.max(...ratings) + 1) / 50) * 50;
  const across = (seconds: number) => +(((seconds - start) / span) * 100).toFixed(2);
  const down = (rating: number) => +((1 - (rating - low) / (high - low)) * 100).toFixed(2);
  const points = contests.map((c) => ({ ...c, x: across(c.time), y: down(c.rating) }));

  const curve = points.map((p) => p.x + ',' + p.y).join(' ');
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

  const [at, setAt] = useState<number | null>(null);
  const last = points.length - 1;
  const point = points[at ?? last] ?? points[last];

  const track = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    setAt(points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0));
  };

  return (
    <section className="lc-contests" aria-labelledby="lc-contests">
      <div className="lc-stats">
        <div className="lc-rating">
          <h4 id="lc-contests">Contest rating</h4>
          <p className="lc-total"><b>{num(contest.rating)}</b></p>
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
                <polygon points={'0,100 ' + curve + ' 100,100'} />
                <polyline points={curve} />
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


function calendar(data: Data) {
  const { days } = data;
  const submissions = days.reduce((sum, n) => sum + n, 0);
  const active = days.filter(Boolean).length;
  let longest = 0;
  let run = 0;
  for (const count of days) {
    run = count ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  const lastDay = Date.parse(data.updated);
  const firstDay = lastDay - (days.length - 1) * DAY;
  const isoDay = (index: number) => new Date(firstDay + index * DAY).toISOString().slice(0, 10);
  const dayCount = (count: number) => num(count) + (count === 1 ? ' submission' : ' submissions');
  const offset = new Date(firstDay).getUTCDay();
  const weeks = Math.ceil((days.length + offset) / 7);
  const scale = [0, 1, 3, 6, 10];
  const activityDays = days.map((count, i) => ({
    label: short(firstDay + i * DAY) + ' · ' + dayCount(count),
    level: scale.filter(n => count >= n).length - 1,
  }));

  return {days, submissions, active, longest, firstDay, lastDay, offset, weeks, scale, activityDays, isoDay, dayCount};
}

const Heatmap = ({stats, updated}: {stats: ReturnType<typeof calendar>; updated: string}) => {
  const {days, firstDay, offset, weeks, scale, activityDays, isoDay, dayCount} = stats;
  const [ref, width] = useWidth<HTMLDivElement>();
  const [day, setDay] = useState(updated);
  const selected = (Date.parse(day) - firstDay) / DAY;
  const count = days[selected];
  const rows = width >= 860 ? 1 : width >= 460 ? 2 : 4;

  // Focus one day at a time so tabbing past the calendar takes one keystroke.
  const navigate = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const steps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
    if (!(event.key in steps)) return;
    event.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, i + steps[event.key]));
    setDay(isoDay(next));
    ref.current?.querySelectorAll('button')[next]?.focus();
  };

  return (
    <div className="lc-heatmap" ref={ref}>
      <div className="lc-heat-intro">
        <p>Darker green means more submissions. Select a day to see the count.</p>
        <span className="lc-scale">Fewer {scale.map((n, i) => <i key={n} data-heat={i} />)} More</span>
      </div>
      {Array.from({ length: rows }, (_, row) => {
        const start = Math.round(row * weeks / rows);
        const end = Math.round((row + 1) * weeks / rows);
        return (
          <div className="lc-weeks" key={start} style={{ gridTemplateColumns: `32px repeat(${end - start}, minmax(0,1fr))` }}>
            <div className="lc-weekdays" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span></div>
            {Array.from({ length: end - start }, (_, col) => {
              const index = (start + col) * 7 - offset;
              const sunday = firstDay + index * DAY;
              const month = new Date(sunday).getUTCDate() <= 7 ? date(sunday, { month: 'short' }) : '';
              return (
                <div key={index} className="lc-week"
                  style={{ '--tip-anchor': (100 * col / Math.max(1, end - start - 1)) + '%' } as CSSProperties}>
                  <span aria-hidden="true">{month}</span>
                  {Array.from({ length: 7 }, (_, weekday) => {
                    const i = index + weekday;
                    const entry = activityDays[i];
                    return entry ? (
                      <button type="button" key={i} data-heat={entry.level}
                        tabIndex={i === (count === undefined ? days.length - 1 : selected) ? 0 : -1}
                        aria-label={entry.label} aria-pressed={selected === i}
                        onClick={() => setDay(isoDay(i))} onKeyDown={event => navigate(event, i)} />
                    ) : <i key={i} />;
                  })}
                </div>
              );
            })}
          </div>
        );
      })}
      <div className="lc-lookup">
        <label>Date <input type="date" min={isoDay(0)} max={updated} value={day} onChange={e => setDay(e.target.value)} /></label>
        <span role="status">{count === undefined ? 'Choose a date within the displayed year.' : dayCount(count)}</span>
      </div>
    </div>
  );
};

const Activity = ({data}: {data: Data}) => {
  const stats = useMemo(() => calendar(data), [data]);
  const {submissions, active, longest, firstDay, lastDay} = stats;
  const [visited, setVisited] = useState(false);
  return (
    <div id="activity" className="lc-activity">
      <div className="lc-year">
        <span><b>{num(submissions)}</b> submissions in the past year</span>
        <span><b>{active}</b> active days</span>
        <span>Longest streak <b>{longest} days</b></span>
      </div>
      <details onToggle={e => { if (e.currentTarget.open) setVisited(true); }}>
        <summary>
          <span className="lc-toggle"><span>View</span><span>Hide</span> activity heatmap</span>
          <span className="lc-period">{short(firstDay)} – {short(lastDay)}</span>
        </summary>
        {visited && <Heatmap key={data.updated} stats={stats} updated={data.updated} />}
      </details>
    </div>
  );
};

export const LeetCode = () => {
  const [data, setData] = useState<Data>(json);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  async function refresh() {
    if (!API) return;
    setLoading(true);
    setNotice('');
    try {
      const res = await fetch(API + '/api/leetcode', {cache: 'no-store', signal: AbortSignal.timeout(20000)});
      if (!res.ok) throw new Error();
      const {stats, stale} = await res.json();
      if (!stats?.solved?.all || !stats.days?.length || !stats.contests?.length || stats.updated < json.updated) throw new Error();
      setData(stats);
      if (stale) setNotice('LeetCode unavailable. Showing saved stats.');
    } catch {
      setNotice('Couldn’t refresh. Showing saved stats.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!API || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        void refresh();
      }
    });
    const section = document.getElementById('lc-title');
    if (section) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="lc" aria-labelledby="lc-title">
      <div className="lc-heading">
        <h3 id="lc-title">LeetCode practice</h3>
        <ActionLink href={PROFILE} tone="primary" external>View LeetCode profile</ActionLink>
      </div>
      <div className="lc-stats-grid">
        <Solved data={data} />
        {data.contest && <Contests contest={data.contest} contests={data.contests} />}
      </div>
      {data.days.length > 0 && <Activity data={data} />}
      <div className="lc-foot"><span>Updated {date(Date.parse(data.updated), { day: 'numeric', month: 'long', year: 'numeric' }, 'en-GB')}</span>
        {API && <button type="button" className="lc-refresh" title="Refresh LeetCode stats" aria-label="Refresh LeetCode stats"
          aria-busy={loading} disabled={loading} onClick={() => void refresh()}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 4v6h-6M3 20v-6h6M20.5 10a8.7 8.7 0 0 0-15-3.8M3.5 14a8.7 8.7 0 0 0 15 3.8" />
          </svg>
        </button>}
        <span role="status">{loading ? 'Checking LeetCode…' : notice}</span>
      </div>
    </section>
  );
};
