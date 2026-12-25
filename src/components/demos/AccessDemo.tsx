import { useState, type CSSProperties } from 'react';
import type { DemoProps } from '@/lib/wires';

/**
 * The sample company, its people and every decision here come from the project itself:
 * access_control/src/policy.py and fixtures/expected_access_matrix.json.
 */
const people = [
  { name: 'Aditya', role: 'Account manager' },
  { name: 'Rahul', role: 'Support engineer' },
  { name: 'Vikram', role: 'Software engineer' },
  { name: 'Neha', role: 'System engineer' },
] as const;
type Name = (typeof people)[number]['name'];

const OUTSIDE = 'not a seller Neha handles';
const documents: { name: string; blocked: Partial<Record<Name, string>>; says: string }[] = [
  {
    name: 'Support ticket',
    blocked: { Neha: OUTSIDE },
    says: 'The payout for 5 to 9 March was ₹4,82,000 short, because every return had been deducted twice.',
  },
  {
    name: 'Call transcript',
    blocked: { Vikram: 'not for software engineers', Neha: OUTSIDE },
    says: 'On the call, the company accepted the fault and promised to credit the shortfall.',
  },
  {
    name: 'Incident report',
    blocked: { Aditya: 'not for account managers', Neha: OUTSIDE },
    says: 'A deduplication key could no longer tell reversals apart, so a rerun wrote 1,914 of them twice.',
  },
  {
    name: 'Payment runbook',
    blocked: { Aditya: 'operations only', Rahul: 'operations only', Vikram: 'operations only' },
    says: 'For any wrong payout, the runbook says to hold it first and then correct the ledger.',
  },
];

export const AccessDemo = ({ onTouch, onSignal }: DemoProps) => {
  const [person, setPerson] = useState<Name>('Aditya');
  const open = documents.filter((d) => !d.blocked[person]);

  return (
    <div className="access">
      <fieldset className="choice">
        <legend>
          <strong>“What caused the settlement shortfall for Aurelia Home Decor?”</strong> Same question, four colleagues. Pick who is asking.
        </legend>
        {people.map((p) => (
          <label key={p.name}>
            <input
              type="radio"
              name="person"
              checked={person === p.name}
              onChange={() => {
                setPerson(p.name);
                onTouch();
                onSignal({
                  cores: documents.filter((d) => !d.blocked[p.name]).length,
                  note: `one strand for each document ${p.name} may read`,
                });
              }}
            />
            <span>
              {p.name}
              <small>{p.role}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="access-board">
        <ul className="gates" style={{ '--last': documents.reduce((last, d, i) => (d.blocked[person] ? last : i), 0) } as CSSProperties}>
          {documents.map((d, i) => {
            const why = d.blocked[person];
            return (
              <li key={d.name} className={why ? 'is-open' : 'is-closed'}>
                {i === 0 && <span className="end end-in" data-wire="in-1" />}
                <span className="doc">
                  {d.name}
                  <small>{why ?? 'allowed'}</small>
                </span>
                <span className="switch" aria-hidden="true">
                  <i />
                </span>
              </li>
            );
          })}
        </ul>
        <div className="answer" aria-live="polite">
          <p>
            {person === 'Neha' && 'Nothing you can open mentions this seller. '}
            {open.map((d, i) => (
              <span key={d.name}>
                {d.says}
                <sup>{i + 1}</sup>{' '}
              </span>
            ))}
          </p>
          <p className="sources">
            {open.map((d, i) => (
              <span key={d.name}>{`${i + 1} ${d.name}`}</span>
            ))}
          </p>
        </div>
        <span className="end end-out" data-wire="out-1" />
      </div>
      <p className="aside">
        The people, documents and rules are the project’s own sample company. A blocked document isn’t hidden from the answer afterwards. The model
        never receives it.
      </p>
    </div>
  );
};
