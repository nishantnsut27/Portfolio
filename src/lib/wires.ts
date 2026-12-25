/** Geometry for the ribbon cable: axis-aligned waypoints with rounded corners. */
export type Point = { x: number; y: number; r?: number };

export const WIRES = ['#7b4a2b', '#d5362c', '#ee7a1f', '#f2bd1d', '#2f9a5a', '#2c62c0', '#7c4fa6'];

export function roundedPath(points: Point[]): string {
  if (points.length < 2) return '';
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1];
    const p = points[i];
    const b = points[i + 1];
    const la = Math.hypot(p.x - a.x, p.y - a.y);
    const lb = Math.hypot(b.x - p.x, b.y - p.y);
    if (la < 0.5 || lb < 0.5) continue;
    const r = Math.min(p.r ?? 20, la / (i === 1 ? 1 : 2), lb / (i === points.length - 2 ? 1 : 2));
    const sx = p.x - ((p.x - a.x) / la) * r;
    const sy = p.y - ((p.y - a.y) / la) * r;
    const ex = p.x + ((b.x - p.x) / lb) * r;
    const ey = p.y + ((b.y - p.y) / lb) * r;
    d += `L${sx.toFixed(1)} ${sy.toFixed(1)}Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  return d + `L${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
}

/** What a demo tells its own wire. The ribbon draws it. */
export type Signal = {
  /** Nothing gets through the loop after the demo. */
  dead?: boolean;
  /** Repairs so far, each one a sleeve on the loop. */
  sleeves?: number;
  /** Strands left in the loop, one for each document the reader may open. */
  cores?: number;
  /** The supply side or the playback side has run empty. */
  dryFeed?: boolean;
  dryLoop?: boolean;
  /** Alarms, drawn as square pulses along the loop. */
  pulses?: number;
  /** Text on the cable jacket. */
  print?: string;
  /** Handwritten beside the loop. */
  note?: string;
};

export type DemoProps = {
  onTouch: () => void;
  onSignal: (signal: Signal) => void;
  /** Loudness, for the one demo that makes a sound. */
  beat: { current: number };
};
