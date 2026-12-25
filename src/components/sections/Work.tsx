import type { CSSProperties } from 'react';
import { projects, type Project } from '@/data/content';
import { WIRES, type DemoProps, type Signal } from '@/lib/wires';
import { TraceDemo } from '@/components/demos/TraceDemo';
import { AccessDemo } from '@/components/demos/AccessDemo';
import { ArenaDemo } from '@/components/demos/ArenaDemo';
import { SoundDemo } from '@/components/demos/SoundDemo';
import { IntruderDemo } from '@/components/demos/IntruderDemo';

const demos = [TraceDemo, AccessDemo, ArenaDemo, SoundDemo, IntruderDemo];

const Links = ({ project }: { project: Project }) => (
  <p className="links">
    {project.live && (
      <a className="btn btn-solid" href={project.live} target="_blank" rel="noreferrer">
        Open {project.name}
      </a>
    )}
    <a className="link" href={project.code} target="_blank" rel="noreferrer">
      Read the code<span className="sr-only"> for {project.name}</span>
    </a>
  </p>
);

const Shot = ({ project }: { project: Project }) => (
  <figure className="shot">
    <img src={project.shot} alt={project.shotAlt} width={project.shotSize?.[0] ?? 1440} height={project.shotSize?.[1] ?? 900} loading="lazy" decoding="async" />
  </figure>
);

type Props = { onTouch: () => void; onSignal: (wire: number, signal: Signal) => void; beat: DemoProps['beat'] };

export const Work = ({ onTouch, onSignal, beat }: Props) => (
  <div id="projects" tabIndex={-1}>
    {projects.map((project, k) => {
      const Demo = demos[k];
      const style = { '--wire': WIRES[k] } as CSSProperties;
      if (!Demo) {
        return (
          <article key={project.id} id={project.id} className="small" style={style} tabIndex={-1}>
            <div className="small-shot">
              <span className="end end-in" data-wire={`in-${k}`} />
              <Shot project={project} />
              <span className="end end-out" data-wire={`out-${k}`} />
              <span className="under" data-wire={`under-${k}`} />
            </div>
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
          <div className="stage">
            <Demo onTouch={onTouch} onSignal={(signal) => onSignal(k, signal)} beat={beat} />
            <span className="under" data-wire={`under-${k}`} />
          </div>
          <div className="real">
            <Shot project={project} />
            <div className="real-words">
              {project.notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
              {project.proof && (
                <p>
                  <a className="link" href={project.proof.href} target="_blank" rel="noreferrer">
                    {project.proof.label}
                  </a>
                </p>
              )}
              {project.details.map((d) => (
                <details key={d.title}>
                  <summary>{d.title}</summary>
                  <p>{d.body}</p>
                </details>
              ))}
              <p className="stack">{project.stack}</p>
              <Links project={project} />
            </div>
          </div>
        </article>
      );
    })}
  </div>
);
