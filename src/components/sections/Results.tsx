import { useEffect, useRef } from 'react';
import { LeetCode } from '@/components/LeetCode';
import { useWidth } from '@/lib/hooks';

/** One square per entry, best first, drawn at the same size in both fields so the crowds compare. */
const Crowd = ({ total, mark, tag, label }: { total: number; mark: number; tag: string; label: string }) => {
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pitch = width > 420 ? 9 : 5;
  const columns = Math.max(1, Math.floor(width / pitch));
  const height = width ? Math.ceil(total / columns) * pitch : 0;
  const x = ((mark - 1) % columns) * pitch;
  const y = Math.floor((mark - 1) / columns) * pitch;
  const size = pitch * 0.46;

  useEffect(() => {
    const el = canvas.current;
    if (!el || !width) return;
    const scale = window.devicePixelRatio || 1;
    el.width = width * scale;
    el.height = height * scale;
    const c = el.getContext('2d')!;
    c.scale(scale, scale);
    const palette = getComputedStyle(el);
    const ahead = palette.getPropertyValue('--ink').trim();
    const behind = palette.getPropertyValue('--crowd').trim();
    for (let i = 0; i < total; i++) {
      // Whoever finished ahead is dark, everyone behind is pale.
      c.fillStyle = i + 1 < mark ? ahead : behind;
      c.fillRect((i % columns) * pitch, Math.floor(i / columns) * pitch, size, size);
    }
  }, [width, height, total, mark, columns, pitch, size]);

  return (
    <div className="crowd" ref={ref} role="img" aria-label={label}>
      <canvas ref={canvas} style={{ width, height }} />
      {width > 0 && (
        <span className="me" style={{ left: x + size / 2, top: y + size / 2 }}>
          <i />
          <span className={`pen${width - x < 84 ? ' pen-left' : ''}`}>{tag}</span>
        </span>
      )}
    </div>
  );
};

type PlacementProps = {
  title: string;
  rank: number;
  suffix: string;
  total: number;
  teams?: boolean;
  description: string;
  href?: string;
};

const Placement = ({ title, rank, suffix, total, teams, description, href }: PlacementProps) => {
  const count = total.toLocaleString('en-US') + (teams ? '+ teams' : ' entries');
  return (
    <article className="result">
      <h3>{title}</h3>
      <p className="rank">
        <strong>{rank}<sup>{suffix}</sup></strong> of {count}
      </p>
      <p>{description}</p>
      <details>
        <summary><span>Show chart</span><span>Hide chart</span></summary>
        <p className="aside">Each square represents {teams ? 'one team' : 'one entry'}, starting with first place. The dark squares finished ahead of {teams ? 'us' : 'me'}.</p>
        <Crowd total={total} mark={rank} tag={teams ? 'us' : 'me'} label={`${rank - 1} ahead of ${teams ? 'my team' : 'me'} in a field of ${count}.`} />
      </details>
      {href && <a href={href} target="_blank" rel="noreferrer" className="link">View leaderboard</a>}
    </article>
  );
};

export const Results = () => (
  <section id="results" className="results" tabIndex={-1}>
    <h2>Competition results</h2>
    <div className="placements">
      <Placement
        title="Kaggle" rank={41} suffix="st" total={4317}
        description="My model predicted students’ test scores and finished in the top 1%."
        href="https://www.kaggle.com/competitions/playground-series-s6e1/leaderboard"
      />
      <Placement
        title="NSUT Hackathon" rank={3} suffix="rd" total={1500} teams
        description="My team took third place at the 2024 NSUT Hackathon."
      />
    </div>
    <h3 className="leet-title">LeetCode practice</h3>
    <LeetCode />
  </section>
);
