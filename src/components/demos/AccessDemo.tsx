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

const OUTSIDE = 'outside Neha’s accounts';
const documents: { name: string; policy?: boolean; blocked: Partial<Record<Name, string>>; says: string }[] = [
  {
    name: 'Support ticket',
    blocked: { Neha: OUTSIDE },
    says: 'The payout for 5 to 9 March was ₹4,82,000 short, because every return had been deducted twice.',
  },
  {
    name: 'Call transcript',
    blocked: { Vikram: 'software role excluded', Neha: OUTSIDE },
    says: 'On the call, the company accepted the fault and promised to credit the shortfall.',
  },
  {
    name: 'Incident report',
    blocked: { Aditya: 'manager role excluded', Neha: OUTSIDE },
    says: 'A deduplication key could no longer tell reversals apart, so a rerun wrote 1,914 of them twice.',
  },
  {
    name: 'Payment runbook', policy: true,
    blocked: { Aditya: 'operations only', Rahul: 'operations only', Vikram: 'operations only' },
    says: 'For any wrong payout, the runbook says to hold it first and then correct the ledger.',
  },
];

type AccountProps = {
  account: (typeof people)[number];
  selected: boolean;
  onSelect: (name: Name) => void;
};

const AccountChoice = ({ account: { name, role }, selected, onSelect }: AccountProps) => (
  <label className="account">
    <input type="radio" name="person" value={name} checked={selected} onChange={() => onSelect(name)} />
    <span className="account-card">
      <span>{name}<small>{role}</small></span>
      <span className="account-mark" aria-hidden="true" />
    </span>
  </label>
);

const DocumentCard = ({ name, why, selected, inspect }: { name: string; why?: string; selected: boolean; inspect: () => void }) => (
  <li className={why ? 'is-open' : 'is-closed'}>
    <button type="button" className="doc" aria-pressed={selected} onClick={inspect}>
      <span>{name}<small>{why ? (selected ? 'Blocked' : 'Restricted') : 'Allowed'}</small></span>
    </button>
    <span className="switch" aria-hidden="true"><i /></span>
  </li>
);

export const AccessDemo = ({ onSignal }: DemoProps) => {
  const [person, setPerson] = useState<Name>('Aditya');
  const [source, setSource] = useState<string>();
  const open = documents.filter((d) => !d.blocked[person]);

  const evidence = open.filter(d => !d.policy);
  const policy = open.filter(d => d.policy);

  const selectPerson = (name: Name) => {
    setPerson(name);
    setSource(undefined);
    const count = documents.filter((d) => !d.blocked[name]).length;
    onSignal({
      cores: count,
      note: `${name} can read ${count} of the ${documents.length} documents.`,
    });
  };

  const inspect = (doc: (typeof documents)[number]) => {
    if (source === doc.name) return selectPerson(person);
    setSource(doc.name);
    const why = doc.blocked[person];
    const note = why ? `${doc.name} is blocked for ${person} (${why}).`
      : doc.policy ? 'The runbook describes a procedure. It cannot explain this seller’s shortfall.'
      : doc.name + ' supports the highlighted sentence in the answer.';
    onSignal({ note });
  };

  return (
    <div className="access">
      <fieldset className="choice">
        <legend>
          <strong>“What caused the settlement shortfall for Aurelia Home Decor?”</strong> Pick an account, then select a source.
        </legend>
        <div className="accounts">
          {people.map((p) => (
            <AccountChoice key={p.name} account={p} selected={person === p.name} onSelect={selectPerson} />
          ))}
        </div>
      </fieldset>

      <div className="access-board">
        <ul className="gates" style={{ '--last': documents.reduce((last, d, i) => (d.blocked[person] ? last : i), 0) } as CSSProperties}>
          {documents.map((d) => (
            <DocumentCard key={d.name} name={d.name} why={d.blocked[person]} selected={source === d.name} inspect={() => inspect(d)} />
          ))}
        </ul>
        <div className="answer" aria-live="polite">
          <h3>Answer for {person}</h3>
          {evidence.length ? (
            <p>
              {evidence.map((d, i) => (
                <span key={d.name} className={source === d.name ? 'cited' : undefined}>
                  {d.says}<sup>{i + 1}</sup>{' '}
                </span>
              ))}
            </p>
          ) : (
            <p><strong>No matching evidence.</strong> None of the available documents explain this seller’s shortfall.</p>
          )}
          {policy.map(d => (
            <div className="general-policy" key={d.name}>
              <strong>General policy</strong>
              <p><span className={source === d.name ? 'cited' : undefined}>{d.says}</span></p>
            </div>
          ))}
          <div className="sources">
            {open.map((d, i) => (
              <button type="button" key={d.name} aria-pressed={d.name === source} onClick={() => inspect(d)}>
                {!d.policy && <b>{i + 1} </b>}{d.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="aside">
        In this example, only permitted documents reach the model.
      </p>
    </div>
  );
};
