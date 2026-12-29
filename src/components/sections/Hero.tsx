import { Portrait } from '@/components/Portrait';
import { ActionLink } from '@/components/ActionLink';
import { person } from '@/data/content';

export const Hero = () => (
  <section id="top" className="hero" tabIndex={-1}>
    <div className="hero-name">
      <p className="hello">Hi, I’m</p>
      <h1>Nishant <span>Raj<i>.</i></span></h1>
    </div>
    <Portrait />
    <div className="hero-body">
      <p className="hero-intro">
        I build web apps, AI tools and the occasional circuit. I’m a final-year electronics student at NSUT Delhi, looking for an internship.
      </p>
      <p className="hero-links">
        <ActionLink href="/contact" tone="primary">Write to me</ActionLink>
        {person.resume && <ActionLink href={person.resume}>Résumé</ActionLink>}
        {person.links.slice(0, 2).map(({ label, href }) => (
          <ActionLink key={label} href={href} external>{label}</ActionLink>
        ))}
      </p>
    </div>
  </section>
);
