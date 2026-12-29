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
      <svg className="portrait-mask" width="0" height="0" aria-hidden="true">
        <defs>
          <clipPath id="portrait-cut" clipPathUnits="objectBoundingBox">
            <path transform="scale(.0011111111)" d="M25 900 L40 806 Q56 649 168 601 L182 575 Q221 551 277 541 L303 532 L327 501 L345 490 L354 394 L351 361 Q328 368 330 300 Q329 276 341 265 L336 211 L337 177 Q331 138 379 114 L383 93 L389 99 Q403 54 439 54 Q472 40 511 65 L557 80 Q614 128 636 174 Q661 235 610 316 Q615 314 609 336 L594 380 Q591 405 568 408 L553 487 L566 501 L599 534 L625 556 Q680 563 730 597 L744 620 Q832 669 863 900 Z" />
          </clipPath>
        </defs>
      </svg>
      <div className="sun" aria-hidden="true" />
      <div className="portrait-photo">
        <img ref={image} src={photo} alt="Nishant Raj, standing outdoors with a backpack" width={900} height={900} loading="eager" decoding="async" draggable={false} />
        <canvas ref={layer} aria-hidden="true" width={GRID} height={GRID} />
      </div>
      <svg className="portrait-pixels" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="var(--signal)" d="M2 5h1v1H2zm2 2h2v2H4zM30 22h1v1h-1zM28 23h2v2h-2z" />
        <path fill="currentColor" d="M5 4h1v1H5zM30 25h1v1h-1z" />
        <path fill="var(--board)" d="M0 29h3v1H0zm3 1h2v3H3zm2-2h1v1H5zM7 31h1v2H7zm20-2h1v1h-1zm1 1h4v3h-4zm-3 1h1v1h-1z" />
      </svg>
      <button ref={replay} type="button" className="portrait-replay" aria-label="Pixelate Nishant’s portrait" hidden />
    </figure>
  );
};
