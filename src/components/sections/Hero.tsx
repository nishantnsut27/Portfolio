import { useState } from 'react';
import { ActionLink } from '@/components/ActionLink';
import { person } from '@/data/content';
import skyline from '@/assets/delhi-sunset.webp';
import mobileSkyline from '@/assets/delhi-mobile.webp';

const Kite = () => {
  const [flight, setFlight] = useState(0);
  return (
    <button className="kite" type="button" data-flight={flight}
      aria-label="Fly the kite to a new spot" title="Fly the kite"
      onClick={() => setFlight(n => (n + 1) % 3)}>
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
    <picture>
      <source media="(max-width: 660px)" srcSet={mobileSkyline} />
      <img src={skyline} alt="" width="1774" height="887" />
    </picture>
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
