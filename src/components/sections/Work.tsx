import { ProjectSprite } from '@/components/ProjectSprite';
import type { ComponentType, CSSProperties } from 'react';
import { projects, type Project } from '@/data/content';
import { ActionLink } from '@/components/ActionLink';
import { ProjectDetails } from '@/components/ProjectDetails';
import { Ribbon } from '@/components/Ribbon';
import type { DemoProps, Signal } from '@/lib/wires';
import { TraceDemo } from '@/components/demos/TraceDemo';
import { AccessDemo } from '@/components/demos/AccessDemo';
import { ArenaDemo } from '@/components/demos/ArenaDemo';
import { SoundDemo } from '@/components/demos/SoundDemo';
import { IntruderDemo } from '@/components/demos/IntruderDemo';

const demos: Partial<Record<string, { component: ComponentType<DemoProps>; wire: string; initial: Signal }>> = {
  tracedesk: { component: TraceDemo, wire: '#7b4a2b', initial: { dead: true, note: 'Waiting for a diagnosis.' } },
  'permission-aware-rag': { component: AccessDemo, wire: '#d5362c', initial: { cores: 2, note: 'Aditya can read 2 of the 4 documents.' } },
  'llm-arena': { component: ArenaDemo, wire: '#ee7a1f', initial: {} },
  soundrift: { component: SoundDemo, wire: '#bc7a0a', initial: { note: 'Each bead holds one second of audio.' } },
  'smart-intruder': { component: IntruderDemo, wire: '#2f9a5a', initial: { note: 'No motion detected.' } },
};

const Links = ({ project }: { project: Project }) => (
  <p className="links">
    {project.live && (
      <ActionLink href={project.live} tone="primary" external>
        Open {project.name}
      </ActionLink>
    )}
    <ActionLink href={project.code} external>
      Read the code<span className="sr-only"> for {project.name}</span>
    </ActionLink>
  </p>
);

export const Work = ({ project }: { project: Project }) => {
  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];
  const demo = demos[project.id];
  return (
    <article id={project.id} className="case" tabIndex={-1} style={{ '--wire': demo?.wire } as CSSProperties}>
      <header className="case-intro">
        <div>
          <a className="case-index" href="/projects">All projects</a>
          <h1><ProjectSprite id={project.id} />{project.name}</h1>
          <p className="lead">{project.lead}</p>
          <Links project={project} />
        </div>
        <figure className="shot">
          <img src={project.shot} alt={project.shotAlt} width={project.shotSize?.[0] ?? 1440} height={project.shotSize?.[1] ?? 900} decoding="async" />
        </figure>
      </header>
      {demo && (
        <section className="demo" aria-label={`Try ${project.name}`}>
          <h2>Try it here</h2>
          <Ribbon demo={demo.component} initial={demo.initial} />
        </section>
      )}
      <section className="case-notes">
        <div>
          <h2>{project.notes.length ? 'How I built it' : 'Built with'}</h2>
          {project.notes.map(n => <p key={n}>{n}</p>)}
          <p className="stack">{project.stack}</p>
          {project.proof && <ActionLink href={project.proof.href} tone="quiet" external>{project.proof.label}</ActionLink>}
        </div>
        <ProjectDetails items={project.details} />
      </section>
      <nav className="case-nav" aria-label="More projects">
        <a href="/projects">All projects</a>
        <a href={`/projects/${next.id}/`}><small>Next project</small>{next.name}</a>
      </nav>
    </article>
  );
};
