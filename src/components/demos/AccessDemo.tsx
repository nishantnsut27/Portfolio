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

const DocumentCard = ({ name, why }: { name: string; why?: string }) => (
  <li className={why ? 'is-open' : 'is-closed'}>
    <span className="doc">
      <span>{name}<small>{why ?? 'Allowed'}</small></span>
    </span>
    <span className="switch" aria-hidden="true"><i /></span>
  </li>
);

export const AccessDemo = ({ onSignal }: DemoProps) => {
  const [person, setPerson] = useState<Name>('Aditya');
  const open = documents.filter((d) => !d.blocked[person]);

  const selectPerson = (name: Name) => {
    setPerson(name);
    const count = documents.filter((d) => !d.blocked[name]).length;
    onSignal({
      cores: count,
      note: `${name} can read ${count} of the ${documents.length} documents.`,
    });
  };

  return (
    <div className="access">
      <fieldset className="choice">
        <legend>
          <strong>“What caused the settlement shortfall for Aurelia Home Decor?”</strong> Choose who’s asking.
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
            <DocumentCard key={d.name} name={d.name} why={d.blocked[person]} />
          ))}
        </ul>
        <div className="answer" aria-live="polite">
          <h3>Answer for {person}</h3>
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
              <span key={d.name}><b>{i + 1}</b> {d.name}</span>
            ))}
          </p>
        </div>
      </div>
      <p className="aside">
        These are sample accounts from the project. The model only receives documents the selected account can open.
      </p>
    </div>
  );
};
