import { useEffect, useRef, useState } from 'react';
import type { Project } from '@/data/content';
import { useReducedMotion } from '@/lib/hooks';

const SLIDE_MS = 1500;

export const ProjectPreview = ({ project, detail = false, embedded = false, pause = false }: {
  project: Project;
  detail?: boolean;
  embedded?: boolean;
  pause?: boolean;
}) => {
  const { shots } = project;
  const frame = useRef<HTMLDivElement>(null);
  const [requested, setRequested] = useState<number | null>(null);
  const [shown, setShown] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();

  // Only the visible layout gets the extra images or an automatic advance timer.
  useEffect(() => {
    const element = frame.current!;
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.2;
      update();
    }, { threshold: 0.2 });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  // Cancel an automatic change even if the next image is still decoding
  // when the visitor hovers. Explicit clicks and arrow keys remain available.
  const paused = hover || focused || pause || reduced;
  useEffect(() => {
    if (!visible || shots.length < 2 || (paused && requested === null)) return;

    let cancelled = false;
    const change = async (target: number) => {
      const images = frame.current?.querySelectorAll('img');
      if (!images) return;
      for (let i = target; i !== shown; i = (i + 1) % shots.length) {
        try {
          await images[i].decode();
        } catch {
          if (cancelled) return;
          continue;
        }
        if (!cancelled) setShown(i);
        break;
      }
      if (!cancelled) setRequested(null);
    };

    let timer: number | undefined;
    if (requested === null) {
      timer = window.setTimeout(() => void change((shown + 1) % shots.length), SLIDE_MS);
    } else {
      void change(requested);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [requested, shown, visible, paused, shots.length]);

  const advance = (step: number) =>
    setRequested(i => ((i ?? shown) + step + shots.length) % shots.length);
  const images = shots.map(({ src, alt }, i) => (i === shown || visible) && (
    <img key={src} className={i === shown ? 'shown' : ''} aria-hidden={embedded || i !== shown}
      src={src} alt={embedded ? '' : alt} loading={detail || visible ? 'eager' : 'lazy'} decoding="async" />
  ));

  return (
    <div ref={frame} className={`project-reel cover-${project.id}`} role={embedded ? undefined : 'group'}
      aria-label={embedded ? undefined : `${project.name} screenshots`}
      onPointerEnter={e => { if (e.pointerType !== 'touch') setHover(true); }}
      onPointerLeave={() => setHover(false)}
      onFocus={e => setFocused(e.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      onKeyDown={e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        advance(e.key === 'ArrowRight' ? 1 : -1);
      }}>
      {embedded ? (
        <div className="cover-art">{images}</div>
      ) : detail ? (
        <button className="cover-art" type="button" onClick={() => advance(1)}
          aria-label={`Next screenshot. Showing ${shots[shown].alt}`}>{images}</button>
      ) : (
        <a className="cover-art" href={`/projects/${project.id}/`}
          aria-label={`Explore ${project.name}. ${shots[shown].alt}`}>{images}</a>
      )}
    </div>
  );
};
