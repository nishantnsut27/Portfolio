import { person, projects } from '@/data/content';
import { WIRES } from '@/lib/wires';

export const Hero = ({ onPoint }: { onPoint: (wire: number | null) => void }) => (
  <section id="top" className="hero">
    <div className="hero-words">
      <h1>
        Nishant <br />
        Raj
      </h1>
      <p className="hero-intro">
        I’m a final-year electronics student at NSUT Delhi who builds full-stack apps and AI tools. I’m looking for an internship. Each wire here runs to something I made.
      </p>
      <p className="hero-links">
        <a className="btn btn-solid" href="/contact">
          Write to me
        </a>
        {person.resume && (
          <a className="link" href={person.resume}>
            Résumé
          </a>
        )}
        {person.links.slice(0, 2).map((l) => (
          <a key={l.label} className="link" href={l.href} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
      </p>
      <p className="hero-proof">
        <a href="/results">41st of 4,317 on Kaggle, and 3rd among 1,500+ teams at the NSUT Hackathon.</a>
      </p>
    </div>
    <span className="gutter" data-wire="gutter" />
    <nav className="plugs" aria-label="Projects" onPointerLeave={() => onPoint(null)}>
      <ol>
        {projects.map((p, k) => (
          <li key={p.id}>
            <a href={`/projects/${p.id}`} onPointerEnter={(e) => e.pointerType === 'mouse' && onPoint(k)} onFocus={() => onPoint(k)} onBlur={() => onPoint(null)}>
              <span className="plug" data-wire={`plug-${k}`} style={{ color: WIRES[k] }} aria-hidden="true" />
              <span className="plug-name">{p.name}</span>
              <span className="plug-short">{p.short}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
    <span className="sweep" data-wire="sweep" />
  </section>
);
