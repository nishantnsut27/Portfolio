import { useEffect, useRef } from 'react';
import type { Project } from '@/data/content';
import { useReducedMotion } from '@/lib/hooks';
import './project-details.css';

// Measure the browser's actual line breaks once. The full paragraph stays in
// the document throughout, so its size and accessible text never change.
function writeNote(text: HTMLParagraphElement, pen: HTMLSpanElement, done: () => void) {
  const range = document.createRange();
  range.selectNodeContents(text);
  const lines = Array.from(range.getClientRects()).filter((line) => line.width > 0);
  const box = text.getBoundingClientRect();
  if (!lines.length || !box.width) {
    done();
    return;
  }

  const step = box.height / lines.length;
  const length = lines.reduce((total, line) => total + line.width, 0);
  const speed = length / Math.min(2900, Math.max(1500, length * 1.65));
  const lift = 85;
  let index = 0;
  let frame = 0;
  let start = performance.now();
  const draw = (now: number) => {
    const line = lines[index];
    const progress = Math.max(0, (now - start) * speed);
    const x = Math.min(progress, line.width);
    const top = index * step;
    const edge = line.left - box.left + x;
    const bottom = top + step;
    text.style.clipPath = `polygon(-4px -4px, 105% -4px, 105% ${top}px, ${edge}px ${top}px, ${edge}px ${bottom}px, -4px ${bottom}px)`;

    // Lift the tip off the page between lines without wiping the ink away.
    const travel = Math.min(1, Math.max(0, (progress - line.width) / (speed * lift)));
    if (travel > 0 && index === lines.length - 1) return done();
    const phase = x * 0.13;
    const y = top + step * 0.71;
    const tipX = travel ? edge * (1 - travel) : edge + Math.sin(phase) * 1.4;
    const tipY = travel ? y + step * travel - 13 * Math.sin(travel * Math.PI) : y - 2.7 * Math.sin(phase);
    pen.style.transform = `translate(${tipX}px, ${tipY}px) rotate(${Math.cos(phase) * 3 - 13}deg)`;
    if (travel >= 1) {
      index++;
      start = now;
    }
    frame = requestAnimationFrame(draw);
  };
  const observer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (Math.abs(width - box.width) > 1 || Math.abs(height - box.height) > 1) done();
  });
  observer.observe(text);
  draw(start);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

const PaperNote = ({ title, body }: Project['details'][number]) => {
  const note = useRef<HTMLDetailsElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const stop = useRef<(() => void) | undefined>();
  const reduced = useReducedMotion();

  const finish = () => {
    stop.current?.();
    stop.current = undefined;
    if (text.current) text.current.style.clipPath = '';
    if (skip.current === document.activeElement) note.current?.querySelector('summary')?.focus({ preventScroll: true });
    note.current?.removeAttribute('data-writing');
  };

  useEffect(() => {
    if (reduced) finish();
    return () => stop.current?.();
  }, [reduced]);

  return (
    <details
      className="paper-note"
      ref={note}
      onToggle={(e) => {
        if (!e.currentTarget.open || reduced) return finish();
        if (!text.current?.style.clipPath || !pen.current) return finish();
        e.currentTarget.dataset.writing = '';
        stop.current = writeNote(text.current, pen.current, finish);
      }}
    >
      <summary
        onClick={() => {
          finish();
          // Prepare before native expansion to avoid a flash of complete text.
          if (!note.current?.open && !reduced && text.current) text.current.style.clipPath = 'inset(100%)';
        }}
      >
        {title}
        <span className="expand" aria-hidden="true" />
      </summary>
      <div className="paper-body">
        <p ref={text}>{body}</p>
        <span className="ink-pen" ref={pen} aria-hidden="true" />
        <button type="button" className="show-note" ref={skip} onClick={finish}>
          Show all
        </button>
      </div>
    </details>
  );
};

export const ProjectDetails = ({ items }: { items: Project['details'] }) =>
  items.length ? (
    <div className="project-details">
      {items.map((item) => <PaperNote key={item.title} {...item} />)}
    </div>
  ) : null;
