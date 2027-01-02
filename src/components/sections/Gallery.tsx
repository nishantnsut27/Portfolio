import { useState } from 'react';
import { projects } from '@/data/content';
import { ProjectSprite } from '@/components/ProjectSprite';
import { ProjectPreview } from '@/components/ProjectPreview';

export const Gallery = () => {
  const [current, setCurrent] = useState(projects[0]);
  const [focusedProject, setFocusedProject] = useState<string | null>(null);

  return (
    <section id="projects" className="gallery" tabIndex={-1} aria-label="Projects">
      <h2 className="sr-only">Projects</h2>
      <div className="catalogue">
        <div className="project-list">
          <ul className="covers">
            {projects.map(project => (
              <li key={project.id}>
                <a className={`cover cover-${project.id}`} href={`/projects/${project.id}/`}
                  data-preview={current === project}
                  onPointerEnter={event => {
                    if (event.pointerType !== 'touch') setCurrent(project);
                  }}
                  onFocus={event => {
                    setCurrent(project);
                    if (event.currentTarget.matches(':focus-visible')) setFocusedProject(project.id);
                  }}
                  onBlur={() => setFocusedProject(null)}>
                  <div className="cover-summary">
                    <ProjectSprite id={project.id} />
                    <h3>{project.name}</h3>
                    <p>{project.short}</p>
                  </div>
                  <ProjectPreview project={project} embedded pause={focusedProject === project.id} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="preview">
          <ProjectPreview project={current} key={current.id} pause={focusedProject === current.id} />
          <div className="preview-caption">
            <strong>{current.name}</strong>
          </div>
          <p>{current.lead}</p>
          <p className="preview-stack">{current.stack}</p>
        </div>
      </div>
    </section>
  );
};
