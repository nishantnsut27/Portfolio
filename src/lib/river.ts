import { BOX, DOT, NAME, letters } from '@/data/name';
import { WIRES } from '@/lib/wires';
import { BOAT, CITY, TRAIN, paintBoat, paintCity, paintLights, paintTrain, planCity } from '@/lib/riverCity';
import { FRAGMENT, VERTEX } from '@/lib/riverShader';

/** The footer's scene: a night over Delhi that ends, seen across a river made of seven wires. */
export type River = { setDay: (day: boolean) => void; destroy: () => void };
type RiverOptions = {
  /** No motion of its own: daylight, and it only stirs under the pointer. */
  still: boolean;
  onDay: (day: boolean) => void;
  onState: (state: RiverState) => void;
};
/** The canvas is being prepared, is running, or will never come. */
export type RiverState = 'waiting' | 'live' | 'none';

const DAWN = 3.2; // seconds
const DUSK = 1.7;
const ROWS = 7;
const POINTS = 192;
const TUG = 0.62; // how much of the gap to its neighbour a string can be pulled before it slips off the pointer

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Colours at night, first light, sunrise and day. */
const TIMES = [0, 0.4, 0.72, 1];
const LIGHT = Object.entries({
  uSky0: ['#4a5974', '#ad5f66', '#f8985a', '#ffd8a0'],
  uSky1: ['#283c5a', '#614d78', '#cf7c84', '#f0bfa8'],
  uSky2: ['#1b293c', '#2c3459', '#665f90', '#92a4c4'],
  uSky3: ['#171f2a', '#1b2238', '#293259', '#33507f'],
  uHaze: ['#40516a', '#9d6a78', '#f0a880', '#fbdcb4'],
  uFar: ['#2a3b52', '#5d4f73', '#a9788a', '#d0b0b4'],
  uSight: ['#263548', '#483f66', '#76587c', '#8d87a6'],
  uNear: ['#0f1923', '#211f3a', '#38355a', '#435072'],
  uBridge: ['#1c2938', '#302c4a', '#4f4a6e', '#5d6a8a'],
  uHigh: ['#d5dee4', '#e6e0e2', '#fff1e2', '#fffdf7'],
  uLow: ['#5d6d7d', '#a08d9e', '#e8bfa6', '#f1dcc4'],
  uGlow: ['#1c242b', '#3c241c', '#5c3410', '#33200a'],
  uDeep: ['#0f1a24', '#231f3c', '#3f3a5e', '#3f557c'],
  uCoach: ['#7c8a94', '#8f8b98', '#d3b9b0', '#f0eae2'],
  uSunSkin: ['#e2432c', '#ea4528', '#f0632a', '#ee7a1f'],
  uMoonSkin: ['#eef2f0', '#f2ede8', '#fff5e8', '#fffaf0'],
  uSunLight: ['#d8553a', '#ec5f3e', '#ff8a3a', '#ffb765'],
}).map(([name, hex]) => ({ name, at: hex.map(rgb) }));

/** Seven strings, each a one-dimensional wave equation. Heights are css pixels, positive is down. */
function strings() {
  const h = new Float32Array(ROWS * POINTS);
  const v = new Float32Array(ROWS * POINTS);
  const texels = new Float32Array(ROWS * POINTS * 4);
  return {
    texels,
    /** Holds string k at a point, `off` below where it rests. */
    pull(k: number, at: number, off: number, reach: number) {
      for (let i = Math.max(1, Math.floor(at - reach * 3)); i < Math.min(POINTS - 1, at + reach * 3); i++) {
        const g = Math.exp(-(((i - at) / reach) ** 2));
        const j = k * POINTS + i;
        h[j] += (off - h[j]) * g * 0.45;
        v[j] *= 1 - g;
      }
    },
    push(k: number, at: number, speed: number) {
      for (let i = Math.max(1, Math.floor(at) - 4); i < Math.min(POINTS - 1, at + 5); i++) v[k * POINTS + i] += speed * Math.exp(-(((i - at) / 2) ** 2));
    },
    /** Returns how much the water still moves. */
    step(dt: number) {
      const steps = Math.max(1, Math.round(dt * 150));
      const s = dt / steps;
      const drag = Math.exp(-s * 1.15);
      let most = 0;
      for (let n = 0; n < steps; n++)
        for (let k = 0; k < ROWS; k++) {
          // Nearer strings are longer to the eye, so waves on them cross faster.
          const c = (0.2 + 0.035 * k) * POINTS;
          const from = k * POINTS;
          for (let i = from + 1; i < from + POINTS - 1; i++) {
            const bend = h[i - 1] + h[i + 1] - 2 * h[i];
            v[i] = (v[i] + bend * c * c * s) * drag + (v[i - 1] + v[i + 1] - 2 * v[i]) * 0.02;
          }
          for (let i = from + 1; i < from + POINTS - 1; i++) h[i] += v[i] * s;
        }
      for (let i = 0; i < h.length; i++) most = Math.max(most, Math.abs(h[i]));
      return most;
    },
    /** Adds the slow swell and writes height and slope for the shader. */
    write(time: number, width: number, unit: number, gaps: number[]) {
      const dx = width / (POINTS - 1);
      for (let k = 0; k < ROWS; k++) {
        const size = (0.35 + 0.42 * k) * unit;
        const swell = (i: number) => {
          const x = (i * dx) / unit;
          return size * (Math.sin(x * 0.0125 + time * 0.8 + k * 1.7) + 0.55 * Math.sin(x * 0.027 - time * 0.62 + k * 2.9));
        };
        // However hard it is pulled, a string stays between its neighbours.
        const most = 0.52 * gaps[k];
        const line = (i: number) => most * Math.tanh(h[k * POINTS + i] / most) + swell(i);
        for (let i = 0; i < POINTS; i++) {
          const a = Math.max(0, i - 1);
          const b = Math.min(POINTS - 1, i + 1);
          texels[(k * POINTS + i) * 4] = line(i);
          texels[(k * POINTS + i) * 4 + 1] = (line(b) - line(a)) / ((b - a) * dx);
        }
      }
    },
    height: (k: number, at: number) => texels[(k * POINTS + clamp(Math.round(at), 0, POINTS - 1)) * 4],
    slope: (k: number, at: number) => texels[(k * POINTS + clamp(Math.round(at), 0, POINTS - 1)) * 4 + 1],
  };
}

async function painter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  // Asking for the result too early makes the page wait for the driver. Where it can say so, wait until it is done.
  const busy = gl.getExtension('KHR_parallel_shader_compile');
  while (busy && !gl.isContextLost() && !gl.getProgramParameter(program, busy.COMPLETION_STATUS_KHR)) await new Promise((next) => window.setTimeout(next, 60));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) console.error(gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join('\n'));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'at');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };
  const slots = ['uCity', 'uLights', 'uMask', 'uWave', 'uTrain', 'uBoat'];
  slots.forEach((name, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    gl.uniform1i(place(name), i);
  });
  const pick = (name: string) => gl.activeTexture(gl.TEXTURE0 + slots.indexOf(name));
  return {
    set(name: string, ...v: number[]) {
      const p = place(name);
      if (v.length === 1) gl.uniform1f(p, v[0]);
      else if (v.length === 2) gl.uniform2f(p, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(p, v[0], v[1], v[2]);
      else gl.uniform4f(p, v[0], v[1], v[2], v[3]);
    },
    colours: (name: string, list: Rgb[]) => gl.uniform3fv(place(name), new Float32Array(list.flat())),
    picture(name: string, source: HTMLCanvasElement, single = false) {
      pick(name);
      if (single) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, source);
    },
    numbers(name: string, w: number, h: number, data: Float32Array) {
      pick(name);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, data);
    },
    draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    drop: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

export function river(root: HTMLElement, scene: HTMLElement, { still, onDay, onState }: RiverOptions): River {
  let canvas: HTMLCanvasElement | null = null;
  let paint: Awaited<ReturnType<typeof painter>> = null;
  let built = false;
  let gone = false; // destroyed, or there is no WebGL here

  // Layout, in css pixels.
  let [width, height, bank, water, unit, left, scale] = [0, 0, 0, 0, 1, 0, 1];
  let sharp = 1; // canvas pixels in a css pixel
  let quality = 1;
  const dot = { x: 0, y: 0, r: 0 };
  let gaps: number[] = []; // from each string to the one before it

  const water7 = strings();
  let time = 40;
  let hour = still ? 1 : 0; // 0 night, 1 day
  let wish = hour;
  let asked: boolean | null = null; // what the button says, until the visitor leaves
  let told = true;
  const pointer = { x: 0, y: 0, on: false, moved: 0, until: 0 };
  const last = { x: 0, y: 0 };
  const lens = { x: 0, y: 0, open: 0 };
  let drift = -1; // -1 waiting, 0 to 1 crossing the name, 2 done
  let boat = 0.66; // of the width
  let train = 0;
  let stir = 0;

  const rowAt = (k: number) => bank + water * ((k + 1) / 8) ** 1.6;

  function sheet(w: number, h: number, fit: number, draw: (c: CanvasRenderingContext2D) => void, use: (canvas: HTMLCanvasElement) => void) {
    const page = document.createElement('canvas');
    page.width = Math.ceil(w * fit);
    page.height = Math.ceil(h * fit);
    const c = page.getContext('2d', { alpha: false })!;
    c.scale(page.width / w, page.height / h);
    draw(c);
    use(page);
    page.width = page.height = 0; // gives the memory back now, not at the next collection
  }

  /** Everything that depends on the size of the page. */
  function build() {
    if (!paint || !canvas) return;
    const [w, h] = [scene.clientWidth, scene.clientHeight];
    // The stylesheet decides where the name stands; the drawing in the markup is already there.
    const name = scene.firstElementChild!;
    const { paddingLeft, paddingBottom } = getComputedStyle(name);
    const edge = parseFloat(paddingLeft);
    const room = Math.min(w - 2 * edge, 1900);
    const fit = density(w, h);
    [width, height, sharp, scale] = [w, h, fit, room / (NAME.right - NAME.left)];
    water = parseFloat(paddingBottom);
    bank = height - water;
    gaps = WIRES.map((_, k) => rowAt(k) - rowAt(k - 1));
    left = (width - room) / 2 - NAME.left * scale;
    unit = Math.max(width / 1310, 0.42 + width * 0.00033);
    dot.x = left + DOT.x * scale;
    dot.y = bank + DOT.y * scale;
    dot.r = DOT.r * scale;
    size();
    const p = paint;

    const city = planCity(width, unit, { x: dot.x, half: 5 * dot.r, low: -DOT.y * scale * 0.62 });
    const ground = (draw: typeof paintCity) => (c: CanvasRenderingContext2D) => {
      c.translate(0, CITY * unit);
      c.scale(unit, unit);
      draw(c, city);
    };
    sheet(width, CITY * unit, fit, ground(paintCity), (s) => p.picture('uCity', s));
    sheet(width, CITY * unit, fit, ground(paintLights), (s) => p.picture('uLights', s));
    const inName = (c: CanvasRenderingContext2D) => {
      c.translate(-BOX[0], -BOX[1]);
      c.fillStyle = '#fff';
      for (const l of letters) c.fill(new Path2D(l));
    };
    sheet(BOX[2], BOX[3], scale * fit, inName, (s) => p.picture('uMask', s, true));
    sheet(TRAIN.w, TRAIN.h, unit * fit, paintTrain, (s) => p.picture('uTrain', s));
    sheet(BOAT.w, BOAT.h, unit * fit, paintBoat, (s) => p.picture('uBoat', s));

    p.colours('uString', WIRES.map(rgb));
    p.set('uName', left, scale);
    p.set('uBank', bank);
    p.set('uWater', water);
    p.set('uUnit', unit);
    p.set('uSize', width, height);
    p.set('uDot', dot.x, dot.y);
    p.set('uDotR', dot.r);
    p.set('uEnd', ...rgb('#10191f'));
  }

  const density = (w: number, h: number) => Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(2.6e6 / (w * h)));

  /** The canvas alone, so a slow machine can be given fewer pixels without redrawing the layers. */
  function size() {
    if (!canvas || !paint) return;
    const px = Math.max(sharp * quality, 0.75);
    canvas.width = Math.round(width * px);
    canvas.height = Math.round(height * px);
    paint.set('uPx', canvas.width / width);
  }

  const visible = (box: DOMRect) => (window.innerHeight - box.top) / Math.min(box.height + root.offsetHeight - scene.offsetHeight, window.innerHeight * 0.96);

  function live(dt: number, now: number) {
    const box = scene.getBoundingClientRect();
    const seen = visible(box);
    if (!still) {
      time += dt;
      if (seen < 0.12) asked = null;
      wish = asked === null ? clamp((seen - 0.28) / 0.6) : +asked;
      hour += clamp(wish - hour, -dt / DUSK, dt / DAWN);
    }
    const day = asked ?? wish > 0.5;
    if (day !== told) onDay((told = day));

    // The pointer, wherever the page has scrolled to under it.
    const x = pointer.x - box.left;
    const y = pointer.y - box.top;
    const fresh = now - pointer.moved < 120;
    if (pointer.on && fresh && y > bank - 6 && y < height) {
      const steps = Math.min(8, Math.ceil(Math.hypot(x - last.x, y - last.y) / 12)) || 1;
      for (let n = 1; n <= steps; n++) {
        const px = last.x + ((x - last.x) * n) / steps;
        const py = last.y + ((y - last.y) * n) / steps;
        for (let k = 0; k < ROWS; k++) {
          const gap = (rowAt(k + 1) - rowAt(k)) * TUG + 1.5;
          const off = py - rowAt(k);
          if (Math.abs(off) < gap) water7.pull(k, (px / width) * (POINTS - 1), off * 0.9, 13 / (width / POINTS) / 2 + 1.2);
          else if (Math.abs(off) < gap * 2 && steps > 1) water7.push(k, (px / width) * (POINTS - 1), Math.sign(off) * -90 * unit);
        }
      }
    }
    last.x = x;
    last.y = y;

    const reach = clamp(width * 0.17, 90, 300);
    const over = (pointer.on || now < pointer.until) && y > bank - 720 * scale - 14 && y < bank + 60 * scale && x > left - 10 && x < left + NAME.right * scale + 40;
    let [tx, ty, want] = [x, y, over ? 1 : 0];
    // After sunrise the light crosses the name once by itself, unless the visitor has already led it there.
    if (over && lens.open > 0.85) drift = 2;
    else if (!still && drift < 0 && hour >= 1) drift = 0;
    if (drift >= 0 && drift < 1 && !over) {
      drift = Math.min(1, drift + dt / 5);
      const go = drift < 0.5 ? 2 * drift * drift : 1 - 2 * (1 - drift) ** 2;
      tx = dot.x - reach + go * (left + NAME.right * scale + reach * 1.2 - dot.x);
      ty = bank - (270 + 90 * Math.sin(drift * 9)) * scale;
      want = drift < 1 ? 1 : 0;
    }
    if (hour === 0 && drift === 1) drift = 2;
    if (want && lens.open < 0.04) [lens.x, lens.y] = [tx, ty];
    if (want) {
      const follow = 1 - Math.exp(-dt * 12);
      lens.x += (tx - lens.x) * follow;
      lens.y += (ty - lens.y) * follow;
    }
    lens.open += (want - lens.open) * (1 - Math.exp(-dt * (want ? 7 : 4.5)));
    if (!want && lens.open < 0.004) lens.open = 0;

    if (!still) {
      boat -= (dt * 9 * unit) / width;
      if (boat < -0.08) boat = 1.08;
      train += dt * 74;
      if (train > width / unit + 1500) train = -TRAIN.w - 60;
      if (Math.random() < dt * 1.4) water7.push(3, boat * POINTS, (Math.random() - 0.5) * 16 * unit);
    }
    stir = water7.step(dt);
    water7.write(time, width, unit, gaps);
    render(reach);
    return { settled: hour === wish && (lens.open === 0 || (want === 1 && pointer.on && Math.hypot(tx - lens.x, ty - lens.y) < 0.3 && lens.open > 0.995)) && stir < 0.12, calm: hour === wish && lens.open === 0 && stir < 0.8 };
  }

  function render(reach: number) {
    const p = paint!;
    let i = 0;
    while (i < TIMES.length - 2 && hour > TIMES[i + 1]) i++;
    const t = clamp((hour - TIMES[i]) / (TIMES[i + 1] - TIMES[i]));
    for (const { name, at } of LIGHT) p.set(name, ...(at[i].map((v, c) => v + (at[i + 1][c] - v) * t) as Rgb));

    // The sun climbs behind the stem of the i, slides in behind the moon, and only then does the moon let go.
    const climb = ramp(hour, 0.12, 0.76);
    const big = 1 + 0.75 * (1 - ramp(hour, 0.35, 0.8));
    p.set('uSun', dot.x, bank + dot.r * 2.2 + (dot.y - bank - dot.r * 2.2) * climb);
    p.set('uSunR', dot.r * big);
    p.set('uMoon', 1 - ramp(hour, 0.77, 0.95));
    p.set('uFront', ramp(hour, 0.7, 0.77));
    p.set('uBloom', ramp(hour, 0.08, 0.5) * (0.8 + 0.42 * Math.exp(-(((hour - 0.86) / 0.09) ** 2)) - 0.12 * ramp(hour, 0.9, 1)));
    p.set('uStars', 1 - ramp(hour, 0.1, 0.6));
    p.set('uFlood', 1 - ramp(hour, 0.2, 0.62));
    p.set('uLamps', 0.12 + 0.95 * ramp(hour, 0.2, 0.85));
    p.set('uMist', 0.3 + 0.45 * Math.sin(Math.PI * clamp(hour * 0.86)) ** 2);
    p.set('uTime', time);
    p.set('uLens', lens.x, lens.y, reach * (0.35 + 0.65 * lens.open), lens.open);
    p.set('uTrainAt', train);
    const at = boat * (POINTS - 1);
    p.set('uBoatAt', boat * width, rowAt(3) + water7.height(3, at), Math.atan(water7.slope(3, at)) * 0.9, unit * 0.92);
    p.numbers('uWave', POINTS, ROWS, water7.texels);
    p.draw();
  }

  // The loop runs only while the footer is on screen, at half pace when all that moves is the swell.
  let raf = 0;
  let before = 0;
  let onScreen = false;
  let odd = false;
  let calm = false;
  const pace = { sum: 0, n: 0, was: 0, stop: false };
  function frame(now: number) {
    raf = 0;
    if (!onScreen || !built) return;
    odd = !odd;
    if (!(calm && odd)) {
      const gap = before ? now - before : 16;
      before = now;
      const state = live(Math.min(gap / 1000, 0.05), now);
      calm = state.calm && !still;
      if (!calm) steady(gap);
      if (still && state.settled) {
        before = 0;
        return;
      }
    }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => {
    if (!raf && onScreen && built) raf = requestAnimationFrame(frame);
  };

  /** Fewer pixels if the machine cannot keep up, unless that turns out not to help. */
  function steady(gap: number) {
    if (pace.stop || gap > 120) return;
    pace.sum += gap;
    if (++pace.n < 40) return;
    const mean = pace.sum / pace.n;
    pace.sum = pace.n = 0;
    if (mean < 21) {
      pace.was = 0;
      return;
    }
    if (pace.was && mean > pace.was * 0.92) {
      quality = Math.min(1, quality / 0.8);
      pace.stop = true;
    } else {
      pace.was = mean;
      quality *= 0.8;
      if (quality < 0.5) pace.stop = true;
    }
    size();
  }

  const move = (event: PointerEvent) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!pointer.on) {
      const box = scene.getBoundingClientRect();
      last.x = event.clientX - box.left;
      last.y = event.clientY - box.top;
    }
    pointer.on = true;
    pointer.moved = performance.now();
    wake();
  };
  const leave = (event: PointerEvent) => {
    if (event.type === 'pointerup' && event.pointerType === 'mouse') return;
    pointer.on = false;
    // After a tap the lens stays long enough to be seen.
    pointer.until = event.type === 'pointerup' ? performance.now() + 900 : 0;
    wake();
  };

  async function start() {
    if (canvas || gone) return;
    canvas = document.createElement('canvas');
    canvas.addEventListener('webglcontextlost', lost);
    const made = await painter(canvas);
    if (gone) {
      made?.drop();
      return;
    }
    paint = made;
    if (!paint) {
      canvas = null;
      gone = true;
      onState('none');
      return;
    }
    build();
    water7.write(time, width, unit, gaps);
    render(100);
    built = true;
    scene.append(canvas);
    onState('live');
    wake();
  }
  function lost(event: Event) {
    event.preventDefault();
    canvas?.remove();
    canvas = paint = null;
    built = false;
    if (!gone) onState('waiting');
  }

  // Built a screen ahead of time, so the work is not done under the visitor's eyes.
  const near = new IntersectionObserver(([entry]) => entry.isIntersecting && start(), { rootMargin: '900px 0px' });
  const watch = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) {
      start();
      wake();
    } else {
      cancelAnimationFrame(raf);
      raf = before = 0;
      if (!still) {
        hour = 0;
        asked = null;
        drift = -1;
        lens.open = 0;
      }
    }
  });
  let timer = 0;
  const fit = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!built || (Math.abs(scene.clientWidth - width) < 1 && Math.abs(scene.clientHeight - height) < 1)) return;
      build();
      wake();
    }, 120);
  });
  onState(still ? 'none' : 'waiting');
  near.observe(scene);
  watch.observe(scene);
  fit.observe(scene);
  root.addEventListener('pointermove', move, { passive: true });
  root.addEventListener('pointerdown', move, { passive: true });
  for (const name of ['pointerleave', 'pointerup', 'pointercancel'] as const) root.addEventListener(name, leave);

  return {
    setDay(day) {
      asked = day;
      if (still) hour = wish = +day;
      wake();
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      near.disconnect();
      watch.disconnect();
      fit.disconnect();
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerdown', move);
      for (const name of ['pointerleave', 'pointerup', 'pointercancel'] as const) root.removeEventListener(name, leave);
      canvas?.removeEventListener('webglcontextlost', lost);
      canvas?.remove();
      paint?.drop();
      canvas = paint = null;
    },
  };
}
