import { BOX, DOT } from '@/data/name';
import { BOAT, CITY, RAILS, TRAIN } from '@/lib/riverCity';

export const VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`;

const f = (v: number) => v.toFixed(3);

/**
 * One pass for everything. A pixel above the bank asks what is there; a pixel of the river first works out where the water
 * bends its line of sight and asks about that place instead, so whatever happens above is in the reflection too.
 * The scene is written out once, inside the loop: drivers take seconds to compile it once per call.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
out vec4 paint;

uniform vec2 uSize;     // css pixels
uniform float uPx;      // canvas pixels in one of them
uniform float uBank, uWater, uUnit, uTime;
uniform vec2 uName;     // where unit 0 of the name is, and how long a unit is
uniform sampler2D uCity, uLights, uMask, uWave, uTrain, uBoat;
uniform vec3 uSky0, uSky1, uSky2, uSky3, uHaze, uFar, uSight, uNear, uBridge, uHigh, uLow, uGlow, uDeep, uEnd, uCoach, uSunSkin, uMoonSkin, uSunLight;
uniform float uStars, uFlood, uLamps, uMist;
uniform vec2 uDot, uSun; // css pixels
uniform float uDotR, uSunR, uMoon, uFront, uBloom;
uniform vec4 uLens;      // x, y, radius, open
uniform vec3 uString[7]; // colours of the strings in the river
uniform vec4 uBoatAt;    // x, y, tilt, size
uniform float uTrainAt;

const vec3 INK = vec3(0.0863, 0.0980, 0.1059);
const vec3 LAMP = vec3(1.0, 0.78, 0.42);
const vec3 SUNLIT = vec3(0.933, 0.478, 0.122); // the orange of the sun

// Reading without mipmaps by name spares the compiler from working out derivatives inside every branch.
#define look(map, at) textureLod(map, at, 0.0)

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec4 nameAt(vec2 q) {
  vec2 u = vec2(q.x - uName.x, q.y - uBank) / uName.y;
  vec2 t = (u - vec2(${f(BOX[0])}, ${f(BOX[1])})) / vec2(${f(BOX[2])}, ${f(BOX[3])});
  if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec4(0.0);
  float ink = look(uMask, t).r;
  float aa = 0.6 / (uName.y * uPx);
  vec2 d = u - vec2(${f(DOT.x)}, ${f(DOT.y)});
  float disc = 1.0 - smoothstep(-aa, aa, length(d) - ${f(DOT.r)});
  float cover = max(ink, disc * max(uMoon, uFront));
  if (cover < 0.003) return vec4(0.0);

  vec3 face = mix(uLow, uHigh, smoothstep(0.0, 1.0, clamp(-u.y / 639.0, 0.0, 1.0)));
  vec2 away = q - uDot;
  float far = length(away);
  // Light from the dot of the i falls on the letters, most on the edges that face it.
  float edge = ink - look(uMask, t - away / max(far, 1.0) * 1.5 / uPx / (uName.y * vec2(${f(BOX[2])}, ${f(BOX[3])}))).r;
  face += uGlow * (exp(-far / (uDotR * 9.0)) + 1.6 * max(edge, 0.0) * exp(-far / (uDotR * 26.0)));
  if (disc > 0.0) {
    float seas = exp(-dot(d - vec2(-20.0, -18.0), d - vec2(-20.0, -18.0)) / 700.0) + 0.8 * exp(-dot(d - vec2(16.0, 14.0), d - vec2(16.0, 14.0)) / 420.0);
    vec3 moon = uMoonSkin * (1.0 - 0.09 * seas - 0.05 * smoothstep(20.0, 67.0, length(d - vec2(-14.0, -14.0))));
    vec3 sun = uSunSkin * (1.05 - 0.0011 * d.y) + vec3(0.0, -0.0006, 0.0) * d.y;
    // The moon slides off the sun, like the end of an eclipse.
    vec2 slid = d + vec2(1.0, 0.72) * (1.0 - uMoon) * 116.0;
    face = mix(face, mix(sun, moon, (1.0 - smoothstep(-aa, aa, length(slid) - 67.0)) * step(0.001, uMoon)), disc);
  }

  // Under the pointer the letters catch the sun: one colour, with no edge to it.
  float lit = uLens.w * (1.0 - smoothstep(0.0, 1.0, length(q - uLens.xy) / uLens.z));
  face = mix(face, SUNLIT, lit * 0.94);
  return vec4(face, cover);
}

/** Sky and city, without the name. Leaves in mist how thick the haze is there. */
vec3 backdrop(vec2 q, out float mist) {
  float up = uBank - q.y, a = clamp(up / uBank, 0.0, 1.0), h = up / uUnit;
  vec3 c = mix(uSky0, uSky1, smoothstep(0.0, 0.42, a));
  c = mix(c, uSky2, smoothstep(0.26, 0.7, a));
  c = mix(c, uSky3, smoothstep(0.58, 0.9, a));
  // The last of the night hangs on at the top, where the contact section ends.
  float night = smoothstep(0.76, 1.0, a);
  c = mix(c, INK, night);

  if (h > 60.0 && (uStars > 0.0 || a > 0.74)) {
    vec2 id = floor(q / 23.0);
    vec2 s = vec2(hash(id), hash(id + 71.0)) * 17.0 + 3.0;
    float big = hash(id + 13.0);
    float spark = 1.0 - smoothstep(0.35, 0.5 + big * big * 0.95, length(q - id * 23.0 - s));
    c += spark * max(uStars, 0.8 * smoothstep(0.74, 0.86, a) * (1.0 - smoothstep(0.93, 1.0, a))) * step(0.42, hash(id + 5.0)) * (0.35 + 0.65 * big) * (0.75 + 0.25 * sin(uTime * (0.6 + big) + big * 40.0)) * smoothstep(60.0, 170.0, h) * vec3(0.85, 0.92, 1.0);
  }

  float dm = length(q - uDot) / uDotR;
  vec3 halo = vec3(0.62, 0.72, 0.86) * uMoon * (1.0 - uBloom) * (0.34 * exp(-dm / 1.9) + 0.13 * exp(-dm / 7.0));
  vec2 ds = q - uSun;
  float sd = length(ds * vec2(0.72, 1.0)) / uDotR;
  float fire = 0.62 * exp(-sd / 2.3) + 0.42 * exp(-sd / 9.0);
  fire *= uBloom * (1.0 - smoothstep(0.5, 0.95, a));
  c += halo * (1.0 - night);
  c = mix(c, uSunLight, min(fire * 0.82, 0.95)) + uSunLight * fire * 0.16;
  float disc = 1.0 - smoothstep(-0.7, 0.7, (length(ds) - uSunR) * uPx);
  c = mix(c, uSunSkin * (1.12 - 0.12 * ds.y / uSunR), disc * step(0.001, uBloom));

  if (h < ${f(CITY)}) {
    vec2 t = vec2(q.x / uSize.x, 1.0 - h / ${f(CITY)});
    vec4 m = look(uCity, t), l = look(uLights, t);
    vec3 scatter = uSunLight * fire;
    c = mix(c, mix(uFar, uHaze, 0.2 + 0.6 * exp(-h / 70.0)) + scatter * 0.45, m.r);
    vec3 stone = mix(uSight, uHaze, 0.55 * exp(-h / 60.0)) * (1.0 - 0.2 * l.g) + scatter * 0.32;
    // Floodlit from below, brightest in the arches.
    float flood = uFlood * (0.3 + 0.55 * exp(-h / 120.0));
    stone = mix(stone, mix(vec3(0.42, 0.27, 0.13), vec3(0.86, 0.58, 0.27), exp(-h / 130.0)), flood);
    stone += uFlood * l.g * vec3(0.62, 0.4, 0.17) * (0.35 + 0.65 * exp(-h / 130.0));
    c = mix(c, stone, m.g);
    c = mix(c, mix(uNear, uHaze, 0.32 * exp(-h / 34.0)) + scatter * 0.16, m.b);
    c = mix(c, LAMP * 0.95, smoothstep(uLamps, uLamps + 0.08, l.r) * m.b * 0.85);
    c = mix(c, mix(uBridge, uHaze, 0.25 * exp(-h / 34.0)), l.b);
    vec2 r = vec2(q.x / uUnit - uTrainAt, ${f(RAILS + TRAIN.h)} - h) / vec2(${f(TRAIN.w)}, ${f(TRAIN.h)});
    if (r.x > 0.0 && r.x < 1.0 && r.y > 0.0 && r.y < 1.0) {
      vec4 k = look(uTrain, r);
      vec3 body = mix(uCoach, vec3(0.17, 0.38, 0.75), k.b * 0.85);
      c = mix(c, mix(body, mix(vec3(0.16, 0.25, 0.3), LAMP * 1.05, uFlood), k.g), k.r);
    }
  }
  float wisp = 0.62 + 0.38 * sin(q.x * 0.0061 / uUnit + uTime * 0.11 + 1.8 * sin(q.x * 0.0023 / uUnit - uTime * 0.07));
  mist = uMist * wisp * exp(-h / 26.0);
  return mix(c, uHaze, mist);
}

float restOf(float k) { return uWater * pow((k + 1.0) / 8.0, 1.6); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uPx - gl_FragCoord.y) / uPx;
  float d = p.y - uBank, near = clamp(d / uWater, 0.0, 1.0);
  bool wet = d > 0.0;

  // Where to look: straight ahead, or by way of the water.
  vec2 look0 = p, look1 = p, look2 = p;
  vec2 w = vec2(0.0);
  float z = 1.0 / (near + 0.2), X = (p.x - uSize.x * 0.5) * z * 0.011 / uUnit, r2 = 0.0;
  float crest = -1.0, off = 1e3, k = 0.0, lean = 0.0;
  if (wet) {
    float row = 8.0 * pow(near, 0.625) - 1.0;
    w = look(uWave, vec2(p.x / uSize.x, (row + 0.5) / 7.0)).rg;
    // The nearest string, and the last one passed on the way from the bank.
    for (int i = -1; i <= 1; i++) {
      float n = floor(row + 0.5) + float(i);
      if (n < 0.0 || n > 6.0) continue;
      vec2 s = look(uWave, vec2(p.x / uSize.x, (n + 0.5) / 7.0)).rg;
      float o = (d - restOf(n) - s.x) / sqrt(1.0 + s.y * s.y);
      if (o > 0.0) crest = max(crest, n);
      if (abs(o) < abs(off)) { off = o; k = n; lean = s.y; }
    }
    if (crest < 0.0 && row > 1.0) crest = floor(row) - 1.0;
    float r1 = sin(z * 11.0 + X * 1.1 + uTime * 0.9 + 1.7 * sin(X * 0.6 - uTime * 0.35));
    r2 = sin(z * 23.0 - X * 1.9 - uTime * 1.5 + 1.3 * sin(X * 1.3 + uTime * 0.5));
    float amp = (1.2 + 9.0 * near) * uUnit;
    vec2 q = vec2(p.x + w.y * 26.0 * uUnit + (r1 * 0.6 + r2 * 0.4) * amp + sin(crest * 2.4 + uTime * 0.4) * 9.0 * near * uUnit, uBank - max(0.6, d * 1.12 - w.x * 1.4 + r2 * amp * 0.5));
    // Two looks, further apart in the nearer water, smear the reflection the way small waves do.
    vec2 smear = vec2(0.12, 1.0) * (0.5 + 5.0 * near) * uUnit;
    look0 = q - smear;
    look1 = vec2(q.x + smear.x, min(q.y + smear.y, uBank - 0.3));
    look2 = p + vec2((r1 + r2) * 0.8 * uUnit + w.y * 8.0, w.x * 0.4);
  }
  // The third look is for the tail of the j, the only part of the name that stands in the water.
  float jx = (p.x - uName.x) / uName.y;
  bool tail = wet && jx > 4560.0 && d < 240.0 * uName.y;
  vec3 seen = vec3(0.0);
  vec4 stem = vec4(0.0);
  int looks = wet ? (tail ? 3 : 2) : 1;
  for (int i = 0; i < looks; i++) {
    vec2 q = i == 0 ? look0 : i == 1 ? look1 : look2;
    vec4 n = nameAt(q);
    if (i == 2) stem = n;
    else {
      float mist;
      vec3 c = backdrop(q, mist);
      seen += mix(c, mix(n.rgb, uHaze, 0.42 * mist), n.a) * (wet ? 0.5 : 1.0);
    }
  }
  vec3 c = seen;

  if (wet) {
    c = mix(seen, uDeep, 0.46 + 0.16 * near);
    // Every string is a crest, and the water falls away behind it.
    float from = restOf(crest), to = restOf(crest + 1.0);
    c *= 1.0 + 0.3 * (0.42 - clamp((d - from - w.x) / (to - from), 0.0, 1.0)) * smoothstep(0.02, 0.3, near);

    if (tail) {
      // It keeps a dark edge, or its own reflection would swallow it.
      vec2 t = (vec2(jx, d / uName.y) - vec2(${f(BOX[0])}, ${f(BOX[1])})) / vec2(${f(BOX[2])}, ${f(BOX[3])}), g = 26.0 / vec2(${f(BOX[2])}, ${f(BOX[3])});
      float dark = look(uMask, t + g * vec2(1.0, 0.3)).r + look(uMask, t - g * vec2(1.0, 0.3)).r + look(uMask, t - g * vec2(0.3, 1.0)).r + look(uMask, t - g * vec2(-0.7, 0.8)).r + look(uMask, t + g * vec2(-0.5, 0.7)).r;
      c = mix(c, uDeep * 0.8, min(dark * 0.3, 0.72));
      c = mix(c, mix(mix(stem.rgb, uHigh, 0.25), uDeep, 0.9 * near), stem.a);
    }

    // Sun or moon on the water, in short broken strokes.
    float lamp = max(uMoon * 0.5, uBloom);
    float dx = (p.x - uDot.x - w.y * 60.0) / ((9.0 + 52.0 * near) * uUnit);
    float dash = smoothstep(0.35, 0.95, r2 * 0.55 + sin(z * 31.0 + X * 2.7 + uTime * 2.1) * 0.6);
    vec3 shine = mix(vec3(0.72, 0.82, 0.95), uSunLight + vec3(0.25, 0.3, 0.2), uBloom);
    c += shine * lamp * exp(-dx * dx) * (0.12 + 0.75 * dash) * (1.0 - 0.5 * near);

    // The strings themselves: thin, lit from above, coming and going along their length.
    float thick = mix(0.45, 1.9, near) * max(uUnit, 0.75);
    if (abs(off) < thick + 14.0 * uUnit) {
      float line = 1.0 - smoothstep(-0.5, 0.5, (abs(off) - thick) * uPx);
      float glint = 0.5 + 0.5 * sin(p.x * 0.012 / uUnit + k * 2.1 + uTime * 0.3 + 2.0 * sin(p.x * 0.0043 / uUnit - uTime * 0.17 + k));
      float light = 0.55 + 0.6 * dot(uSky1, vec3(0.3, 0.55, 0.15)) + min(abs(lean) * 0.9, 0.35);
      float round_ = clamp(off / thick, -1.0, 1.0);
      vec3 wire = uString[int(k)] * light * (1.0 - 0.28 * round_) + (0.05 + 0.3 * glint * glint) * uSky0 * smoothstep(0.55, 0.0, abs(round_ + 0.4));
      float show = clamp(0.3 + 0.75 * glint + min(abs(lean) * 2.5, 0.5), 0.0, 1.0);
      c *= 1.0 - 0.25 * show * smoothstep(0.0, thick, off) * exp(-max(off - thick, 0.0) / (3.5 * uUnit)) * near;
      c = mix(c, wire, line * show);
    }
    c += 0.16 * uHaze * (1.0 - smoothstep(0.0, 1.6, d));
    c = mix(c, uEnd, smoothstep(0.76, 1.0, near));
  }

  vec2 b = (p - uBoatAt.xy) / uBoatAt.w;
  if (abs(b.x) < 90.0 && b.y > -80.0 && b.y < 80.0) {
    float sn = sin(uBoatAt.z), cs = cos(uBoatAt.z);
    vec2 g = vec2(cs * b.x + sn * b.y, cs * b.y - sn * b.x);
    vec2 size = vec2(${f(BOAT.w)}, ${f(BOAT.h)}), at = vec2(42.0, 36.0);
    // Its reflection first, wavering, then the boat.
    vec2 m = vec2(g.x + sin(b.y * 0.9 + uTime * 1.6) * b.y * 0.09, -g.y * 0.9);
    vec2 t = (m + at) / size;
    if (b.y > 0.0 && t.x > 0.0 && t.x < 1.0 && t.y > 0.0) c = mix(c, uNear * 0.75, look(uBoat, t).r * 0.55);
    float glow = uFlood * 0.9 + 0.1;
    vec2 lamp = g - vec2(-32.8, -18.0);
    c += LAMP * glow * (0.5 * exp(-length(lamp) / 7.0) + step(0.0, b.y) * 0.5 * exp(-abs(lamp.x + sin(b.y * 1.1 + uTime * 2.0) * 1.4) / 1.6 - b.y / 16.0));
    t = (g + at) / size;
    if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) {
      vec4 s = look(uBoat, t);
      c = mix(c, uNear * 0.62, s.r);
      c = mix(c, mix(vec3(0.85, 0.8, 0.7), vec3(1.0, 0.9, 0.62), uFlood), s.g);
    }
  }
  paint = vec4(c + (hash(gl_FragCoord.xy) - 0.5) / 170.0, 1.0);
}`;
