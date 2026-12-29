import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/lib/hooks';
import './logo.css';

/** The site's logo: a lowercase n that is also a cat, with a cable for a tail. The same drawing is in public/favicon.svg, without the tail. */
export const Logo = () => {
  const link = useRef<HTMLAnchorElement>(null);
  const still = useReducedMotion();

  // The eyes follow the pointer, but only while the logo is on screen.
  useEffect(() => {
    const node = link.current;
    if (!node || still) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const look = () => {
      frame = 0;
      const box = node.getBoundingClientRect();
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height / 2);
      const reach = Math.max(180, Math.hypot(dx, dy));
      node.style.setProperty('--look-x', (dx / reach).toFixed(2));
      node.style.setProperty('--look-y', (dy / reach).toFixed(2));
    };
    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(look);
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
    };
    const seen = new IntersectionObserver(([entry]) => {
      stop();
      if (!entry.isIntersecting) return;
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerdown', move, { passive: true });
    });
    seen.observe(node);
    return () => {
      seen.disconnect();
      stop();
      cancelAnimationFrame(frame);
      node.style.removeProperty('--look-x');
      node.style.removeProperty('--look-y');
    };
  }, [still]);

  return (
    <a className="logo" href="/" aria-label="Nishant Raj, home" ref={link}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <g className="logo-tail">
          <path d="M44 51H51.1A7.5 7.5 0 0 0 58.6 43.5V28" fill="none" stroke="var(--signal)" strokeWidth="5.6" />
          <rect x="54.2" y="17" width="8.8" height="12" rx="1.2" fill="#16191b" />
          <rect x="57" y="19.4" width="3.2" height="4.2" fill="#c9b36b" />
        </g>
        <path
          d="M3 54.5V11.4C3 4.2 7.8 3.4 11.4 7.2L16.6 12.6C18.6 14.7 20.6 14.4 22.6 13.3C25.2 11.8 28 11 31 11C41.6 11 50 20.6 50 32.5V54.5A6.5 6.5 0 0 1 43.5 61H41.5A6.5 6.5 0 0 1 35 54.5V50A8.5 8.5 0 0 0 18 50V54.5A6.5 6.5 0 0 1 11.5 61H9.5A6.5 6.5 0 0 1 3 54.5Z"
          fill="var(--signal)"
        />
        <path d="M6.4 18.4V11.8C6.4 8.8 8.2 8.6 9.8 10.3L13.4 14.2C10.6 14.8 8 16.2 6.4 18.4Z" fill="#ffb482" />
        <g className="logo-cheeks" fill="#ffb482">
          <ellipse cx="8.9" cy="36.8" rx="3" ry="2.4" />
          <ellipse cx="44.1" cy="36.8" rx="3" ry="2.4" />
        </g>
        <g className="logo-eyes">
          {[16.5, 36.5].map((cx) => (
            <g key={cx} fill="#fff">
              <circle cx={cx} cy="28.8" r="6.2" fill="#16191b" />
              <circle cx={cx + 2.1} cy="26.6" r="2.2" />
              <circle cx={cx - 2.2} cy="31.3" r="1.1" />
            </g>
          ))}
        </g>
        <g fill="none" stroke="#16191b" strokeLinecap="round" strokeLinejoin="round">
          <path className="logo-smile" d="M11.3 30.8Q16.5 23.6 21.7 30.8M31.3 30.8Q36.5 23.6 41.7 30.8" strokeWidth="2.4" />
          <path className="logo-mouth" d="M23.1 33.7Q24.8 36.4 26.5 33.7Q28.2 36.4 29.9 33.7" strokeWidth="1.5" />
        </g>
      </svg>
      <span lang="hi" aria-hidden="true">निशांत</span>
    </a>
  );
};
