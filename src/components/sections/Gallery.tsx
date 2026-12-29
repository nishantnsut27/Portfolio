import { useEffect, useState } from 'react';
import { projects, type Project } from '@/data/content';

const categories = ['All', 'AI', 'Web', 'Hardware'] as const;
type Filter = (typeof categories)[number];

const ProjectCover = ({ project }: { project: Project }) => (
  <li>
    <a className={`cover cover-${project.id}`} href={`/projects/${project.id}/`}>
      <div className="cover-art">
        <img src={project.shot} alt="" width={project.shotSize?.[0] ?? 1440} height={project.shotSize?.[1] ?? 900} loading="lazy" decoding="async" />
      </div>
      <h3>{project.name}</h3>
      <p>{project.short}</p>
    </a>
  </li>
);

export const Gallery = () => {
  const [filter, setFilter] = useState<Filter>('All');
  useEffect(() => {
    const saved = window.history.state?.gallery;
    if (categories.includes(saved)) setFilter(saved);
  }, []);
  const choose = (name: Filter) => {
    window.history.replaceState({ ...window.history.state, gallery: name }, '');
    setFilter(name);
  };
  const items = filter === 'All' ? projects : projects.filter(p => p.category === filter);
  return (
    <section id="projects" className="gallery" tabIndex={-1} aria-labelledby="selected">
      <div className="gallery-heading">
        <h2 id="selected">Selected work</h2>
        <div className="filters" role="group" aria-label="Filter projects">
          {categories.map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => choose(name)}>{name}</button>
          ))}
        </div>
      </div>
      <span role="status" className="sr-only">{items.length} {items.length === 1 ? 'project' : 'projects'} shown</span>
      <ul className={filter === 'All' ? 'covers all' : 'covers'}>{items.map(p => <ProjectCover key={p.id} project={p} />)}</ul>
    </section>
  );
};
