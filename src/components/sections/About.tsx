import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Reveal } from '@/components/common/Reveal';
import { SectionHeading } from '@/components/common/SectionHeading';
const words = 'I like understanding how things work. Then making them work better.'.split(' ');
const StatementWord = ({ word, index, progress }: { word: string; index: number; progress: MotionValue<number> }) => {
  const color = useTransform(progress, [index / words.length, (index + 1) / words.length], ['#87918a', '#f2f1eb']);
  const reduced = useReducedMotion();
  return <motion.span style={{ color: reduced ? '#f2f1eb' : color }}>{word}{' '}</motion.span>;
};
export const About = () => {
  const statement = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: statement, offset: ['start 0.95', 'end 0.45'] });
  return (
    <section id="about" className="about dark-section section">
      <div className="shell">
        <SectionHeading title="The person behind the builds" number="02" />
        <p ref={statement} className="about-statement">{words.map((word, index) => <StatementWord key={index} word={word} index={index} progress={scrollYProgress} />)}</p>
        <div className="about-grid">
          <Reveal kind="image" className="portrait-frame">
            <img src="/assets/Nishant.png" alt="Nishant Raj" width="720" height="880" loading="lazy" />
            <div className="portrait-caption mono"><span>NISHANT RAJ</span><span>NEW DELHI, IN</span></div>
          </Reveal>
          <Reveal className="about-copy">
            <span className="eyebrow mono">A LITTLE CONTEXT</span>
            <h3>An engineer by education.<br />A builder by instinct.</h3>
            <p>I’m Nishant, a final-year Electronics & Communication student at Netaji Subhas University of Technology. My curiosity usually starts with a question: could this be simpler, smarter, or more useful?</p>
            <p>That’s taken me from web applications and AI experiments to connected hardware. I enjoy the whole process — figuring out the problem, writing the code, and shaping an interface that makes sense.</p>
            <p>Between builds, you’ll find me working through algorithms, exploring machine learning, and learning from the things that don’t work the first time.</p>
            <dl className="about-facts">
              <div><dt className="mono">BASED IN</dt><dd>New Delhi, India</dd></div>
              <div><dt className="mono">CURRENT CHAPTER</dt><dd>B.Tech · NSUT · Class of 2027</dd></div>
              <div><dt className="mono">LOOKING FOR</dt><dd>Internships & freelance projects</dd></div>
            </dl>
            <a className="text-link" href="#contact">Have something in mind? <ArrowUpRight size={18} /></a>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
