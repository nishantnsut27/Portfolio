import { useCallback, useRef, useState, type ComponentType } from 'react';
import type { DemoProps, Signal } from '@/lib/wires';

type Props = { demo: ComponentType<DemoProps>; initial: Signal };

// A small live reading beside the caption, sized independently of the page and demo.
export const Ribbon = ({ demo: Demo, initial }: Props) => {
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
      <Demo onSignal={onSignal} onLevel={onLevel} />
      <p className="pen circuit-note">
        {note && (
          <>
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
          </>
        )}
      </p>
    </div>
  );
};
