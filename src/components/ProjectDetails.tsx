import { useId, useState } from 'react';
import type { Project } from '@/data/content';
import './project-details.css';

type Detail = Project['details'][number];

const PixelLamp = () => (
  <svg className="decision-lamp" viewBox="0 0 20 22" width="40" height="44" shapeRendering="crispEdges" aria-hidden="true">
    <path className="lamp-rays" fill="#df681b" d="M9 0h2v2H9zM2 3h2v2H2zm14 0h2v2h-2zM0 9h2v2H0zm18 0h2v2h-2zM2 15h2v2H2zm14 0h2v2h-2z" />
    <path fill="#50243d" d="M7 3h6v1h2v2h1v2h1v4h-1v2h-2v2h-1v4h-2v1H9v-1H7v-4H6v-2H4v-2H3V8h1V6h1V4h2z" />
    <path className="lamp-glass" d="M7 5h6v1h1v2h1v4h-2v2h-1v1H8v-1H7v-2H5V8h1V6h1z" />
    <path fill="#fffbe6" d="M7 7h3v1H8v2H7z" />
    <path fill="#50243d" d="M7 11h2v1h2v-1h2v2h-2v3H9v-3H7z" />
    <path fill="#f8b793" d="M8 17h4v1H8z" />
  </svg>
);

const Decision = ({ item, first }: { item: Detail; first: boolean }) => {
  const [expanded, setExpanded] = useState(first);
  const id = useId();
  return (
    <div className="decision">
      <h3>
        <button type="button" aria-expanded={expanded} aria-controls={id}
          onClick={() => setExpanded(open => !open)}>
          <PixelLamp />
          <span>{item.title}</span>
          <svg className="decision-chevron" width="18" height="10" viewBox="0 0 18 10" aria-hidden="true">
            <path fill="currentColor" d="M0 0h4v3h3v3h4V3h3V0h4v4h-3v3h-3v3H6V7H3V4H0z" />
          </svg>
        </button>
      </h3>
      <p id={id} hidden={!expanded}>{item.body}</p>
    </div>
  );
};

export const ProjectDetails = ({ items }: { items: Detail[] }) => {
  if (!items.length) return null;
  return (
    <div id="notes" className="project-details" tabIndex={-1}>
      {items.map((item, index) => <Decision key={item.title} item={item} first={index === 0} />)}
    </div>
  );
};
