import { motion, useReducedMotion } from 'framer-motion';
import { heroContent, socialLinks } from '@/data/content';
export const Hero = () => {
  const reduced = useReducedMotion();
  return (
    <section id="home" className="hero shell" aria-label="Introduction">
      <div className="hero-meta mono">
        <span>PERSONAL PORTFOLIO / NEW DELHI, INDIA</span>
        <span className="availability"><i /> OPEN TO INTERNSHIPS & FREELANCE</span>
      </div>
      <motion.div className="hero-intro"
        initial={reduced ? false : { y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 30 }}>
        <h1>I’m <em>{heroContent.name}.</em><br />I build things that <span>make sense.</span></h1>
        <div className="hero-note">
          <p>Software, intelligence, and the world beyond the screen. Final-year Electronics & Communication engineer at NSUT.</p>
          <div className="hero-actions">
            <a className="text-link" href="#projects">Explore my work</a>
            <a className="text-link" href={socialLinks[0].href} target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>
      </motion.div>
      <div className="hero-footnote mono"><span>FULL-STACK DEVELOPMENT / AI & ML / CONNECTED HARDWARE</span></div>
    </section>
  );
};
