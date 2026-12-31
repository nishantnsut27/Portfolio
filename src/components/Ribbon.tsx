import { useCallback, useRef, useState, type ComponentType } from 'react';
import type { DemoProps, Signal } from '@/lib/wires';

import { ProjectSprite } from "./ProjectSprite";

type Props = { title: string; id: string; demo: ComponentType<DemoProps>; initial: Signal };

// A small live reading beside the caption, sized independently of the page and demo.
export const Ribbon = ({ demo: Demo, initial, title, id }: Props) => {
  const [attempt, setAttempt] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const [signal, setSignal] = useState(initial);
  const { pulses = 0, sleeves = 0, note, dead, cores, dryFeed, dryLoop } = signal;
  const onSignal = useCallback((next: Signal) => setSignal((current) => ({ ...current, ...next })), []);
  const onLevel = useCallback((level: number) => {
    svg.current?.style.setProperty('--level', level.toFixed(2));
  }, []);

  const alarms = Math.min(pulses, 4);
  const line = 'M2 15' + 'h5v-10h8v10h5'.repeat(alarms) + 'H86';
  return (
    <div className="stage">
      <header className="demo-header">
        <h2><ProjectSprite id={id} />{title}</h2>
        <button type="button" className="demo-reset" onClick={() => {
          setSignal(initial);
          setAttempt(n => n + 1);
        }}>Reset<span className="sr-only"> demo</span></button>
      </header>
      <Demo key={attempt} onSignal={onSignal} onLevel={onLevel} />
      {note && (
        <p className="circuit-note" role="status">
          <svg className="ribbon" viewBox="0 0 88 24" aria-hidden="true" ref={svg}>
            {cores ? (
              Array.from({ length: cores }, (_, i) => {
                const y = 12 + 6 * (i - (cores - 1) / 2);
                return <path key={i} d={`M2 ${y}H86`} />;
              })
            ) : (
              <>
                <path className={dead || dryLoop ? 'broken' : 'reading'} d={line} />
                {dryFeed && !dryLoop && <path className="broken" d="M2 6H86" />}
                {!dead && !dryLoop && !alarms && <path className="current" d={line} />}
                {!dead && Array.from({ length: Math.min(3, sleeves) }, (_, i) => (
                  <rect key={i} x={16 + i * 24} y="11" width="8" height="8" rx="2" />
                ))}
              </>
            )}
          </svg>
          {note}
        </p>
      )}
    </div>
  );
};
