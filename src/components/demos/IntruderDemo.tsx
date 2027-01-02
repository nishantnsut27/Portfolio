import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/lib/hooks';
import { PERCH, ROOM, SENSOR, drawCat, drawJar, drawSensor, paintRoom } from '@/lib/kitchen';
import { drawWalker, strideOf } from '@/lib/walker';
import type { DemoProps } from '@/lib/wires';

// Distances are in room units: the room is 1180 wide and the person about 215 tall.
const DOOR = 92;
const COUNTER = 1026;
const ZONE = [372, 808] as const;
const LIMIT = 185; // units a second the sensor lets pass, a slow walk
const TOP = 720; // and a sprint
const START = 0;
const TOUR = 3.2;
// Slow the alert down so visitors can follow each event in the scene.
const CAPTURE_AT = 0.45;
const NOTIFY_AT = 1.1;
const FREEZE = 1.65;
const stages = ['Sensor', 'Camera', 'Phone'] as const;
type AlertStage = (typeof stages)[number] | 'Idle';

const toRoom = (percent: number) => DOOR + ((COUNTER - DOOR) * percent) / 100;
const toPercent = (x: number) => ((x - DOOR) / (COUNTER - DOOR)) * 100;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const PRINT = { width: 348, height: 261 };

type Photo = { id: number; shot: HTMLCanvasElement; triggeredAlarm: boolean };

/** Copies a photo out of memory. Nothing is encoded, so the shutter never holds up the page. */
const Print = ({ photo, label }: { photo: Photo; label: string }) => {
  const paper = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    paper.current?.getContext('2d')?.drawImage(photo.shot, 0, 0);
  }, [photo]);
  return <canvas ref={paper} {...PRINT} role="img" aria-label={label} />;
};

export const IntruderDemo = ({ onSignal }: DemoProps) => {
  const [sneak, setSneak] = useState(false);
  const [position, setPosition] = useState(START);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [caught, setCaught] = useState(0);
  const [returning, setReturning] = useState(false);
  const [escaped, setEscaped] = useState(false);
  const [alert, setAlert] = useState<AlertStage>('Idle');
  const stage = useRef<HTMLCanvasElement>(null);
  const trace = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const world = useRef({
    goal: DOOR,
    cap: TOP,
    /** Frozen in the flash, or running for the door. */
    busy: false,
    /** A key or the slider is being held. */
    down: false,
    /** Caught while holding: that press is over, and only a new one counts. */
    spent: false,
    wake: () => {},
  });
  const live = useRef({ onSignal, reduced });
  live.current = { onSignal, reduced };

  useEffect(() => {
    const canvas = stage.current;
    const strip = trace.current;
    const ctx = canvas?.getContext('2d');
    const line = strip?.getContext('2d');
    if (!canvas || !strip || !ctx || !line) return;

    const rooms = [document.createElement('canvas'), document.createElement('canvas')];
    const person = document.createElement('canvas');
    const inner = person.getContext('2d')!;
    const shade = document.createElement('canvas');
    const flat = shade.getContext('2d')!;
    let scale = 1; // device pixels to a room unit
    let view = ROOM.width; // how much of the room fits
    let ratio = 1;

    const w = world.current;
    let x = DOOR;
    let speed = 0;
    let facing = 1;
    let cycle = 0.05;
    let run = 0;
    let shock = 0;
    let treat = 0;
    let flash = 0;
    let felt = 0;
    let stunned = 0; // seconds left frozen in the light
    let fleeing = false;
    let count = 0;
    let photoId = 0;
    let quietCapture = false;
    let home = false; // reached the jar on this trip
    let time = 0;
    let camera = 0;
    let tour = 0; // seconds left of the opening look around, on screens too narrow for the whole room
    let raf = 0;
    let last = 0;
    let seen = false;
    let ink = 0;
    let held = false; // the room itself is being dragged
    const history = new Float32Array(240);

    const size = () => {
      ratio = Math.min(2, window.devicePixelRatio);
      const box = canvas.getBoundingClientRect();
      if (!box.width) return;
      canvas.width = Math.round(box.width * ratio);
      canvas.height = Math.round(box.height * ratio);
      scale = Math.max(canvas.height / ROOM.height, canvas.width / ROOM.width);
      view = canvas.width / scale;
      rooms.forEach((room, lit) => {
        room.width = Math.round(ROOM.width * scale);
        room.height = Math.round(ROOM.height * scale);
        const c = room.getContext('2d')!;
        c.scale(scale, scale);
        paintRoom(c, lit === 1);
      });
      person.width = person.height = shade.width = shade.height = Math.round(330 * scale);
      const s = strip.getBoundingClientRect();
      strip.width = Math.round(s.width * ratio);
      strip.height = Math.round(s.height * ratio);
      if (tour <= 0) camera = clamp(x - view / 2, 0, ROOM.width - view);
      draw();
    };

    const figure = (lit: number) => {
      const side = person.width;
      inner.setTransform(1, 0, 0, 1, 0, 0);
      inner.globalCompositeOperation = 'source-over';
      inner.clearRect(0, 0, side, side);
      inner.setTransform(scale * facing, 0, 0, scale, side / 2, 262 * scale);
      drawWalker(inner, { cycle, run, shock, treat, time });
      if (lit < 1) {
        // Night is a blue wash over everything he wears.
        inner.setTransform(1, 0, 0, 1, 0, 0);
        inner.globalCompositeOperation = 'source-atop';
        inner.fillStyle = `rgba(18,30,58,${0.56 * (1 - lit)})`;
        inner.fillRect(0, 0, side, side);
      }
    };

    /** His outline in one flat colour, for shadows and rim light. */
    const outline = (colour: string) => {
      flat.globalCompositeOperation = 'copy';
      flat.drawImage(person, 0, 0);
      flat.globalCompositeOperation = 'source-in';
      flat.fillStyle = colour;
      flat.fillRect(0, 0, shade.width, shade.height);
      return shade;
    };

    const scene = (c: CanvasRenderingContext2D, lit: number, left: number) => {
      const at = (v: number) => (v - left) * scale;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.drawImage(rooms[0], -left * scale, 0);
      if (lit > 0) {
        c.globalAlpha = lit;
        c.drawImage(rooms[1], -left * scale, 0);
        c.globalAlpha = 1;
      }
      c.setTransform(scale, 0, 0, scale, -left * scale, 0);
      drawCat(c, lit, clamp((x - PERCH.x) / 260, -1, 1), time);

      // The sensor watches through a dozen narrow slices, and it is crossing between them that it feels.
      if (lit < 1) {
        const alert = clamp(felt / LIMIT, 0, 1);
        const colour = alert > 0.75 ? '255,96,70' : '92,214,150';
        c.globalCompositeOperation = 'screen';
        for (let i = 0; i < 7; i++) {
          const a = ZONE[0] + ((ZONE[1] - ZONE[0]) * (i + 0.18)) / 7;
          const b = ZONE[0] + ((ZONE[1] - ZONE[0]) * (i + 0.82)) / 7;
          const beam = c.createLinearGradient(0, SENSOR.y, 0, ROOM.floor + 20);
          const strong = (0.2 + alert * 0.22) * (1 - lit);
          beam.addColorStop(0, `rgba(${colour},${strong})`);
          beam.addColorStop(1, `rgba(${colour},${strong * 0.28})`);
          c.fillStyle = beam;
          c.beginPath();
          c.moveTo(SENSOR.x, SENSOR.y + 2);
          c.lineTo(a, ROOM.floor + 22);
          c.lineTo(b, ROOM.floor + 22);
          c.fill();
        }
        c.globalCompositeOperation = 'source-over';
      }

      // Shadows: a soft one underfoot, and a hard one on the wall while the flash is on.
      c.fillStyle = `rgba(2,5,12,${0.5 - lit * 0.2})`;
      c.beginPath();
      c.ellipse(x, ROOM.floor + 21, 52, 6, 0, 0, 7);
      c.fill();
      c.setTransform(1, 0, 0, 1, 0, 0);
      const side = person.width;
      const px = at(x) - side / 2;
      const py = (ROOM.floor + 20) * scale - 262 * scale;
      figure(lit);
      if (lit > 0.05) {
        c.globalAlpha = 0.28 * lit;
        c.drawImage(outline('#1a1208'), px + clamp((x - SENSOR.x) * 0.12, -40, 40) * scale, py + 8 * scale);
        c.globalAlpha = 1;
      } else {
        // A thin edge of moonlight on the window side.
        c.globalAlpha = 0.75;
        c.drawImage(outline(x < 210 ? '#e59a4c' : '#9dbce6'), px + (x > 300 || x < 210 ? -1.4 : 1.4) * scale, py - 0.9 * scale);
        c.globalAlpha = 1;
      }
      c.drawImage(person, px, py);
      c.setTransform(scale, 0, 0, scale, -left * scale, 0);
      drawJar(c, clamp(treat * 1.6, 0, 1), lit, treat > 1);
      drawSensor(c, Math.max(flash, stunned > 0 ? 1 : 0));
    };

    const draw = () => {
      scene(ctx, flash, camera);
      if (flash > 0.55 && !live.current.reduced) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(255,255,255,${(flash - 0.55) * 1.3})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      const { width, height } = strip;
      line.clearRect(0, 0, width, height);
      const y = (v: number) => height * (0.88 - 0.62 * Math.min(1.25, v / LIMIT));
      line.strokeStyle = '#ff7a66';
      line.lineWidth = ratio;
      line.setLineDash([6 * ratio, 6 * ratio]);
      line.beginPath();
      line.moveTo(0, y(LIMIT));
      line.lineTo(width, y(LIMIT));
      line.stroke();
      line.setLineDash([]);
      line.strokeStyle = '#4cc27e';
      line.lineWidth = 2 * ratio;
      line.lineJoin = 'round';
      line.beginPath();
      for (let i = 0; i < history.length; i++) line.lineTo((i / (history.length - 1)) * width, y(history[(ink + i) % history.length]));
      line.stroke();
    };

    /** Capture the current pose in the simulated camera. */
    const lifted = document.createElement('canvas');
    const photograph = (triggeredAlarm: boolean) => {
      const shot = Object.assign(document.createElement('canvas'), PRINT);
      lifted.width = Math.round(340 * scale);
      lifted.height = Math.round(ROOM.height * scale);
      scene(lifted.getContext('2d')!, triggeredAlarm ? 1 : 0.35, clamp(x - 170, 0, ROOM.width - 340));
      shot.getContext('2d')!.drawImage(lifted, 0, 132 * scale, 340 * scale, 255 * scale, 0, 0, PRINT.width, PRINT.height);
      const id = ++photoId;
      setPhotos((all) => [{ id, shot, triggeredAlarm }, ...all].slice(0, 3));
      if (triggeredAlarm) setAlert('Camera');
    };

    const alarm = () => {
      count += 1;
      shock = 1;
      stunned = FREEZE;
      setAlert('Sensor');
      speed = 0;
      held = false;
      w.busy = true;
      setReturning(true);
      w.spent = w.down;
      setCaught(count);
      setEscaped(false);
      live.current.onSignal({ pulses: count, note: undefined });
    };

    const step = (dt: number) => {
      time += dt;
      if (stunned > 0) {
        const elapsed = FREEZE - stunned;
        stunned -= dt;
        flash = Math.max(0, flash - dt / 0.75);
        if (elapsed < CAPTURE_AT && FREEZE - stunned >= CAPTURE_AT) {
          flash = live.current.reduced ? 0 : 1;
          photograph(true);
        }
        if (elapsed < NOTIFY_AT && FREEZE - stunned >= NOTIFY_AT) setAlert('Phone');
        if (stunned <= 0) {
          // Straight back out of the door, and the walk starts over.
          fleeing = true;
          w.goal = DOOR;
          setPosition(START);
        }
      } else {
        shock = Math.max(0, shock - dt * 4);
        flash = Math.max(0, flash - dt / 0.75);
        const cap = fleeing ? TOP : w.cap;
        const want = clamp((w.goal - x) * 7, -cap, cap);
        speed += clamp(want - speed, -2600 * dt, 2600 * dt);
        if (Math.abs(w.goal - x) < 0.6 && Math.abs(speed) < 14) {
          speed = 0;
          x = w.goal;
        }
        x = clamp(x + speed * dt, DOOR, COUNTER);
        if (Math.abs(speed) > 6) facing = speed > 0 ? 1 : -1;
        const pace = clamp((Math.abs(speed) - 130) / 330, 0, 1);
        run += (pace - run) * (1 - Math.exp(-dt * 9));
        cycle = (cycle + (Math.abs(speed) * dt) / strideOf(run)) % 1;
        if (fleeing && x < DOOR + 4) {
          fleeing = false;
          w.busy = false;
          setReturning(false);
        }
        if (!speed && x < DOOR + 4) facing = 1; // at the door he always looks in
      }
      const inside = x > ZONE[0] && x < ZONE[1] && !fleeing && stunned <= 0;
      felt += ((inside ? Math.abs(speed) : 0) - felt) * (1 - Math.exp(-dt * 14));
      if (!inside) quietCapture = false;
      if (inside && felt > LIMIT) {
        alarm();
      } else if (inside && w.cap < TOP && !quietCapture && felt >= LIMIT * 0.45) {
        quietCapture = true;
        photograph(false);
        live.current.onSignal({ note: 'Tiptoe photo captured. Alarm stayed off.' });
      }
      history[ink] = Math.max(0, (stunned > FREEZE - 0.25 ? LIMIT * 1.25 : felt) + Math.sin(time * 31) * 2.4 + Math.sin(time * 17) * 2);
      ink = (ink + 1) % history.length;

      const arrived = x > COUNTER - 3 && Math.abs(speed) < 30;
      if (arrived && !home) {
        home = true;
        setEscaped(true);
        live.current.onSignal({ pulses: 0, note: 'You reached the cookies below the alarm threshold.' });
      }
      if (home && !arrived && x < COUNTER - 60) {
        home = false;
        setEscaped(false);
        live.current.onSignal({ note: "Walking back through the sensor zone." });
      }
      treat = arrived ? Math.min(2, treat + dt * 1.1) : Math.max(0, treat - dt * 4);
      if (arrived) facing = 1;

      const target = clamp(x + facing * view * 0.12 - view / 2, 0, ROOM.width - view);
      tour = speed ? 0 : Math.max(0, tour - dt);
      // The look around starts at the jar, waits there a moment and drifts back to the door.
      if (tour < TOUR - 0.9) camera += (target - camera) * (1 - Math.exp(-dt * (tour > 0 ? 1.7 : 5)));
    };

    const frame = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.04);
      last = now;
      step(dt);
      draw();
      // With reduced motion the room only moves when the visitor does.
      const quiet = live.current.reduced && x === w.goal && !speed && stunned <= 0 && !flash && !shock && (treat === 0 || treat === 2) && felt < 1;
      raf = seen && !quiet ? requestAnimationFrame(frame) : 0;
    };
    w.wake = () => {
      if (raf || !seen) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    let toured = false;
    const watch = new IntersectionObserver(
      ([entry]) => {
        seen = entry.isIntersecting;
        if (!toured && entry.intersectionRatio > 0.6) {
          toured = true;
          if (view < ROOM.width * 0.75 && !live.current.reduced && x === DOOR && w.goal === DOOR) {
            tour = TOUR;
            camera = ROOM.width - view;
          }
        }
        w.wake();
      },
      { threshold: [0, 0.65] },
    );
    const resize = new ResizeObserver(size);
    size();
    resize.observe(canvas);
    watch.observe(canvas);

    // Dragging anywhere in the room works as well as the slider.
    const follow = (e: PointerEvent) => {
      if (!held || w.busy) return;
      tour = 0;
      setAlert('Idle');
      const box = canvas.getBoundingClientRect();
      const to = camera + ((e.clientX - box.left) / box.width) * view;
      w.goal = clamp(to, DOOR, COUNTER);
      setPosition(toPercent(w.goal));
      w.wake();
    };
    const grab = (e: PointerEvent) => {
      if (w.busy || !e.isPrimary) return;
      held = true;
      canvas.setPointerCapture(e.pointerId);
      follow(e);
    };
    const drop = () => (held = false);
    canvas.addEventListener('pointerdown', grab);
    canvas.addEventListener('pointermove', follow);
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);

    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      resize.disconnect();
      canvas.removeEventListener('pointerdown', grab);
      canvas.removeEventListener('pointermove', follow);
      canvas.removeEventListener('pointerup', drop);
      canvas.removeEventListener('pointercancel', drop);
    };
  }, []);

  const walk = (percent: number) => {
    const w = world.current;
    if (w.busy || w.spent) return;
    setAlert('Idle');
    setPosition(percent);
    w.goal = toRoom(percent);
    w.wake();
  };
  const press = () => Object.assign(world.current, { down: true, spent: false });
  const release = () => Object.assign(world.current, { down: false, spent: false });

  const alarmPhoto = photos.find(photo => photo.triggeredAlarm);
  const message = alert === 'Sensor' ? 'Motion crossed the alarm threshold.'
    : alert === 'Camera' ? 'The camera captured a photo.'
    : alert === 'Phone' ? 'Caught on camera' + (caught > 1 ? ' ' + caught + ' times' : '') + '. The photo reached your phone.' +
      (returning ? ' Returning to the door…' : ' Try crossing again.')
    : escaped ? 'Cookie secured! The motion stayed below the alarm threshold.'
    : 'Keep the green line below the alarm threshold as you cross the shaded zone.';

  return (
    <div className="intruder">
      <div className="demo-row">
        <p className="ask">Use the slider or drag to reach the cookies. Tiptoe takes a quiet snapshot. Running past the threshold sends a phone alert.</p>
        <div className="demo-options" role="group" aria-label="Walking speed">
          {['Run', 'Tiptoe'].map((label, i) => (
            <button type="button" key={label} aria-pressed={sneak === Boolean(i)} onClick={() => {
              world.current.cap = i ? LIMIT * 0.8 : TOP;
              setSneak(Boolean(i));
            }}>{label}</button>
          ))}
        </div>
      </div>
      <div className="room-row">
        <div className="room">
          <div className="view">
            <canvas ref={stage} className="kitchen" aria-hidden="true" />
            <div className={`phone${alert === 'Phone' ? ' is-up' : ''}`} aria-hidden="true">
              <p>
                <b>Smart Intruder</b> now
              </p>
              <p>Intruder detected!</p>
              {alarmPhoto && <Print key={alarmPhoto.id} photo={alarmPhoto} label="" />}
            </div>
          </div>
          <div className="feel" aria-hidden="true">
            <div className="sensor-key"><span>Threshold</span><span>Motion</span></div>
            <canvas ref={trace} />
          </div>
          <div className="path">
            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={position}
              disabled={returning}
              aria-label="Walk across the kitchen"
              onChange={(e) => walk(Number(e.target.value))}
              onPointerDown={press}
              onPointerUp={release}
              onPointerCancel={release}
              onKeyDown={(e) => !e.repeat && press()}
              onKeyUp={release}
              onBlur={release}
            />
          </div>
        </div>
      </div>
      <ol className="alert-path" aria-label="Alert sequence">
        {stages.map((name, i) => (
          <li key={name} aria-current={name === alert ? 'step' : undefined}
            className={alert !== 'Idle' && i < stages.indexOf(alert) ? 'sent' : undefined}>
            {name}
          </li>
        ))}
      </ol>
      <div className="evidence">
        <p role="status">{message}</p>
        <ul aria-label="Photos taken">
          {photos.map((p) => (
            <li key={p.id}>
              <Print photo={p} label={p.triggeredAlarm ? 'The visitor caught in the flash' : 'The visitor tiptoeing through the sensor zone'} />
              <p>{p.triggeredAlarm ? 'Alarm photo' : 'Tiptoe snapshot · No alarm'}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
