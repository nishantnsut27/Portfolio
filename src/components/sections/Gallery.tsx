import { useEffect, useState } from 'react';
import { projects, type Project } from '@/data/content';
import { ProjectSprite } from '@/components/ProjectSprite';

const categories = ['All', 'AI', 'Web', 'Hardware'] as const;
type Filter = (typeof categories)[number];

const ProjectCover = ({ project, active, preview }: {
  project: Project;
  active: boolean;
  preview: () => void;
}) => (
  <li>
    <a className={`cover cover-${project.id}`} href={`/projects/${project.id}/`}
      data-preview={active} onPointerEnter={preview} onFocus={preview}>
      <ProjectSprite id={project.id} />
      <div>
        <h3>{project.name}</h3>
        <p>{project.short}</p>
      </div>
      <img className="thumb" src={project.shot} alt="" loading="lazy" decoding="async" />
    </a>
  </li>
);

export const Gallery = () => {
  const [filter, setFilter] = useState<Filter>('All');
  const [preview, setPreview] = useState<Project>();
  useEffect(() => {
    const saved = window.history.state?.gallery;
    if (categories.includes(saved)) setFilter(saved);
  }, []);
  const choose = (name: Filter) => {
    window.history.replaceState({ ...window.history.state, gallery: name }, '');
    setPreview(undefined);
    setFilter(name);
  };
  const items = filter === 'All' ? projects : projects.filter(p => p.category === filter);
  const current = preview && items.includes(preview) ? preview : items[0];

  return (
    <section id="projects" className="gallery" tabIndex={-1} aria-labelledby="selected">
      <div className="gallery-heading">
        <h2 id="selected">Selected work</h2>
        <div className="filters" role="group" aria-label="Filter projects">
          {categories.map(name => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => choose(name)}>{name}</button>
          ))}
        </div>
      </div>
      <span role="status" className="sr-only">{items.length} {items.length === 1 ? 'project' : 'projects'} shown</span>
      <div className="catalogue">
        <ul className="covers">
          {items.map(project => (
            <ProjectCover key={project.id} project={project}
              active={current === project} preview={() => setPreview(project)} />
          ))}
        </ul>
        <div className="preview">
          <a className={`cover-art cover-${current.id}`} href={`/projects/${current.id}/`} aria-label={`Explore ${current.name}`}>
            {items.map(project => (
              <img key={project.id} className={current === project ? 'shown' : ''}
                src={project.shot} alt="" loading="lazy" decoding="async" />
            ))}
          </a>
          <p><strong>{current.name}</strong> {current.stack}</p>
        </div>
      </div>
    </section>
  );
};
