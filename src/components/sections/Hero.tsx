import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { heroContent, socialLinks } from '@/data/content';
export const Hero = () => {
  const reduced = useReducedMotion();
  return (
    <section id="home" className="hero shell" aria-label="Introduction">
      <div className="hero-meta mono">
        <span>DEVELOPER · BUILDER · CURIOUS HUMAN</span>
        <span className="availability"><i /> OPEN TO OPPORTUNITIES</span>
      </div>
      <motion.h1 className="hero-name" aria-label={heroContent.name}
        initial={reduced ? false : { y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 30 }}>
        NISHANT <span>RAJ</span><svg className="name-signal" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M50 0v100M0 50h100M15 15l70 70M15 85l70-70" />
          <circle cx="50" cy="50" r="28" />
        </svg>
      </motion.h1>
      <div className="hero-bottom">
        <p>I connect <strong>software, intelligence & the real world.</strong><br />Final-year engineer at NSUT. Building from New Delhi.</p>
        <div className="hero-actions">
          <a className="button primary" href="#projects">View my work <ArrowDown size={17} /></a>
          <a className="text-link" href={socialLinks[0].href} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={16} /></a>
        </div>
      </div>
    </section>
  );
};
