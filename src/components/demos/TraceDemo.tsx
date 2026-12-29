import { useEffect, useRef, useState } from 'react';
import type { DemoProps } from '@/lib/wires';

type Case = { services: string[]; logs: string[]; culprit: number; verdict: string };

const cases: Case[] = [
  {
    services: ['gateway', 'checkout', 'billing', 'ledger'],
    logs: [
      'POST /checkout returned 500 after 104 ms',
      'billing replied with an error, giving up',
      'authorize() ran before the invoice existed',
      'no request received for this trace',
    ],
    culprit: 2,
    verdict: 'Billing tried to charge an invoice that didn’t exist yet.',
  },
  {
    services: ['gateway', 'search', 'catalog', 'images'],
    logs: [
      'GET /search returned 504 after 3,000 ms',
      'waited 3,000 ms for a free connection',
      'answered in 12 ms',
      'answered in 9 ms',
    ],
    culprit: 1,
    verdict: 'Search ran out of database connections. The services after it were fine.',
  },
  {
    services: ['gateway', 'login', 'sessions', 'email'],
    logs: [
      'POST /login returned 500 after 61 ms',
      'sessions accepted the write',
      'session saved, handing over to email',
      'template “welcome” not found',
    ],
    culprit: 3,
    verdict: 'A missing email template took the whole login down with it.',
  },
];

export const TraceDemo = ({ onSignal }: DemoProps) => {
  const [round, setRound] = useState(0);
  const [probed, setProbed] = useState<number[]>([]);
  const current = cases[round % cases.length];
  const found = probed.includes(current.culprit);
  const [mended, setMended] = useState(false);
  const repair = useRef(0);
  useEffect(() => () => window.clearTimeout(repair.current), []);

  const probe = (i: number) => {
    if (found || probed.includes(i)) return;
    setProbed([...probed, i]);
    if (i !== current.culprit) {
      onSignal({ note: `Checked ${probed.length + 1} of ${current.services.length} services.` });
      return;
    }
    onSignal({ note: 'Found the cause. Retrying the request…' });
    repair.current = window.setTimeout(() => {
      setMended(true);
      onSignal({ dead: false, sleeves: round + 1, note: 'Request completed after the repair.' });
    }, 1300);
  };

  return (
    <div className="trace">
      <p className="ask">
        <strong>Which service caused the failure?</strong> Select a service to read its log.
      </p>
      <div className={`trace-line${mended ? ' is-mended' : ''}`}>
        {current.services.map((service, i) => {
          const open = probed.includes(i);
          const guilty = found && i === current.culprit;
          return (
            <div key={`${round}-${service}`} className={`node${guilty ? ' is-guilty' : ''}${found && i > current.culprit ? ' is-dead' : ''}`}>
              <button type="button" onClick={() => probe(i)} aria-expanded={open} aria-disabled={found || open}>
                {service}
              </button>
              <p className="log">{open ? current.logs[i] : <span aria-hidden="true">?</span>}</p>
            </div>
          );
        })}
      </div>
      <div className="outcome" aria-live="polite">
        {found && (
          <>
            <p>
              <strong>
                Found in {probed.length} {probed.length === 1 ? 'click' : 'clicks'}.
              </strong>{' '}
              {current.verdict}
            </p>
            <button
              type="button"
              className="action action-secondary"
              onClick={() => {
                setRound(round + 1);
                setProbed([]);
                setMended(false);
                window.clearTimeout(repair.current);
                onSignal({ dead: true, note: 'New request, different failure.' });
              }}
            >
              Break something else
            </button>
          </>
        )}
      </div>
    </div>
  );
};
