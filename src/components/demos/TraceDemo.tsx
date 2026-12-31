import { useState } from 'react';
import type { DemoProps } from '@/lib/wires';

const cases = [
  {
    name: 'Checkout', error: 500,
    services: ['gateway', 'checkout', 'billing', 'ledger'],
    logs: ['POST /checkout returned 500 after 104 ms', 'Billing rejected the charge', 'authorize() ran before the invoice existed', 'No request received for this trace'],
    culprit: 2,
    verdict: 'Billing tried to charge an invoice that didn’t exist yet.',
    options: ['Create the invoice first', 'Raise the timeout'], fix: 0,
    hint: 'Waiting longer won’t create the missing invoice.',
    result: 'Billing found the invoice and the ledger recorded the payment.',
  },
  {
    name: 'Search', error: 504,
    services: ['gateway', 'search', 'catalog', 'images'],
    logs: ['GET /search timed out after 3,000 ms', 'Connection pool full. Completed queries still hold connections.', 'No request received. Health check took 12 ms.', 'No request received. Health check took 9 ms.'],
    culprit: 1,
    verdict: 'Search ran out of database connections.',
    options: ['Compress images', 'Release idle connections'], fix: 1,
    hint: 'The request never reached the image service. Search is waiting for a database connection.',
    result: 'Search reused a free connection and returned the results.',
  },
  {
    name: 'Login', error: 500,
    services: ['gateway', 'login', 'sessions', 'email'],
    logs: ['POST /login returned 500 after 61 ms', 'Sessions accepted the write', 'Session saved, handing over to email', 'Template “welcome” not found'],
    culprit: 3,
    verdict: 'A missing email template stopped the login.',
    options: ['Retry the session write', 'Restore the template'], fix: 1,
    hint: 'The session was already saved. The email still needs its template.',
    result: 'The welcome email went out and the user signed in.',
  },
];

export const TraceDemo = ({ onSignal }: DemoProps) => {
  const [round, setRound] = useState(0);
  const [probed, setProbed] = useState<number[]>([]);
  const [choice, setChoice] = useState<number>();
  const current = cases[round];
  const found = probed.includes(current.culprit);
  const mended = choice === current.fix;
  const start = (index: number) => {
    setRound(index);
    setProbed([]);
    setChoice(undefined);
    onSignal({ dead: true, sleeves: 0, note: undefined });
  };
  const probe = (index: number) => {
    if (probed.includes(index)) return;
    setProbed([...probed, index]);
    if (index === current.culprit) onSignal({ note: undefined });
    else if (!found) onSignal({ note: 'Check another service for the cause.' });
  };
  const retry = (index: number) => {
    setChoice(index);
    const success = current.fix === index;
    onSignal({ dead: !success, sleeves: 1, note: success ? current.result : current.hint });
  };

  return (
    <div className="trace">
      <div className="demo-row">
        <div className="demo-options" role="group" aria-label="Sample incident">
          {cases.map((item, i) => (
            <button type="button" key={item.name} aria-pressed={i === round} onClick={() => i !== round && start(i)}>{item.name}</button>
          ))}
        </div>
        <strong className={mended ? 'http-ok' : 'http-error'} role="status">
          HTTP {mended ? '200 · Resolved' : current.error + (choice === undefined ? ' · Failed' : ' · Retry failed')}
        </strong>
      </div>
      <p className="incident-prompt">{mended ? 'Original logs from the failed request.' : 'Select a service to read its log. All incidents and fixes are simulated.'}</p>
      <div className={'trace-line' + (mended ? ' is-mended' : '')}>
        {current.services.map((service, i) => {
          const open = probed.includes(i);
          const guilty = found && i === current.culprit;
          return (
            <div key={round + service} className={'node' + (guilty ? ' is-guilty' : '') + (found && i > current.culprit ? ' is-dead' : '')}>
              <button type="button" onClick={() => probe(i)} aria-expanded={open} aria-disabled={open} aria-controls={'log-' + i}>
                {service}
              </button>
              <p id={'log-' + i} className="log" tabIndex={-1} aria-live="polite">{open && current.logs[i]}</p>
            </div>
          );
        })}
      </div>
      {found && <div className="outcome" aria-live="polite">
        <div className="diagnosis">
          <button type="button" className="evidence-link" aria-controls={'log-' + current.culprit}
            onClick={() => document.getElementById('log-' + current.culprit)?.focus()}>
            View {current.services[current.culprit]} log
          </button>
          <p><strong>{current.verdict}</strong></p>
          <p>{mended ? 'Simulated fix · ' + current.options[current.fix] : 'Which fix would you try?'}</p>
        </div>
        <div className="buttons">
          {mended ? <button className="action action-primary" type="button" onClick={() => start((round + 1) % cases.length)}>Next incident</button>
            : current.options.map((option, i) => <button type="button" key={option} className="action action-secondary" disabled={choice === i} onClick={() => retry(i)}>{option}</button>)}
        </div>
      </div>}
    </div>
  );
};
