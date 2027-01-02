/** The kitchen at night. Everything that never moves is painted once for the dark and once for the camera's flash. */

export const ROOM = { width: 1180, height: 400, floor: 356 };
export const SENSOR = { x: 590, y: 40 };
const JAR = { x: 1092, y: 250 };
export const PERCH = { x: 902, y: 128 };

type Ctx = CanvasRenderingContext2D;

export function paintRoom(ctx: Ctx, lit: boolean) {
  const c = (night: string, flash: string) => (lit ? flash : night);
  const { width, height, floor } = ROOM;
  const box = (x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const down = (y0: number, y1: number, a: string, b: string) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const glow = (x: number, y: number, r: number, inner: string, outer: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  box(0, 0, width, floor, down(0, floor, c('#101a2b', '#c9c1ac'), c('#1a2940', '#e2dac5')));
  // Floorboards run towards the viewer.
  box(0, floor, width, height - floor, down(floor, height, c('#16202f', '#a9835c'), c('#0b111b', '#8a6846')));
  ctx.strokeStyle = c('#0c131f', '#7b5b3b');
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = -600; x <= width + 600; x += 74) {
    ctx.moveTo(width / 2 + (x - width / 2) * 0.86, floor);
    ctx.lineTo(width / 2 + (x - width / 2) * 1.12, height);
  }
  ctx.stroke();
  box(0, floor - 11, width, 11, c('#0f1828', '#f3eee1'));

  // The door the visitor came through, with the hall light on behind it.
  box(18, 92, 104, floor - 92, c('#0c1320', '#8d6f4e'));
  box(27, 101, 86, floor - 101, down(101, floor, c('#e0913f', '#ffe1a8'), c('#7d4419', '#f2c27a')));
  ctx.fillStyle = c('#23334d', '#a5835e');
  ctx.beginPath();
  ctx.moveTo(27, 101);
  ctx.lineTo(66, 112);
  ctx.lineTo(66, floor + 8);
  ctx.lineTo(27, floor);
  ctx.fill();
  box(57, 236, 5, 12, c('#d9a24e', '#f0cf7d'), 2);
  if (!lit) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(92, 250, 210, 'rgba(224,140,58,0.34)', 'rgba(224,140,58,0)');
    ctx.fillStyle = 'rgba(226,142,60,0.26)';
    ctx.beginPath();
    ctx.moveTo(66, floor);
    ctx.lineTo(113, floor);
    ctx.lineTo(214, height);
    ctx.lineTo(70, height);
    ctx.fill();
    ctx.restore();
  }

  // Window with the moon in it
  box(206, 72, 150, 156, c('#0a1220', '#f6f1e4'), 3);
  const pane = down(80, 220, '#1d3a63', '#5d86a8');
  box(214, 80, 64, 140, pane);
  box(284, 80, 64, 140, pane);
  ctx.save();
  ctx.beginPath();
  ctx.rect(214, 80, 64, 140);
  ctx.rect(284, 80, 64, 140);
  ctx.clip();
  glow(316, 118, 70, 'rgba(238,242,230,0.55)', 'rgba(238,242,230,0)');
  ctx.fillStyle = '#f4f2e2';
  ctx.beginPath();
  ctx.arc(316, 118, 15, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#132842';
  ctx.fillRect(210, 196, 34, 30);
  ctx.fillRect(240, 184, 24, 40);
  ctx.fillRect(268, 200, 40, 30);
  ctx.fillRect(312, 190, 40, 40);
  ctx.fillStyle = '#f2bd1d';
  for (const [x, y] of [[248, 192], [256, 204], [320, 198], [334, 208], [222, 206]]) ctx.fillRect(x, y, 3.5, 4.5);
  ctx.restore();
  box(198, 226, 166, 8, c('#0a1220', '#efe8d6'), 2);
  for (const [x, flip] of [[196, 1], [366, -1]] as const) {
    ctx.save();
    ctx.translate(x, 62);
    ctx.scale(flip, 1);
    const cloth = ctx.createLinearGradient(-8, 0, 34, 0);
    cloth.addColorStop(0, c('#20304c', '#c9563f'));
    cloth.addColorStop(0.5, c('#2c4166', '#dd6c50'));
    cloth.addColorStop(1, c('#18253d', '#b24732'));
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(34, 0);
    ctx.quadraticCurveTo(30, 90, 12, 118);
    ctx.quadraticCurveTo(8, 150, 14, 196);
    ctx.lineTo(-10, 196);
    ctx.fill();
    ctx.restore();
  }
  box(180, 58, 202, 5, c('#3a4a66', '#7a5a3a'), 2);
  if (!lit) {
    // Moonlight falling in across the floor
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(122,162,206,0.2)';
    for (const x of [262, 346]) {
      ctx.beginPath();
      ctx.moveTo(x, floor);
      ctx.lineTo(x + 66, floor);
      ctx.lineTo(x + 126, height);
      ctx.lineTo(x + 46, height);
      ctx.fill();
    }
    ctx.restore();
  }

  // Clock and a shelf
  ctx.fillStyle = c('#0b1322', '#2b2b2b');
  ctx.beginPath();
  ctx.arc(452, 118, 25, 0, 7);
  ctx.fill();
  ctx.fillStyle = c('#31435f', '#fbf7ea');
  ctx.beginPath();
  ctx.arc(452, 118, 21, 0, 7);
  ctx.fill();
  ctx.strokeStyle = c('#0b1322', '#2b2b2b');
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(452, 118);
  ctx.lineTo(459, 107);
  ctx.moveTo(452, 118);
  ctx.lineTo(446, 133);
  ctx.stroke();
  box(676, 150, 128, 7, c('#0d1626', '#94714c'));
  const mugs = [c('#3a4d6e', '#2c62c0'), c('#53455f', '#d5362c'), c('#3f5a58', '#f2bd1d')];
  mugs.forEach((m, i) => {
    box(690 + i * 27, 131, 17, 19, m, 2);
    ctx.strokeStyle = m;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(708 + i * 27, 140, 5, -1.4, 1.4);
    ctx.stroke();
  });
  box(778, 134, 18, 16, c('#4a3a38', '#b96a40'), 2);
  ctx.fillStyle = c('#22443d', '#3d8b56');
  for (const [dx, dy, a] of [[0, 0, -0.5], [2, -4, 0], [4, 0, 0.5]]) {
    ctx.beginPath();
    ctx.ellipse(785 + dx, 125 + dy, 4.2, 12, a, 0, 7);
    ctx.fill();
  }

  // Fridge
  const steel = ctx.createLinearGradient(848, 0, 956, 0);
  steel.addColorStop(0, c('#22324b', '#dfe4e2'));
  steel.addColorStop(0.3, c('#35496a', '#f7f9f7'));
  steel.addColorStop(1, c('#18253b', '#bcc5c3'));
  box(848, 128, 108, floor - 134, steel, 5);
  box(848, 214, 108, 3, c('#0c1422', '#8f9a98'));
  box(858, 172, 4, 34, c('#0c1422', '#7e8987'), 2);
  box(858, 226, 4, 50, c('#0c1422', '#7e8987'), 2);
  box(900, 148, 17, 21, c('#5c6a52', '#f2e39b'));
  box(923, 156, 13, 13, c('#6d4a47', '#e58a7c'));
  box(854, floor - 6, 14, 6, c('#080d16', '#444'));
  box(936, floor - 6, 14, 6, c('#080d16', '#444'));

  // Wall cupboards, tiles, counter
  box(1000, 40, 180, 88, down(40, 128, c('#1d2c45', '#4f7f79'), c('#16233a', '#41706a')), 2);
  box(1088, 44, 2.5, 80, c('#0c1422', '#2f5751'));
  box(1078, 96, 3, 16, c('#51627f', '#e9d7a4'), 1);
  box(1097, 96, 3, 16, c('#51627f', '#e9d7a4'), 1);
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 8; col++)
      box(985 + col * 26 - (row % 2) * 13, 130 + row * 25, 24, 23, c(row % 2 === col % 2 ? '#1b2a43' : '#1e2e49', row % 2 === col % 2 ? '#f4f0e4' : '#ebe5d4'), 1);
  box(1006, JAR.y + 10, 174, floor - JAR.y - 10, down(JAR.y, floor, c('#1b2a43', '#4f7f79'), c('#131f33', '#3c6862')));
  box(1096, JAR.y + 22, 2.5, floor - JAR.y - 34, c('#0c1422', '#2f5751'));
  box(1082, JAR.y + 36, 3, 18, c('#51627f', '#e9d7a4'), 1);
  box(1106, JAR.y + 36, 3, 18, c('#51627f', '#e9d7a4'), 1);
  box(998, JAR.y, 182, 11, down(JAR.y, JAR.y + 11, c('#4c5f7e', '#d9b88b'), c('#25354f', '#a98457')), 2);
  // Kettle at the far end
  box(1144, JAR.y - 34, 28, 34, c('#2b3d5b', '#d5362c'), 6);
  ctx.strokeStyle = c('#0f1829', '#2b2b2b');
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(1158, JAR.y - 34, 11, Math.PI, 0);
  ctx.stroke();

  if (lit) {
    const fall = ctx.createRadialGradient(SENSOR.x, 120, 120, SENSOR.x, 160, 760);
    fall.addColorStop(0, 'rgba(20,16,8,0)');
    fall.addColorStop(1, 'rgba(20,16,8,0.5)');
    ctx.fillStyle = fall;
    ctx.fillRect(0, 0, width, height);
  } else {
    const dim = ctx.createLinearGradient(0, 0, 0, height);
    dim.addColorStop(0, 'rgba(4,8,16,0.42)');
    dim.addColorStop(0.4, 'rgba(4,8,16,0)');
    dim.addColorStop(1, 'rgba(4,8,16,0.3)');
    ctx.fillStyle = dim;
    ctx.fillRect(0, 0, width, height);
  }
}

/** Glass jar with cookies in it. lid runs from 0, shut, to 1, lying beside it. */
export function drawJar(ctx: Ctx, lid: number, lit: number, taken: boolean) {
  ctx.save();
  ctx.translate(JAR.x, JAR.y);
  const cookie = lit > 0.5 ? '#c98a45' : '#8a5f3a';
  const chip = lit > 0.5 ? '#4a2a18' : '#2b1b17';
  const pile = [[-10, -7], [2, -6], [12, -8], [-6, -17], [7, -18], [-12, -27], [1, -28], [11, -30]].slice(0, taken ? 7 : 8);
  for (const [x, y] of pile) {
    ctx.fillStyle = cookie;
    ctx.beginPath();
    ctx.ellipse(x, y, 8.6, 6.4, x * 0.05, 0, 7);
    ctx.fill();
    ctx.fillStyle = chip;
    ctx.fillRect(x - 4, y - 2, 2.4, 2.2);
    ctx.fillRect(x + 1.5, y + 1, 2.4, 2.2);
    ctx.fillRect(x + 2, y - 4, 2, 2);
  }
  const glass = ctx.createLinearGradient(-23, 0, 23, 0);
  glass.addColorStop(0, 'rgba(214,232,244,0.42)');
  glass.addColorStop(0.2, 'rgba(214,232,244,0.08)');
  glass.addColorStop(0.75, 'rgba(214,232,244,0.05)');
  glass.addColorStop(1, 'rgba(214,232,244,0.3)');
  ctx.fillStyle = glass;
  ctx.strokeStyle = 'rgba(214,232,244,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-17, -46);
  ctx.quadraticCurveTo(-24, -42, -23, -34);
  ctx.lineTo(-22, -3);
  ctx.quadraticCurveTo(-22, 0, -18, 0);
  ctx.lineTo(18, 0);
  ctx.quadraticCurveTo(22, 0, 22, -3);
  ctx.lineTo(23, -34);
  ctx.quadraticCurveTo(24, -42, 17, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.translate(lid * 40, -46 - Math.sin(Math.min(1, lid) * Math.PI) * 26 + lid * 40);
  ctx.rotate(lid * 0.5 * (1 - lid) * 4);
  ctx.fillStyle = lit > 0.5 ? '#ee7a1f' : '#9c5526';
  ctx.beginPath();
  ctx.roundRect(-20, -8, 40, 9, 3);
  ctx.roundRect(-6, -14, 12, 7, 3);
  ctx.fill();
  ctx.restore();
}

// The outline is made on first use: the prerender has no Path2D.
const CAT =
  'M4 54.5V11Q4 5 9 8L19 15Q26 11 31 11Q53 12 53 34.5V54.5A6.5 6.5 0 0 1 46.5 61H43A6.5 6.5 0 0 1 36.5 54.5V50A8 8 0 0 0 20.5 50V54.5A6.5 6.5 0 0 1 14 61H10.5A6.5 6.5 0 0 1 4 54.5Z';
let cat: Path2D | undefined;
/** The cat from the logo watches from the top of the fridge. look is where the visitor is, -1 to 1. */
export function drawCat(ctx: Ctx, lit: number, look: number, time: number) {
  ctx.save();
  ctx.translate(PERCH.x - 17, PERCH.y - 37);
  ctx.scale(0.6, 0.6);
  const colour = lit > 0.5 ? '#ee7a1f' : '#0a101b';
  ctx.strokeStyle = colour;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(52, 52);
  ctx.quadraticCurveTo(72, 54, 70 + Math.sin(time * 1.6) * 5, 30);
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fill((cat ??= new Path2D(CAT)));
  const open = time % 4.3 < 0.16 ? 0.12 : 1;
  for (const x of [20, 39]) {
    ctx.fillStyle = lit > 0.5 ? '#16191b' : '#f2d36b';
    ctx.beginPath();
    ctx.ellipse(x, 31, 6, 6 * open, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = lit > 0.5 ? '#f8f9f6' : '#0a101b';
    ctx.beginPath();
    ctx.ellipse(x + look * 2.4, 31, lit > 0.5 ? 1.8 : 1.9, (lit > 0.5 ? 1.8 : 4.4) * open, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

/** ESP32-CAM board with the motion sensor's white dome under it. */
export function drawSensor(ctx: Ctx, alarm: number) {
  const { x, y } = SENSOR;
  ctx.save();
  ctx.translate(x, 0);
  // Jumper wires up to the ceiling, in the page's own colours.
  ['#7a4a2b', '#d5362c', '#ee7a1f', '#f2bd1d'].forEach((colour, i) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13 + i * 8.6, 9);
    ctx.quadraticCurveTo(-15 + i * 10, 3, -22 + i * 14, -2);
    ctx.stroke();
  });
  ctx.fillStyle = '#1f6b46';
  ctx.beginPath();
  ctx.roundRect(-27, 7, 54, 24, 2.5);
  ctx.fill();
  ctx.fillStyle = '#d9b45a';
  for (let i = 0; i < 9; i++) ctx.fillRect(-24 + i * 5.6, 8.4, 2.4, 2.4);
  ctx.fillStyle = '#0d1311';
  ctx.beginPath();
  ctx.roundRect(-22, 14, 15, 13, 2);
  ctx.fill();
  ctx.fillStyle = '#2f4a6e';
  ctx.beginPath();
  ctx.arc(-14.5, 20.5, 4, 0, 7);
  ctx.fill();
  ctx.fillStyle = alarm > 0.02 ? '#ff4a3a' : '#4cc27e';
  ctx.beginPath();
  ctx.arc(19, 20, 2.6, 0, 7);
  ctx.fill();
  const dome = ctx.createRadialGradient(-4, y - 7, 1, 0, y - 6, 17);
  dome.addColorStop(0, '#ffffff');
  dome.addColorStop(1, '#a9b4bb');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(0, y - 9, 13, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,86,98,0.5)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const a of [-8, -3, 3, 8]) {
    ctx.moveTo(a * 0.6, y - 9);
    ctx.lineTo(a, y + 1 - Math.abs(a) * 0.35);
  }
  ctx.stroke();
  ctx.restore();
}
