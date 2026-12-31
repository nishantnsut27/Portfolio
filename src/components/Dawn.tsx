import { useEffect, useRef, useState } from 'react';
import { DOT, NAME, letters } from '@/data/name';
import { useReducedMotion } from '@/lib/hooks';
import { person } from '@/data/content';
import { river, type RiverState } from '@/lib/river';
import './dawn.css';

/**
 * The end of the page. "Nishant" means the end of the night, so the night ends here: over Delhi, across the Yamuna.
 * The scene is painted by lib/river on a canvas. The drawing in the markup is what the prerendered page shows,
 * and what stays if the browser has no WebGL.
 */
export const Dawn = () => {
  const root = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RiverState>('none');
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!root.current || !scene.current) return;
    const water = river(root.current, scene.current, { still: reduced, onDay: () => {}, onState: setState });
    return () => water.destroy();
  }, [reduced]);

  return (
    <footer ref={root} className={`dawn is-${state}`}>
      <div ref={scene} className="dawn-scene" aria-hidden="true">
        <div className="dawn-still">
          <svg viewBox={`${NAME.left} -700 ${NAME.right - NAME.left} 880`}>
            <path d={letters.join('')} />
            <circle cx={DOT.x} cy={DOT.y} r={DOT.r} />
          </svg>
        </div>
      </div>
      <div className="dawn-ground">
        <p>
          <span lang="hi" className="hindi">
            निशांत
          </span>{' '}
          Nishant means “the end of the night”.
        </p>
        <a className="link" href={`mailto:${person.email}`}>
          Email Nishant
        </a>
      </div>
    </footer>
  );
};
