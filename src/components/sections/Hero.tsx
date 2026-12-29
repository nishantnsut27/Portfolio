import { Portrait } from '@/components/Portrait';
import { ActionLink } from '@/components/ActionLink';
import { person, projects } from '@/data/content';

const highlights = ['tracedesk', 'smart-intruder', 'soundrift'];
const ordered = [
  ...highlights.flatMap(id => projects.filter(project => project.id === id)),
  ...projects.filter(project => !highlights.includes(project.id)),
];

export const Hero = () => (
  <section id="top" className="hero" tabIndex={-1}>
    <div className="hero-words">
      <div className="hero-name">
        <p className="hello">Hi, I’m</p>
        <h1>Nishant <span>Raj</span></h1>
      </div>
      <p className="hero-intro">
        I’m a final-year electronics student at NSUT Delhi. I build full-stack apps and AI tools, and I’m looking for an internship.
      </p>
      <p className="hero-links">
        <ActionLink href="/contact" tone="primary">Write to me</ActionLink>
        {person.resume && <ActionLink href={person.resume}>Résumé</ActionLink>}
        {person.links.slice(0, 2).map(({ label, href }) => (
          <ActionLink key={label} href={href} external>{label}</ActionLink>
        ))}
      </p>
      <p className="hero-proof">
        <a href="/results">
          I placed <strong>41st out of 4,317</strong> on Kaggle. My team came <strong>3rd</strong> at the NSUT Hackathon.
        </a>
      </p>
    </div>
    <Portrait />
    <nav id="projects" tabIndex={-1} className="project-index" aria-label="Projects">
      <h2>Selected work</h2>
      <ol>
        {ordered.map(({ id, name, short, shot }) => (
          <li key={id}>
            <a href={`/projects/${id}`}>
              <img src={shot} width="96" height="60" alt="" decoding="async" />
              <span>
                <strong>{name}</strong>
                <span>{short}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  </section>
);
