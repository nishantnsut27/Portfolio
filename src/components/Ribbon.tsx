import { useEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject, type RefObject } from 'react';
import { projects } from '@/data/content';
import { WIRES, roundedPath, type Point, type Signal } from '@/lib/wires';
import { useReducedMotion } from '@/lib/hooks';

/** feed: plug to demo. loop: out of the demo and back under it. rest: down to the connector. */
type Part = 'feed' | 'loop' | 'rest';
type Strand = { wire: number; part: Part; d: string };
type Run = { wire: number; l: number; r: number; y: number };
type Layout = {
  width: number;
  height: number;
  pitch: number;
  wide: boolean;
  lanes: number[];
  strands: Strand[];
  runs: Run[];
  joints: { x: number; y: number }[];
  /** Where each project starts, then where the last one ends. */
  tops: number[];
};

const COUNT = WIRES.length;
const PULSES = 4;

/**
 * Measures every [data-wire] element inside `root` and routes seven wires between them.
 * Each wire leaves its plug in the hero, joins the ribbon, visits its own project,
 * comes back, and ends in the connector above the contact form.
 */
function route(root: HTMLElement, pulses: number): Layout {
  const box = root.getBoundingClientRect();
  const width = root.clientWidth;
  const at = (name: string) => {
    const node = root.querySelector<HTMLElement>(`[data-wire="${name}"]`);
    if (!node) return null;
    const r = node.getBoundingClientRect();
    return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, y: r.top - box.top + r.height / 2, x: r.left - box.left + r.width / 2 };
  };

  const lane = at('lane')!;
  const wide = width >= 900;
  const pitch = (lane.r - lane.l) / COUNT;
  const left = (k: number) => lane.l + pitch * (k + 0.5);
  const sweep = at('sweep');
  const cross = at('cross');
  const right = at('lane-right');
  const strands: Strand[] = [];
  const runs: Run[] = [];
  const tops: number[] = [];

  for (let k = 0; k < COUNT; k++) {
    const outer = COUNT - 1 - k;
    let line: Point[] = [];
    const flush = (part: Part) => {
      if (line.length > 1) strands.push({ wire: k, part, d: roundedPath(line) });
      line = [];
    };

    const plug = at(`plug-${k}`);
    if (plug) {
      line.push({ x: plug.l + 2, y: plug.y });
      if (wide && sweep) {
        const gutter = at('gutter');
        const gx = (gutter?.l ?? plug.l - 120) + pitch * (k + 0.5);
        const sy = sweep.t + pitch * (k + 0.5);
        line.push({ x: gx, y: plug.y, r: 22 + pitch * outer });
        line.push({ x: gx, y: sy, r: 30 + pitch * k });
        line.push({ x: left(k), y: sy, r: 30 + pitch * outer });
      } else {
        line.push({ x: left(k), y: plug.y, r: 10 + pitch * outer });
      }
    }

    const project = root.querySelector(`#${projects[k].id}`)!.getBoundingClientRect();
    tops.push(project.top - box.top);
    if (k === COUNT - 1) tops.push(project.bottom - box.top);

    const into = at(`in-${k}`);
    const out = at(`out-${k}`);
    const under = at(`under-${k}`);
    if (into && out && under) {
      line.push({ x: left(k), y: into.y, r: 26 });
      line.push({ x: into.l + 1, y: into.y });
      flush('feed');
      const y = under.y;
      const edge = Math.min(out.r + (wide ? 34 : 9), width - pitch * 0.7);
      line.push({ x: out.r - 1, y: out.y }, { x: edge, y: out.y, r: 26 }, { x: edge, y, r: 26 });
      if (k === 4) {
        const [w, h, gap] = wide ? [70, 20, 112] : [30, 11, 44];
        for (let i = 0; i < Math.min(PULSES, pulses); i++) {
          const x = edge - (wide ? 90 : 36) - i * gap;
          line.push({ x, y, r: 3 }, { x, y: y - h, r: 3 }, { x: x - w, y: y - h, r: 3 }, { x: x - w, y, r: 3 });
        }
      }
      line.push({ x: left(k), y, r: 26 }, { x: left(k), y: y + 60 });
      runs.push({ wire: k, l: left(k), r: edge, y });
      flush('loop');
      line.push({ x: left(k), y: y + 60 });
    }

    const socket = at(`socket-${k}`);
    if (socket) {
      const joint = socket.t - 58 - pitch * outer;
      if (wide && cross && right) {
        const rx = right.l + pitch * (k + 0.5);
        const cy = cross.t + pitch * (outer + 0.5);
        line.push({ x: left(k), y: cy, r: 30 + pitch * outer });
        line.push({ x: rx, y: cy, r: 30 + pitch * k });
        if (socket.x < rx) {
          line.push({ x: rx, y: joint, r: 24 + pitch * k });
          line.push({ x: socket.x, y: joint, r: 24 + pitch * outer });
        }
      } else {
        const jy = socket.t - 26 - pitch * k;
        line.push({ x: left(k), y: jy, r: 12 + pitch * k });
        line.push({ x: socket.x, y: jy, r: 12 });
      }
      line.push({ x: socket.x, y: socket.y });
    }
    flush('rest');
  }

  // The first project is the outermost strand, so it crosses over the rest.
  strands.sort((a, b) => b.wire - a.wire);
  const joints = tops.slice(1, COUNT).map((y, i) => ({ x: (left(i) + left(i + 1)) / 2, y: y + (wide ? 48 : 34) }));
  return { width, height: root.scrollHeight, pitch, wide, lanes: WIRES.map((_, k) => left(k)), strands, runs, joints, tops };
}

/** The printed jacket on a loop: its middle, its length and the size of the type. */
const jacket = ({ l, r }: Run, print: string, wide: boolean) => {
  const size = wide ? 13 : 10.5;
  const long = print.length * size * 0.68 + 36;
  return { size, long, mid: wide ? r - 70 - long / 2 : (l + r) / 2 + 8 };
};

/** Furthest point along the path that sits above a given y, sampled once per layout. */
type Ruler = { total: number; ys: number[] };

const measure = (path: SVGPathElement): Ruler => {
  const total = path.getTotalLength();
  const steps = Math.max(8, Math.ceil(total / 60));
  const ys: number[] = [];
  let deepest = 0;
  for (let i = 0; i <= steps; i++) {
    deepest = Math.max(deepest, path.getPointAtLength((total * i) / steps).y);
    ys.push(deepest);
  }
  return { total, ys };
};

const reach = ({ total, ys }: Ruler, y: number) => {
  let i = ys.length - 1;
  while (i > 0 && ys[i] > y) i--;
  return i === 0 && ys[0] > y ? 0 : (total * i) / (ys.length - 1);
};

type Group = { node: SVGGElement; paths: SVGPathElement[]; ruler: Ruler; drawn: number; before?: Group };

const SPARKS = 30;
const SPACING = 92;

type Props = {
  root: RefObject<HTMLElement>;
  /** The wire under the pointer in the hero. */
  pointed: number | null;
  signals: Signal[];
  /** Loudness of the Soundrift demo, read every frame while it plays. */
  beat: MutableRefObject<number>;
  /** Set to the current time whenever a demo is used. */
  touched: MutableRefObject<number>;
};

export const Ribbon = ({ root, pointed, signals, beat, touched }: Props) => {
  const [layout, setLayout] = useState<Layout | null>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const sparks = useRef<HTMLDivElement>(null);
  const groups = useRef<Group[]>([]);
  const reduced = useReducedMotion();
  const pulses = signals[4].pulses ?? 0;
  const live = current ?? pointed;

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setLayout(route(node, pulses)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(node);
    node.querySelectorAll('[data-wire]').forEach((el) => observer.observe(el));
    document.fonts?.ready.then(update);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [root, pulses]);

  // Lay the wire down just ahead of the reader, and note which project they are in.
  const laid = useRef(0);
  useEffect(() => {
    const el = svg.current;
    if (!el || !layout) return;
    const all: Group[] = Array.from(el.querySelectorAll<SVGGElement>('g[data-wire-strand]')).map((node) => {
      const paths = Array.from(node.querySelectorAll<SVGPathElement>('path.lay'));
      return { node, paths, ruler: measure(paths[0]), drawn: 0 };
    });
    // Each stretch of a wire waits for the one before it, so a wire never starts in mid-air.
    all.forEach((g, i) => {
      if (all[i - 1]?.node.dataset.wireStrand === g.node.dataset.wireStrand) g.before = all[i - 1];
    });
    groups.current = all;
    const paint = (g: Group) => {
      const whole = g.drawn >= g.ruler.total - 1;
      g.node.toggleAttribute('data-laid', whole);
      g.paths.forEach((p) => {
        p.style.strokeDasharray = whole ? 'none' : `${g.drawn.toFixed(0)} ${g.ruler.total + 10}`;
        p.style.visibility = g.drawn < 1 ? 'hidden' : 'visible';
      });
    };
    const top = () => el.getBoundingClientRect().top;
    const locate = () => {
      const line = window.innerHeight * 0.6 - top();
      let k = -1;
      while (k < COUNT && layout.tops[k + 1] <= line) k++;
      setCurrent(k < 0 || k >= COUNT ? null : k);
    };
    const goal = () => {
      laid.current = Math.max(laid.current, window.innerHeight * 0.92 - top());
      return laid.current;
    };
    // After a resize, keep whatever was already on the page.
    all.forEach((g) => {
      if (reduced) g.drawn = g.ruler.total;
      else if (laid.current > window.innerHeight) g.drawn = reach(g.ruler, laid.current);
      paint(g);
    });
    let frame = 0;
    const tick = () => {
      frame = 0;
      const front = goal();
      let moving = false;
      all.forEach((g) => {
        if (g.before && g.before.drawn < g.before.ruler.total - 1) return;
        const target = reach(g.ruler, front);
        if (target - g.drawn < 0.5) return;
        g.drawn = Math.min(target, g.drawn + Math.max(9, (target - g.drawn) * 0.12));
        moving = true;
        paint(g);
      });
      if (moving) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      locate();
      if (!frame && !reduced) frame = requestAnimationFrame(tick);
    };
    wake();
    window.addEventListener('scroll', wake, { passive: true });
    return () => {
      window.removeEventListener('scroll', wake);
      cancelAnimationFrame(frame);
    };
  }, [layout, reduced]);

  // Current runs down the live wire. The sparks are plain elements, so the big drawing is never repainted.
  const blocked = useRef<Signal>({});
  blocked.current = live === null ? {} : signals[live];
  useEffect(() => {
    const host = sparks.current;
    if (!host || !layout || live === null || reduced) return;
    const dots = Array.from(host.children) as HTMLElement[];
    const parts = groups.current.filter((g) => Number(g.node.dataset.wireStrand) === live);
    const loop = parts.find((g) => g.node.dataset.part === 'loop');
    const run = layout.runs.find((r) => r.wire === live);
    let frame = 0;
    let last = performance.now();
    let phase = 0;
    let width = 0;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      phase = (phase + dt * (now - touched.current < 900 ? 420 : 130)) % SPACING;
      const y0 = -(svg.current?.getBoundingClientRect().top ?? 0) - 40;
      const y1 = y0 + window.innerHeight + 80;
      const { dead, dryFeed, dryLoop, print } = blocked.current;
      const label = run && print ? jacket(run, print, layout.wide) : null;
      let n = 0;
      for (const g of parts) {
        const part = g.node.dataset.part;
        // The split strands are too thin to carry a spark.
        if ((part === 'loop' && (dead || dryLoop || live === 1)) || (part === 'feed' && dryFeed)) continue;
        const from = reach(g.ruler, y0);
        const to = Math.min(g.drawn, reach(g.ruler, y1) + 60);
        for (let at = Math.ceil((from - phase) / SPACING) * SPACING + phase; at < to && n < dots.length; at += SPACING) {
          const p = g.paths[0].getPointAtLength(at);
          if (label && part === 'loop' && Math.abs(p.y - run!.y) < 2 && Math.abs(p.x - label.mid) < label.long / 2 + 3) continue;
          dots[n].style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
          dots[n++].style.visibility = 'visible';
        }
      }
      for (; n < dots.length; n++) dots[n].style.visibility = 'hidden';
      // The playback side of Soundrift's wire swells with the music.
      if (live === 3 && loop) {
        const next = beat.current > 0.02 ? layout.pitch * (0.85 + beat.current * 0.75) : 0;
        if (Math.abs(next - width) > 0.2) {
          width = next;
          loop.paths[1].style.strokeWidth = next ? `${next.toFixed(1)}px` : '';
        }
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      dots.forEach((d) => (d.style.visibility = 'hidden'));
      if (loop) loop.paths[1].style.strokeWidth = '';
    };
  }, [layout, live, reduced, beat, touched]);

  const dots = useMemo(() => Array.from({ length: SPARKS }, (_, i) => <i key={i} />), []);

  if (!layout) return null;
  const { pitch, wide, lanes, runs, joints } = layout;
  const mode = (k: number) => (live === null ? '' : live === k ? ' is-live' : ' is-quiet');

  return (
    <>
      <svg ref={svg} className="ribbon" width={layout.width} height={layout.height} style={{ '--pitch': `${pitch}px` } as CSSProperties} aria-hidden="true">
        {joints.map((j, i) => (
          <g key={i} className={`joint${current !== null && current > i ? ' is-made' : ''}`} transform={`translate(${j.x} ${j.y})`}>
            <ellipse rx={pitch} ry={pitch * 0.62} />
          </g>
        ))}
        {layout.strands.map((s) => {
          const signal = signals[s.wire];
          const loop = s.part === 'loop';
          const dry = s.wire === 3 && ((s.part === 'feed' && signal.dryFeed) || (loop && signal.dryLoop));
          return (
            <g
              key={`${s.wire}-${s.part}`}
              data-wire-strand={s.wire}
              data-part={s.part}
              data-cores={loop && s.wire === 1 ? signal.cores : undefined}
              className={`strand${mode(s.wire)}${dry ? ' is-dry' : ''}${loop && s.wire === 0 ? (signal.dead ? ' is-dead' : ' is-mended') : ''}`}
              style={{ color: WIRES[s.wire] }}
            >
              <path d={s.d} className="lay casing" />
              <path d={s.d} className="lay core" />
              {loop && s.wire === 0 && (
                <>
                  <path d={s.d} className="late gaps" />
                  <path d={s.d} className="late refill" pathLength={1} />
                </>
              )}
              {loop && s.wire === 1 && (
                <>
                  <path d={s.d} className="late split-a" />
                  <path d={s.d} className="late split-b" />
                </>
              )}
              {s.wire === 3 && s.part !== 'rest' && <path d={s.d} className="late hollow" />}
            </g>
          );
        })}
        {runs.map(({ wire, l, r, y }) => {
          const { print, note, sleeves = 0 } = signals[wire];
          const { size, long, mid } = jacket({ wire, l, r, y }, print ?? '', wide);
          // On a phone TraceDesk stacks its services, which leaves only a short loop on the left.
          const short = r - l < 200;
          return (
            <g key={wire} style={{ color: WIRES[wire] }}>
              {Array.from({ length: short ? 0 : Math.min(3, sleeves) }, (_, i) => (
                <rect key={i} className="sleeve" x={r - (wide ? 96 : 50) - i * (wide ? 52 : 34)} y={y - pitch * 0.9} width={pitch * 2.6} height={pitch * 1.8} rx={3} />
              ))}
              {print && (
                <g className={`jacket jacket-${wire}`}>
                  <rect x={mid - long / 2} y={y - (wide ? 13 : 9)} width={long} height={wide ? 26 : 18} rx={4} />
                  <text x={mid} y={y + size * 0.36} fontSize={size}>
                    {print}
                  </text>
                </g>
              )}
              {note && (
                <text key={note} className="run-note" x={short ? r + 14 : wide ? r - 40 : r - 8} y={short ? y - 6 : y + (wide ? 36 : 30)} style={short ? { textAnchor: 'start' } : undefined}>
                  {note}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div ref={sparks} className="sparks" style={{ '--spark': `${(pitch * 0.42).toFixed(1)}px`, color: live === 3 || live === 2 ? 'var(--ink)' : 'var(--paper)' } as CSSProperties} aria-hidden="true">
        {dots}
      </div>
      <div className="flag-rail" aria-hidden="true">
        <span className={`flag${current === null ? '' : ' is-on'}`} style={{ translate: `${lanes[current ?? 0]}px 0` }}>
          {projects[current ?? 0].name}
        </span>
      </div>
    </>
  );
};
