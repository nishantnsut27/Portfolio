import { ProjectPreview } from '@/components/ProjectPreview';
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

const demos: Partial<Record<string, { title: string; component: ComponentType<DemoProps>; wire: string; initial: Signal }>> = {
  tracedesk: { title: 'Find the failing service', component: TraceDemo, wire: '#7b4a2b', initial: { dead: true } },
  'permission-aware-rag': { title: 'Who can see the answer?', component: AccessDemo, wire: '#d5362c', initial: { cores: 2, note: 'Aditya can read 2 of the 4 documents.' } },
  'llm-arena': { title: 'Race three models', component: ArenaDemo, wire: '#ee7a1f', initial: { note: 'Run both modes to compare their times.' } },
  soundrift: { title: 'How long can the music last?', component: SoundDemo, wire: '#bc7a0a', initial: { note: 'Each bar holds one second of audio. Taller bars are louder.' } },
  'smart-intruder': { title: 'Sneak past the sensor', component: IntruderDemo, wire: '#2f9a5a', initial: {  } },
};

const Links = ({ project }: { project: Project }) => (
  <p className="links">
    {project.live && (
      <ActionLink href={project.live} tone="primary" external>
        Open {project.name}
      </ActionLink>
    )}
    <ActionLink href={project.code} tone={project.live ? 'secondary' : 'primary'} external>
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
          <div className="case-index">
            <a href="/projects"><ProjectSprite id={project.id} />All projects</a>
          </div>
          <h1>{project.name}</h1>
          <p className="lead">{project.lead}</p>
          <Links project={project} />
        </div>
        <ProjectPreview project={project} detail />
      </header>
      {demo && (
        <section id="demo" className="demo" aria-label={`Try ${project.name}`}>
          <Ribbon title={demo.title} id={project.id} demo={demo.component} initial={demo.initial} />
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
