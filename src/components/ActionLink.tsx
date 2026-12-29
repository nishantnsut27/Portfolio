import type { ReactNode } from 'react';

type Props = {
  href: string;
  children: ReactNode;
  tone?: 'primary' | 'secondary' | 'quiet';
  external?: boolean;
};

export const ActionLink = ({ href, children, tone = 'secondary', external }: Props) => (
  <a className={`action action-${tone}`} href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>
    {children}
  </a>
);
