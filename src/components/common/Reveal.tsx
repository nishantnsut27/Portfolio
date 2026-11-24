import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
export const Reveal = ({ children, className = '', kind = 'rise', delay = 0 }: {
  children: ReactNode; className?: string; kind?: 'rise' | 'image' | 'line'; delay?: number;
}) => {
  const reduced = useReducedMotion();
  const start = kind === 'image' ? { opacity: 0, clipPath: 'inset(0 0 14% 0)' }
    : kind === 'line' ? { opacity: 0, x: -18 } : { opacity: 0, y: 20 };
  return (
    <motion.div className={className} initial={reduced ? false : start}
      whileInView={{ opacity: 1, x: 0, y: 0, clipPath: 'inset(0 0 0% 0)' }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ type: 'spring', stiffness: 180, damping: 30, delay: reduced ? 0 : delay }}>
      {children}
    </motion.div>
  );
};
