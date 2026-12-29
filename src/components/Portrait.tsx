import { useEffect, useRef } from 'react';
import photo from '@/assets/nishant.webp';
import { useReducedMotion } from '@/lib/hooks';
import './portrait.css';

const GRID = 32;
const FADE_MS = 180;

/** Only the translucent pixel layer is animated. The original image is always underneath. */
export const Portrait = () => {
  const image = useRef<HTMLImageElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  const still = useReducedMotion();

  useEffect(() => {
    const img = image.current;
    const canvas = layer.current;
    const button = replay.current;
    const ctx = canvas?.getContext('2d');
    if (still || !img || !canvas || !ctx || !button) return;

    const expires = new Float64Array(GRID * GRID);
    let pixels: ImageData;
    let frame = 0;
    let observer: IntersectionObserver | undefined;

    const paint = (now: number) => {
      let active = false;
      for (let i = 0; i < expires.length; i++) {
        const remaining = expires[i] - now;
        if (remaining > 0) active = true;
        pixels.data[4 * i + 3] = 255 * Math.min(1, Math.max(0, remaining / FADE_MS));
      }
      ctx.putImageData(pixels, 0, 0);
      frame = active ? requestAnimationFrame(paint) : 0;
    };

    const reveal = () => {
      observer?.disconnect();
      const now = performance.now();
      // A broken diagonal edge resolves into the original photograph.
      for (let i = 0; i < expires.length; i++) {
        const diagonal = (i % GRID) + Math.floor(i / GRID);
        expires[i] = now + FADE_MS + diagonal * 11 + Math.random() * 210;
      }
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const brush = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const box = button.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * GRID;
      const y = ((e.clientY - box.top) / box.height) * GRID;
      const now = performance.now();
      for (let row = Math.max(0, Math.floor(y) - 3); row <= Math.min(GRID - 1, Math.floor(y) + 3); row++) {
        for (let col = Math.max(0, Math.floor(x) - 3); col <= Math.min(GRID - 1, Math.floor(x) + 3); col++) {
          const distance = Math.hypot(col + 0.5 - x, row + 0.5 - y);
          if (distance > 3) continue;
          const i = row * GRID + col;
          expires[i] = Math.max(expires[i], now + (3 - distance) * 100 + Math.random() * 70);
        }
      }
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const prepare = () => {
      ctx.drawImage(img, 0, 0, GRID, GRID);
      pixels = ctx.getImageData(0, 0, GRID, GRID);
      button.hidden = false;
      button.addEventListener('click', reveal);
      button.addEventListener('pointermove', brush);
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) reveal();
        });
        observer.observe(img);
      } else reveal();
    };

    if (img.complete && img.naturalWidth) prepare();
    else img.addEventListener('load', prepare, { once: true });

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      img.removeEventListener('load', prepare);
      button.removeEventListener('click', reveal);
      button.removeEventListener('pointermove', brush);
      button.hidden = true;
      ctx.clearRect(0, 0, GRID, GRID);
    };
  }, [still]);

  return (
    <figure className="portrait">
      <div className="portrait-photo">
        <img ref={image} src={photo} alt="Nishant Raj, standing outdoors with a backpack" width={900} height={900} loading="eager" decoding="async" draggable={false} />
        <canvas ref={layer} aria-hidden="true" width={GRID} height={GRID} />
      </div>
      <svg className="portrait-pixels" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="currentColor" d="M25 0h1v1h-1zM27 1h2v2h-2zM31 5h1v1h-1zM29 7h1v1h-1zM0 26h1v1H0zM3 28h2v2H3zM6 31h1v1H6z" />
        <path fill="#ff822e" d="M30 0h1v1h-1zM29 4h1v1h-1zM1 30h1v1H1zM2 27h1v1H2z" />
        <path fill="var(--board)" d="M24 2h1v1h-1zM28 5h1v1h-1zM1 24h1v1H1zM5 29h1v1H5z" />
      </svg>
      <button ref={replay} type="button" className="portrait-replay" aria-label="Pixelate Nishant’s portrait" hidden />
    </figure>
  );
};
