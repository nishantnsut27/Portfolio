import { useEffect, useRef } from 'react';
import { ActionLink } from '@/components/ActionLink';
import { person } from '@/data/content';

const Kite = () => {
  const kite = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = kite.current!;
    const hero = button.parentElement!;
    // Restore the breakpoint's starting spot when the artwork changes size.
    const observer = new ResizeObserver(() => {
      button.getAnimations().forEach(animation => animation.cancel());
      button.style.removeProperty('left');
      button.style.removeProperty('top');
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  const fly = () => {
    const button = kite.current!;
    const hero = button.parentElement!;
    const sky = hero.getBoundingClientRect();
    const start = button.getBoundingClientRect();
    const blocked = Array.from(document.querySelectorAll('.home .top, .home .delhi, .hero-links a, .orbit i'))
      .filter(el => Number(getComputedStyle(el).opacity) > 0)
      .map(el => el.getBoundingClientRect());
    // Measure the actual text lines, since the title element spans the whole hero.
    const range = document.createRange();
    hero.querySelectorAll('.hello, h1, .hero-intro').forEach(el => {
      range.selectNodeContents(el);
      blocked.push(...Array.from(range.getClientRects()));
    });

    const compact = sky.width < 500 && sky.height <= 700;
    const ceiling = blocked[0].bottom - sky.top + (compact ? 4 : 15);
    const floor = sky.height * (compact ? .73 : .69) - start.height;
    const linksEnd = hero.querySelector('.hero-links')!.getBoundingClientRect().bottom - sky.top;
    const title = hero.querySelector('h1')!.getBoundingClientRect().top - sky.top;
    for (let attempt = 0; attempt < 100; attempt++) {
      const below = compact && attempt % 2 === 0;
      const edge = below ? sky.width * .17 : 12;
      const x = edge + Math.random() * (sky.width - start.width - 2 * edge);
      // Small screens have a narrow strip of open sky above the title.
      const min = below ? linksEnd + 9 : ceiling;
      const max = compact && !below ? Math.min(ceiling + 3, title - start.height) : floor;
      const y = min + Math.random() * Math.max(0, max - min);
      const left = sky.left + x, top = sky.top + y;
      const dx = start.left - left, dy = start.top - top;
      if (Math.hypot(dx, dy) < Math.min(180, sky.width * (attempt < 50 ? .24 : .12))) continue;
      if (blocked.some(r => left < r.right + 10 && left + start.width > r.left - 10 &&
        top < r.bottom + (compact ? 3 : 14) && top + start.height > r.top - (compact ? 0 : 6))) continue;

      button.getAnimations().forEach(animation => animation.cancel());
      button.style.left = x + 'px';
      button.style.top = y + 'px';
      button.style.color = ['#e64121', '#b53465', '#ee691d', '#cb2450'][Math.floor(Math.random() * 4)];
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const lift = Math.max(0, Math.min(24 + Math.random() * 80, y + dy / 2 - ceiling));
      const path = Array.from({ length: 17 }, (_, index) => {
        const t = index / 16;
        const arc = 4 * t * (1 - t);
        const tx = dx * (1 - t);
        const ty = dy * (1 - t) - lift * arc;
        return { transform: 'translate(' + tx + 'px, ' + ty + 'px) rotate(' + (-Math.sign(dx) * 19 * arc) + 'deg)' };
      });
      button.animate(path, { duration: 700 + Math.min(950, Math.hypot(dx, dy)), easing: 'ease-in-out' });
      return;
    }
  };

  return (
    <button className="kite" ref={kite} type="button"
      aria-label="Fly the kite to a new spot" title="Fly the kite" onClick={fly}>
      <svg viewBox="0 0 40 53" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M20 28Q27 34 14 40T15 51" fill="none" stroke="#752d42" />
        <path fill="#be273c" d="M18 34h6v3h-6zM9 43h6v3H9z" />
        <path fill="#61203b" d="M20 1 37 18 20 31 3 18Z" />
        <path fill="currentColor" d="M20 3 35 18 20 29 5 18Z" />
        <path fill="#ffedac" d="m20 3 15 15-15-5zM5 18l15-5v16z" />
        <path fill="#65203e" d="m20 29-4 4h8zM19 2h1v27h-1z" />
      </svg>
    </button>
  );
};

export const Hero = () => (
  <section id="top" className="hero" tabIndex={-1}>
    <div className="skyline" aria-hidden="true">
      <div className="scene at-sunrise" />
      <div className="scene at-morning" />
      <div className="scene at-day" />
      <div className="scene at-afternoon" />
      <div className="scene at-sunset" />
      <div className="scene at-night" />
      <div className="air"><i /><i /><i /></div>
      <div className="windows"><i /><i /><i /></div>
    </div>
    <div className="live-sky" aria-hidden="true" />
    <div className="orbit" aria-hidden="true">
      <i className="solar-disc" />
      <i className="moon-disc" />
    </div>
    <div className="starlight" aria-hidden="true"><i /><i /><i /><b /></div>
    <div className="hero-body">
      <p className="hello">Hey, I’m</p>
      <h1>Nishant Raj</h1>
      <p className="hero-intro">
        I study electronics at NSUT Delhi and build web apps, AI tools and the occasional circuit.
      </p>
      <p className="hero-links">
        <ActionLink href="/contact" tone="primary">Write to me</ActionLink>
        {person.resume && <ActionLink href={person.resume}>Résumé</ActionLink>}
        {person.links.slice(0, 2).map(({ label, href }) => (
          <ActionLink key={label} href={href} external>{label}</ActionLink>
        ))}
      </p>
    </div>
    <Kite />
    <div className="flock" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <div className="lights" aria-hidden="true"><i /><i /><i /></div>
  </section>
);
