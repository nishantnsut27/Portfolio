import { useEffect, useRef } from 'react';
import photo from '@/assets/nishant.webp';
import { useReducedMotion } from '@/lib/hooks';
import './portrait.css';

const PULL = 34; // how hard gravity brings it back
const DRAG = 1.7;
const MOST = 5; // degrees

/** The photo hangs on a wire by one clip. Brush past it and it swings. */
export const Portrait = () => {
  const print = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const node = print.current;
    if (still || !node) return;
    let angle = 0;
    let speed = 0;
    let raf = 0;
    let last = 0;
    let x: number | null = null;

    const frame = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      speed += (-PULL * angle - DRAG * speed) * dt;
      angle += speed * dt;
      const resting = Math.abs(angle) < 0.02 && Math.abs(speed) < 0.1;
      if (resting) angle = speed = 0;
      // Close to the limit it stiffens instead of stopping dead.
      node.style.transform = resting ? '' : `rotate(${(MOST * Math.tanh(angle / MOST)).toFixed(3)}deg)`;
      raf = resting ? 0 : requestAnimationFrame(frame);
    };
    const push = (by: number) => {
      speed = Math.max(-26, Math.min(26, speed + by));
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    // The print hangs below its clip, so a hand moving right swings it anticlockwise.
    const move = (e: PointerEvent) => {
      if (x !== null) push((x - e.clientX) * 0.16);
      x = e.clientX;
    };
    const leave = () => (x = null);
    const tap = (e: PointerEvent) => {
      const box = node.getBoundingClientRect();
      if (e.pointerType !== 'mouse') push(e.clientX < box.left + box.width / 2 ? -18 : 18);
    };
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerleave', leave);
    node.addEventListener('pointerdown', tap);
    return () => {
      cancelAnimationFrame(raf);
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerleave', leave);
      node.removeEventListener('pointerdown', tap);
      node.style.transform = '';
    };
  }, [still]);

  return (
    <figure className="portrait">
      <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0C35 13 70 18 100 18" />
      </svg>
      <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 18C30 18 65 14 100 4" />
      </svg>
      <span className="plug" aria-hidden="true" />
      <div ref={print} className="print">
        <img src={photo} alt="Nishant Raj, standing outdoors with a backpack" width={900} height={900} loading="lazy" decoding="async" draggable={false} />
        <p className="pen">{still ? 'Nishant' : 'brush past me, I swing'}</p>
      </div>
    </figure>
  );
};
