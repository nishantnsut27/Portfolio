/** The person in the Smart Intruder kitchen. Feet at the origin, facing right, about 215 units tall. */

type Pose = {
  /** How far through a full step cycle, 0 to 1. */
  cycle: number;
  /** 0 creeps, 1 runs. */
  run: number;
  /** 0 walking, 1 caught in the light. */
  shock: number;
  /** 0 walking, 1 reaching into the jar, 2 eating. */
  treat: number;
  time: number;
};

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };

const THIGH = 50;
const SHIN = 49;
const UPPER = 35;
const FORE = 33;
const RAD = Math.PI / 180;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

const SKIN = ['#b87a50', '#8a5433'];
const SHIRT = ['#9dbbaa', '#6d8e7e'];
const JEANS = ['#4a608f', '#2d3c60'];
const HAIR = '#17181d';
const BAG = ['#39415c', '#232840'];

/** Distance covered by one cycle, so the feet can stay where they land. */
export const strideOf = (run: number) => mix(96, 235, run);

/** Joint in the middle of two bones. bend 1 points a knee forward, -1 an elbow back. */
function joint(a: Point, b: Point, first: number, second: number, bend: 1 | -1): Point {
  const d = Math.min(Math.hypot(b.x - a.x, b.y - a.y), first + second - 0.4);
  const turn = Math.acos(Math.min(1, Math.max(-1, (first * first + d * d - second * second) / (2 * first * d))));
  const angle = Math.atan2(b.y - a.y, b.x - a.x) - turn * bend;
  return { x: a.x + first * Math.cos(angle), y: a.y + first * Math.sin(angle) };
}

/** A tapering bone with round ends, lit from the front. */
function limb(ctx: Ctx, a: Point, ra: number, b: Point, rb: number, [light, dark]: string[]) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const nx = Math.sin(angle);
  const ny = -Math.cos(angle);
  const wide = Math.max(ra, rb);
  const shade = ctx.createLinearGradient(a.x - nx * wide, a.y - ny * wide, a.x + nx * wide, a.y + ny * wide);
  shade.addColorStop(0, dark);
  shade.addColorStop(0.62, light);
  shade.addColorStop(1, light);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(a.x, a.y, ra, angle + Math.PI / 2, angle - Math.PI / 2);
  ctx.arc(b.x, b.y, rb, angle - Math.PI / 2, angle + Math.PI / 2);
  ctx.closePath();
  ctx.fill();
}

const shape = (ctx: Ctx, path: string, fill: string | CanvasGradient) => {
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(path));
};
const stroke = (ctx: Ctx, path: string, colour: string, width: number) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke(new Path2D(path));
};
const across = (ctx: Ctx, from: number, to: number, a: string, b: string) => {
  const g = ctx.createLinearGradient(from, 0, to, 0);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
};

function shoe(ctx: Ctx, at: Point, pitch: number, far: boolean) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(pitch);
  shape(ctx, 'M-8 -6C-9 0 -10 5 -9 9L22 9C23 4 18 1 12 -1C8 -3 7 -5 6 -8Z', far ? '#b9b6ae' : '#efece4');
  shape(ctx, 'M-10 8H23V11.5Q23 12.5 21 12.5H-8Q-10 12.5 -10 11Z', far ? '#8d8a83' : '#ffffff');
  stroke(ctx, 'M1 5L6 -1M6 6L10 1', far ? '#b06422' : '#ee7a1f', 2.2);
  ctx.restore();
}

function hand(ctx: Ctx, wrist: Point, angle: number, open: number) {
  ctx.save();
  ctx.translate(wrist.x, wrist.y);
  ctx.rotate(angle);
  shape(ctx, 'M-4 -4.6Q3 -6 9 -4.4L10 3Q5 6 -3 4.4Z', SKIN[0]);
  // Four fingers and a thumb, spreading as the hand opens.
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(8.4, -3.3 + i * 2.1);
    ctx.rotate((i - 1.5) * 0.17 * open + (1 - open) * 0.5);
    stroke(ctx, 'M0 0H6.4', i % 2 ? SKIN[1] : SKIN[0], 2.5);
    ctx.restore();
  }
  stroke(ctx, `M3 -4L${7} ${-7 - open * 2}`, SKIN[0], 2.7);
  ctx.restore();
}

function head(ctx: Ctx, shock: number, treat: number, time: number) {
  const chew = treat > 1.5 ? Math.abs(Math.sin(time * 9)) : 0;
  const gape = Math.max(shock, chew * 0.35);
  shape(ctx, 'M-9 -6L-10 10L8 12L6 -4Z', across(ctx, -10, 9, SKIN[1], SKIN[0]));
  // Profile: forehead, brow, nose, lips, chin, jaw.
  shape(
    ctx,
    `M-13 -8C-17 -20 -14 -36 0 -37C8 -37.5 12.5 -33 12.6 -27C12.8 -25 12 -23.4 12.6 -21.6L18 -14.6C18.4 -13.4 17 -12.6 14.4 -12.4L15.8 -9.6L13.8 -8.4L${15.2 - gape} ${-6 + gape * 2.6}L13 ${-4 + gape * 3}C14.6 ${-1.6 + gape * 3} 13.4 ${2 + gape * 3} 9.6 ${2.6 + gape * 2.4}C4 3 -1 0 -4 -4Z`,
    across(ctx, -13, 16, SKIN[1], '#c98a5e'),
  );
  if (gape > 0.2) shape(ctx, `M14.4 -8.6L8.5 -7.6L13.4 ${-6 + gape * 3.4}Z`, '#5b2320');
  else stroke(ctx, 'M14.2 -8.2L9.8 -7.6', '#6b3a28', 1.1);
  stroke(ctx, 'M15 -11.4Q11.6 -11.6 9 -9.6', '#241c1c', 1.5);
  // Ear
  shape(ctx, 'M-4.6 -21C-1 -23 1.4 -19 -0.6 -14.6C-1.8 -12 -4.6 -12.6 -4.8 -15Z', SKIN[0]);
  stroke(ctx, 'M-3 -19Q-0.6 -18.4 -2 -15', SKIN[1], 1);
  // Eye and brow
  const wide = 2 + shock * 1.5;
  const blink = !shock && time % 3.7 < 0.12 ? 0.15 : 1;
  ctx.fillStyle = '#f6f3ec';
  ctx.beginPath();
  ctx.ellipse(8.8, -22, 3.1, wide * blink, 0.06, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#1c1310';
  ctx.beginPath();
  ctx.ellipse(10.1, -22, 1.6, Math.min(1.8, wide) * blink, 0, 0, 7);
  ctx.fill();
  stroke(ctx, `M5.4 ${-26.4 - shock * 2.6}Q9 ${-28.6 - shock * 2.4} 12.6 ${-26.2 - shock * 1.6}`, HAIR, 2);
  // Hair, short at the back with a sweep in front
  shape(
    ctx,
    'M-11 -4C-19 -12 -22 -30 -12 -39C-5 -46 9 -47 17 -41C20 -38.6 19.6 -35 17 -33.4C14 -34.6 12.8 -32 11.8 -29.8C6 -32.6 1.6 -31 0.4 -25.6L-0.8 -20.4C-2.8 -23 -5.4 -22 -5.6 -18.6C-5.8 -14 -7 -8 -11 -4Z',
    HAIR,
  );
  stroke(ctx, 'M-8 -39Q4 -44 14 -39M-13 -33Q-4 -40 6 -38.6', '#383b48', 1.2);
}

export function drawWalker(ctx: Ctx, pose: Pose) {
  const { cycle, shock, treat, time } = pose;
  const run = pose.run * (1 - shock);
  const reach = Math.min(1, treat);
  const eat = Math.max(0, treat - 1);
  const still = Math.max(shock, reach);
  const stride = strideOf(run);
  const duty = mix(0.64, 0.36, run);
  const step = stride * duty * (1 - reach * 0.75);
  const lift = mix(20, 40, run) * (1 - still);
  const breath = Math.sin(time * 2.1) * 0.8;

  const crouch = mix(15, 7, run) * (1 - reach) + shock * 9;
  const bob = Math.abs(Math.sin(cycle * Math.PI * 2)) * mix(2, 8, run) * (1 - still);
  const hip: Point = { x: 0, y: -(THIGH + SHIN + 9) + crouch - bob };
  const lean = (mix(15, 19, run) * (1 - still) - shock * 14 + reach * 6 * (1 - eat)) * RAD;

  const footAt = (offset: number) => {
    const p = (cycle + offset) % 1;
    let x: number;
    let up = 0;
    let pitch: number;
    if (p < duty) {
      const u = p / duty;
      x = (0.5 - u) * step;
      pitch = mix(24, u < 0.2 ? -12 : u > 0.62 ? mix(0, 42, (u - 0.62) / 0.38) : 0, Math.min(1, run * 2.4));
    } else {
      const w = (p - duty) / (1 - duty);
      x = mix(-0.5, 0.5, ease(w)) * step;
      up = Math.sin(w * Math.PI) * lift * (1 + run * 0.5 * (1 - w));
      pitch = mix(mix(24, 52, run), mix(24, -12, run), w);
    }
    pitch *= 1 - still;
    const heel = Math.sin(Math.max(0, pitch) * RAD) * 21;
    return { x: x + 1, y: -12 - up - heel, pitch: pitch * RAD };
  };

  const leg = (offset: number, far: boolean) => {
    const foot = footAt(offset);
    const top = { x: hip.x + (far ? 2 : -1), y: hip.y };
    const knee = joint(top, foot, THIGH, SHIN, 1);
    const cloth = far ? ['#33446a', '#1f2a47'] : JEANS;
    shoe(ctx, foot, foot.pitch, far);
    limb(ctx, knee, 9.6, foot, 6.6, cloth);
    limb(ctx, top, 14, knee, 9.8, cloth);
    if (!far) stroke(ctx, `M${knee.x - 5} ${knee.y - 4}Q${knee.x + 2} ${knee.y - 1} ${knee.x + 8} ${knee.y - 5}`, '#24304f', 1.3);
  };

  const up = { x: Math.sin(lean), y: -Math.cos(lean) };
  const spot = (forward: number, along: number): Point => ({
    x: hip.x + up.x * along - up.y * forward,
    y: hip.y + up.y * along + up.x * forward,
  });
  const shoulder = spot(0, 60 + breath * 0.4);

  const arm = (offset: number, far: boolean) => {
    const swing = Math.sin((cycle + offset) * Math.PI * 2);
    // Angles from straight down, forward positive: creeping hands hang in front, running arms pump.
    let raise = mix(46 + swing * 9, 4 + swing * 58, run);
    let bend = mix(62 - swing * 6, 92 + swing * 16, run);
    if (shock) {
      raise = mix(raise, far ? 118 : 104, shock);
      bend = mix(bend, far ? 62 : 84, shock);
    }
    let elbow: Point;
    let wrist: Point;
    const start = { x: shoulder.x + (far ? 4 : -2), y: shoulder.y + 3 };
    if (reach && !far) {
      const jar = { x: 62, y: -136 };
      const mouth = spot(21, 63);
      const goal = { x: mix(jar.x, mouth.x, ease(Math.min(1, eat))), y: mix(jar.y, mouth.y, ease(Math.min(1, eat))) };
      const from = { x: start.x + UPPER * Math.sin(raise * RAD), y: start.y + UPPER * Math.cos(raise * RAD) };
      const usual = { x: from.x + FORE * Math.sin((raise + bend) * RAD), y: from.y + FORE * Math.cos((raise + bend) * RAD) };
      const target = { x: mix(usual.x, goal.x, ease(reach)), y: mix(usual.y, goal.y, ease(reach)) };
      elbow = joint(start, target, UPPER, FORE, -1);
      const d = Math.atan2(target.y - elbow.y, target.x - elbow.x);
      wrist = { x: elbow.x + FORE * Math.cos(d), y: elbow.y + FORE * Math.sin(d) };
    } else {
      if (reach) {
        raise = mix(raise, 12, reach);
        bend = mix(bend, 18, reach);
      }
      elbow = { x: start.x + UPPER * Math.sin(raise * RAD), y: start.y + UPPER * Math.cos(raise * RAD) };
      wrist = { x: elbow.x + FORE * Math.sin((raise + bend) * RAD), y: elbow.y + FORE * Math.cos((raise + bend) * RAD) };
    }
    const skin = far ? ['#8a5a3a', '#64402a'] : SKIN;
    const cloth = far ? ['#6f9080', '#4f6e60'] : SHIRT;
    const along = Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x);
    // Creeping, the fingers droop; surprised, they spread.
    hand(ctx, wrist, along + mix(0.75, 0.1, run) * (1 - still), Math.max(shock, 0.35));
    if (eat > 0.02 && !far) {
      ctx.fillStyle = '#c98a45';
      ctx.beginPath();
      ctx.arc(wrist.x + Math.cos(along) * 15, wrist.y + Math.sin(along) * 15, 8, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#4a2a18';
      for (const [x, y] of [[-3, -2], [2, 2], [3, -4]]) ctx.fillRect(wrist.x + Math.cos(along) * 15 + x, wrist.y + Math.sin(along) * 15 + y, 2.4, 2.4);
    }
    limb(ctx, elbow, 6.4, wrist, 4.8, skin);
    limb(ctx, start, 8, elbow, 6.6, skin);
    const cuff = { x: mix(start.x, elbow.x, 0.62), y: mix(start.y, elbow.y, 0.62) };
    limb(ctx, start, 10.6, cuff, 9.8, cloth);
  };

  arm(0.5, true);
  leg(0.5, true);
  leg(0, false);

  ctx.save();
  ctx.translate(hip.x, hip.y);
  ctx.rotate(lean);
  // Backpack behind, then the shirt, then the strap over it.
  shape(ctx, 'M-10 -64C-24 -68 -36 -60 -38 -46L-39 -18C-39 -8 -30 -5 -12 -6Z', across(ctx, -39, -8, BAG[1], BAG[0]));
  stroke(ctx, 'M-37 -30Q-28 -27 -16 -28', '#171b2c', 1.6);
  shape(
    ctx,
    `M-14 9C-15 -10 -20 -40 -13 -60C-9 -69 6 -71 11 -63C${17 + breath * 0.5} -50 ${18 + breath * 0.5} -26 14 9Q0 13 -14 9Z`,
    across(ctx, -17, 18, SHIRT[1], SHIRT[0]),
  );
  stroke(ctx, 'M-9 2Q1 -3 10 1M-10 -12Q-4 -15 1 -13', '#5d7d6d', 1.2);
  stroke(ctx, 'M-5 -67C8 -62 12 -44 3 -28C-1 -20 -7 -17 -13 -16', BAG[1], 7);
  stroke(ctx, 'M5.6 -56L8.4 -48', '#d5362c', 6);
  ctx.translate(1, -69);
  ctx.rotate(-lean * 0.75 - shock * 0.12 + reach * 0.1);
  head(ctx, shock, treat, time);
  ctx.restore();

  arm(0, false);
}
