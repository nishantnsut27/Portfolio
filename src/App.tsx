import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { Navigation } from '@/components/layout/Navigation';
import { Hero } from '@/components/sections/Hero';
import { About } from '@/components/sections/About';
import { Skills } from '@/components/sections/Skills';
import { Analytics } from '@/components/sections/Analytics';
import { Projects } from '@/components/sections/Projects';
import { EducationTimeline } from '@/components/sections/EducationTimeline';
import { Contact } from '@/components/sections/Contact';
import { Footer } from '@/components/layout/Footer';

const App = () => {
  useEffect(() => {
    if (!window.location.hash) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    const frame = requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main">Skip to content</a>
      <Navigation />
      <main id="main">
        <Hero />
        <Projects />
        <About />
        <Skills />
        <Analytics />
        <EducationTimeline />
        <Contact />
      </main>
      <Footer />
    </MotionConfig>
  );
};
export default App;
