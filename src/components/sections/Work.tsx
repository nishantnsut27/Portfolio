import type { ComponentType, CSSProperties } from 'react';
import { projects, type Project } from '@/data/content';
import { ActionLink } from '@/components/ActionLink';
import { ProjectDetails } from '@/components/ProjectDetails';
import { Ribbon } from '@/components/Ribbon';
import { WIRES, type DemoProps, type Signal } from '@/lib/wires';
import { TraceDemo } from '@/components/demos/TraceDemo';
import { AccessDemo } from '@/components/demos/AccessDemo';
import { ArenaDemo } from '@/components/demos/ArenaDemo';
import { SoundDemo } from '@/components/demos/SoundDemo';
import { IntruderDemo } from '@/components/demos/IntruderDemo';

const demos: Partial<Record<string, { component: ComponentType<DemoProps>; initial: Signal }>> = {
  tracedesk: { component: TraceDemo, initial: { dead: true, note: 'Waiting for a diagnosis.' } },
  'permission-aware-rag': { component: AccessDemo, initial: { cores: 2, note: 'Aditya can read 2 of the 4 documents.' } },
  'llm-arena': { component: ArenaDemo, initial: {} },
  soundrift: { component: SoundDemo, initial: { note: 'Each bead holds one second of audio.' } },
  'smart-intruder': { component: IntruderDemo, initial: { note: 'No motion detected.' } },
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

const Shot = ({ project }: { project: Project }) => (
  <figure className="shot">
    <img src={project.shot} alt={project.shotAlt} width={project.shotSize?.[0] ?? 1440} height={project.shotSize?.[1] ?? 900} loading="lazy" decoding="async" />
  </figure>
);

export const Work = () => (
  <div>
    {projects.map((project, k) => {
      const demo = demos[project.id];
      const style = { '--wire': WIRES[k] } as CSSProperties;
      if (!demo) {
        return (
          <article key={project.id} id={project.id} className="small" style={style} tabIndex={-1}>
            <Shot project={project} />
            <div className="small-words">
              <h2>{project.name}</h2>
              <p className="lead">{project.lead}</p>
              <p className="stack">{project.stack}</p>
              <Links project={project} />
            </div>
          </article>
        );
      }
      return (
        <article key={project.id} id={project.id} className="project" style={style} tabIndex={-1}>
          <header>
            <h2>{project.name}</h2>
            <p className="lead">{project.lead}</p>
          </header>
          <Ribbon demo={demo.component} initial={demo.initial} />
          <div className="real">
            <Shot project={project} />
            <div className="real-words">
              {project.notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
              {project.proof && (
                <p>
                  <ActionLink href={project.proof.href} tone="quiet" external>
                    {project.proof.label}
                  </ActionLink>
                </p>
              )}
              <ProjectDetails items={project.details} />
              <p className="stack">{project.stack}</p>
              <Links project={project} />
            </div>
          </div>
        </article>
      );
    })}
  </div>
);
