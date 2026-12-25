/**
 * Delhi, seen from across the Yamuna. Nothing here has a colour yet: every part is a mask in its own channel,
 * and the shader in river.ts lights it for the hour. Units are css pixels at a page width of 1265, ground at 0.
 */
type Shape = {
  /** Right halves of the outline, mirrored for the left. */
  half: string;
  /** Arches, bands and seams: lamplit at night, in shadow by day. */
  relief: string;
  lines?: string;
};

const arch = (x: number, w: number, y: number, h: number) =>
  `M${x - w} ${-y}V${-(y + h * 0.58)}Q${x - w} ${-(y + h * 0.84)} ${x} ${-(y + h)}Q${x + w} ${-(y + h * 0.84)} ${x + w} ${-(y + h * 0.58)}V${-y}Z`;
const arches = (from: number, step: number, n: number, w: number, y: number, h: number) =>
  Array.from({ length: n }, (_, i) => arch(from + i * step, w, y, h)).join('');

const QUTUB: Shape = {
  half: 'M0 0H31V-6H28L22.5 -118L27.5 -121V-126L21.5 -128L17.5 -186L22 -189V-194L16.5 -196L13.5 -240L17.5 -243V-247L11.5 -249L10 -270L13.5 -272V-276L8.8 -278L7 -296L9.5 -298V-302H5V-307H0Z',
  relief: 'M0 -40H25.6V-44H0ZM0 -78H23.8V-82H0ZM0 -154H19V-157H0ZM0 -218H14.6V-220.5H0Z',
  lines: 'M5 -8L4 -118M12 -8L9.6 -118M19 -8L15.6 -118M4 -128L3.2 -186M11 -128L8.6 -186M3 -196L2.6 -240M8 -196L6.6 -240',
};
const INDIA_GATE: Shape = {
  half: 'M0 -218Q15 -218 19 -209H28V-202H43V-193H60V-184H70V-179H77V-172H70V-66H72V-61H70V-8H75V0H25V-116A25 25 0 0 0 0 -141Z',
  relief: 'M25 0V-116A25 25 0 0 0 0 -141V-145A29 29 0 0 1 29 -116V0ZM40 0V-40A8 8 0 0 1 56 -40V0ZM0 -168H70V-171H0ZM0 -152H70V-154H0ZM45 -128A4 4 0 1 0 53 -128A4 4 0 1 0 45 -128Z',
};
const HUMAYUN: Shape = {
  half: 'M0 -226H1V-216Q3 -214 1 -211L2 -204C6 -196 15 -192 23 -185C39 -171 41 -152 32 -138V-120H33V-108H57V-104H64V-112H66V-122Q67 -131 75 -134L75.6 -140L76.4 -134Q84 -131 85 -122V-112H87V-104H94V-34H130V0H0Z',
  relief: `${arch(0, 17, 36, 60)}${arch(46, 7, 36, 32)}${arch(46, 7, 74, 24)}${arch(75, 9, 36, 32)}${arch(75, 9, 74, 24)}${arches(15, 15, 8, 4.5, 2, 23)}M0 -121H32V-123H0ZM0 -135H32V-137H0Z`,
  lines: 'M94 -34H0M30 -106V-36M62 -103V-36',
};
const JAMA: Shape = {
  half: 'M0 -250H1V-236Q3 -233 1 -230L2 -224C7 -213 17 -208 26 -200C43 -183 41 -160 29 -146V-130H31V-128H33V-86H52V-108H51C42 -120 43 -140 58 -151C65 -156 70 -161 71 -169L72 -183L73 -169C74 -161 79 -156 86 -151C101 -140 102 -120 93 -108H92V-86H125V-92H126L128 -150H124V-155H128.5L130 -206H126V-211H130V-223Q131 -232 137 -235L137.7 -246L138.4 -235Q144 -232 145 -223V-211H149V-206H145L146.5 -155H151V-150H147L149 -92V0H0Z',
  relief: `${arch(0, 17, 4, 98)}${arches(44, 18, 5, 6.5, 4, 58)}M33 -74H120V-76H33ZM0 -147H29V-149H0Z`,
  lines: 'M0 -150V-222M9 -150C15 -175 13 -195 3 -220M19 -150C32 -175 25 -195 5 -216M72 -110V-168M79 -110C85 -130 81 -145 74 -163M65 -110C59 -130 63 -145 70 -163M137.5 -94V-206M133 -94L133.6 -206M142 -94L141.4 -206',
};
/** The petals open outwards, the bud in the middle stays shut. */
const LOTUS: Shape = {
  half: 'M0 -188C28 -146 46 -78 36 0H0ZM8 0C10 -70 22 -128 50 -160C74 -116 80 -56 70 0ZM46 0C50 -52 64 -100 94 -124C114 -88 116 -40 106 0ZM82 0C92 -32 106 -56 136 -72C146 -44 140 -18 130 0Z',
  relief: 'M0 -188C28 -146 46 -78 36 0H31C40 -78 24 -140 0 -180ZM50 -160C74 -116 80 -56 70 0H65C74 -56 69 -112 48 -150ZM94 -124C114 -88 116 -40 106 0H101C110 -40 109 -84 91 -115ZM136 -72C146 -44 140 -18 130 0H125C134 -18 139 -42 131 -66Z',
  lines: 'M8 0C10 -70 22 -128 50 -160M46 0C50 -52 64 -100 94 -124M82 0C92 -32 106 -56 136 -72',
};

/** Small repeatable numbers, so the same roofs come back at every width. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Height of the drawing, and of the metro's rails. */
export const CITY = 318;
export const RAILS = 64;

type Paint = CanvasRenderingContext2D;
type Block = { x: number; w: number; h: number; prop: number; lamps: [number, number, number][] };
type Tree = { x: number; y: number; r: number };
type City = ReturnType<typeof planCity>;

/** `open` is the clearing where the sun comes up: nothing there is taller than `low`. All in css pixels. */
export function planCity(width: number, unit: number, open: { x: number; half: number; low: number }) {
  const w = width / unit;
  const roof = (x: number) => (open.low + Math.max(0, Math.abs(x * unit - open.x) - open.half) * 1.1) / unit;
  const row = (seed: number, min: number, max: number, thin: number, wide: number) => {
    const next = dice(seed);
    const blocks: Block[] = [];
    for (let x = -10; x < w + 10; ) {
      const bw = thin + next() * (wide - thin);
      const h = Math.min(min + next() ** 1.5 * (max - min), roof(x + bw / 2) * (0.75 + 0.25 * next()));
      const lamps: Block['lamps'] = [];
      for (let ly = 13; ly < h - 5; ly += 13) for (let lx = 6; lx < bw - 8; lx += 11) if (next() > 0.62) lamps.push([x + lx, ly, 0.35 + 0.65 * next()]);
      blocks.push({ x, w: bw + 0.6, h, prop: next(), lamps });
      x += bw;
    }
    return blocks;
  };
  const near = row(4127, 48, 112, 26, 66);
  const far = row(977, 84, 146, 16, 44);
  const next = dice(311);
  const trees: Tree[] = [];
  for (let x = 20; x < w; x += 60 + next() * 130) {
    const top = Math.min(40 + next() * 36, roof(x) * 0.62);
    for (let i = 0; i < 6; i++) trees.push({ x: x + (next() - 0.5) * 40, y: top * (0.55 + 0.45 * next()), r: 9 + next() * 9 });
  }
  const sights: [Shape, number, number][] =
    width >= 700
      ? [
          [HUMAYUN, 0.238, 0.97],
          [QUTUB, 0.352, 1],
          [LOTUS, 0.497, 1.12],
          [INDIA_GATE, 0.683, 1.12],
          [JAMA, 0.876, 0.98],
        ]
      : [
          [QUTUB, 0.375, 1],
          [INDIA_GATE, 0.548, 0.88],
          [JAMA, 0.848, 0.9],
        ];
  return { w, near, far, trees, sights };
}

const mirrored = (d: string, x: number, size: number) => {
  const path = new Path2D();
  for (const side of [-1, 1]) path.addPath(new Path2D(d), new DOMMatrix([side * size, 0, 0, size, x, 0]));
  return path;
};

/** Tanks, stairheads, aerials and dishes: what a Delhi roof is really made of. */
function roofTop(c: Paint, b: Block) {
  const x = b.x + b.w * (0.2 + b.prop * 0.4);
  if (b.prop < 0.34) {
    c.fillRect(x, -b.h - 6, 1.6, 6.5);
    c.fillRect(x + 9, -b.h - 6, 1.6, 6.5);
    c.fillRect(x - 1.5, -b.h - 17, 13.6, 11.5);
    c.fillRect(x + 1.5, -b.h - 19.5, 7.6, 3);
  } else if (b.prop < 0.6) {
    c.fillRect(x, -b.h - 11, Math.min(17, b.w * 0.45), 11.5);
  } else if (b.prop < 0.8) {
    c.fillRect(x, -b.h - 24, 1.2, 24.5);
    c.fillRect(x - 6, -b.h - 22, 13.2, 1.2);
    c.fillRect(x - 4, -b.h - 17, 9.2, 1.2);
  } else {
    c.beginPath();
    c.arc(x + 4, -b.h - 6, 6, 0.6, 3.7);
    c.fill();
    c.fillRect(x + 2, -b.h - 5, 1.4, 5.5);
  }
}

/** Red: the hazy rows behind. Green: the monuments. Blue: the roofs and trees on the bank. */
export function paintCity(c: Paint, city: City) {
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#f00';
  for (const b of city.far) c.fillRect(b.x, -b.h, b.w, b.h + 1);
  c.fillStyle = '#0f0';
  for (const [shape, at, size] of city.sights) c.fill(mirrored(shape.half, at * city.w, size));
  // One colour can be laid over itself, so roofs and leaves may overlap.
  c.globalCompositeOperation = 'lighten';
  c.fillStyle = '#00f';
  for (const b of city.near) {
    c.fillRect(b.x, -b.h, b.w, b.h + 1);
    c.fillRect(b.x - 0.8, -b.h - 2.4, b.w + 1.6, 1.8);
    roofTop(c, b);
  }
  c.beginPath();
  for (const t of city.trees) {
    c.moveTo(t.x + t.r, -t.y);
    c.arc(t.x, -t.y, t.r, 0, 7);
    c.rect(t.x - 1, -t.y, 2, t.y + 1);
  }
  c.fill();
}

/** Red: lit windows, each as bright as it is slow to be switched off. Green: relief on the monuments. Blue: the metro bridge. */
export function paintLights(c: Paint, city: City) {
  c.globalCompositeOperation = 'lighten';
  c.strokeStyle = 'rgb(0 130 0)';
  c.lineWidth = 1.2;
  c.fillStyle = '#0f0';
  for (const [shape, at, size] of city.sights) {
    c.fill(mirrored(shape.relief, at * city.w, size));
    if (shape.lines) c.stroke(mirrored(shape.lines, at * city.w, size));
  }
  for (const b of city.near)
    for (const [x, y, glow] of b.lamps) {
      c.fillStyle = `rgb(${Math.round(glow * 255)} 0 0)`;
      c.fillRect(x, -y - 7, 4.6, 6.6);
    }
  c.fillStyle = '#00f';
  c.fillRect(0, -RAILS, city.w, 7);
  c.fillRect(0, -RAILS - 3.4, city.w, 1.3);
  for (let x = 34; x < city.w; x += 104) {
    c.fillRect(x - 4, -RAILS, 8, RAILS);
    c.fill(new Path2D(`M${x - 17} ${-RAILS + 6}H${x + 17}L${x + 4} ${-RAILS + 16}H${x - 4}Z`));
  }
}

export const TRAIN = { w: 316, h: 21 };
export const BOAT = { w: 84, h: 44 };

/** Red: the body. Green: whatever gives light. Blue: the line's own colour. */
export function paintTrain(c: Paint) {
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x = 1 + i * 78.5;
    c.fillStyle = '#f00';
    c.beginPath();
    c.roundRect(x, 1, 77, 18.6, i === 0 ? [12, 2, 2, 3] : i === 3 ? [2, 12, 3, 2] : 2);
    c.fill();
    c.fillStyle = '#0f0';
    for (let k = 0; k < 5; k++) c.fillRect(x + (i === 0 ? 10 : 6) + k * 13.4, 5, 9, 6.4);
    c.fillStyle = '#00f';
    c.fillRect(x + 1, 14.2, 75, 2.2);
  }
}

/** A rower standing in the stern and a lamp on the bow. Waterline at y = 36, middle at x = 42. */
export function paintBoat(c: Paint) {
  c.globalCompositeOperation = 'lighten';
  c.fillStyle = '#f00';
  c.strokeStyle = '#f00';
  c.lineCap = 'round';
  c.fill(new Path2D('M4 26Q14 35 26 37.4H56Q70 35.4 80 23.4Q68 29.6 42 29.8Q16 29.8 4 26Z'));
  // The rower: legs, long shirt, arms on the pole, head, shawl.
  c.fill(new Path2D('M57.6 30L58.4 21L56.6 12.6Q57.4 9.4 60.6 9.4Q64 9.6 64.4 13L64 21.4L65.4 30H62.6L61.4 23L60.2 30Z'));
  c.beginPath();
  c.arc(60.4, 6.4, 2.7, 0, 7);
  c.fill();
  c.lineWidth = 1.7;
  c.stroke(new Path2D('M61 12.4L67.4 15.4M60.4 14L68.6 18.6'));
  c.lineWidth = 1.1;
  c.stroke(new Path2D('M65 3L75.4 42'));
  // Somebody sitting, and the stick the lamp hangs from.
  c.fill(new Path2D('M33 30Q32 21.6 37.4 20.4Q43 21 43.6 30Z'));
  c.beginPath();
  c.arc(37.6, 17.6, 2.5, 0, 7);
  c.fill();
  c.stroke(new Path2D('M12 29V14.6H9'));
  c.fillStyle = '#0f0';
  c.beginPath();
  c.roundRect(7.4, 15.4, 3.6, 5, 1.2);
  c.fill();
}
