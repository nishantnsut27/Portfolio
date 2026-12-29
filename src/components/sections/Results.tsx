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

export const Results = () => (
  <section id="results" className="results" tabIndex={-1}>
    <h2>Competition results</h2>
    <div className="result result-full">
      <div>
        <h3>41st out of 4,317 on Kaggle</h3>
        <p>
          On Kaggle, everybody gets the same data and the most accurate prediction wins. In{' '}
          <a className="link" href="https://www.kaggle.com/competitions/playground-series-s6e1/leaderboard" target="_blank" rel="noreferrer">
            this contest
          </a>{' '}
          we predicted students’ test scores. That puts me in the top 1%.
        </p>
        <p className="aside">Each square is one entry on the leaderboard, best first. Dark ones finished ahead of me, pale ones behind.</p>
      </div>
      <Crowd total={4317} mark={41} tag="me, 41st" label="4,317 squares in rows, best first. The 41st is marked as me: 40 ahead, 4,276 behind." />
    </div>
    <div className="result">
      <div>
        <h3>3rd of 1,500+ teams at the NSUT Hackathon</h3>
        <p>My team’s result in 2024. Same drawing, same scale, except that a square is now a whole team.</p>
      </div>
      <Crowd total={1500} mark={3} tag="us, 3rd" label="1,500 squares in rows, best first. The third is marked as my team." />
    </div>
    <h3 className="leet-title">LeetCode practice</h3>
    <LeetCode />
  </section>
);
