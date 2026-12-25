import { useCallback, useRef, useState } from 'react';
import { Logo } from '@/components/Logo';
import { Ribbon } from '@/components/Ribbon';
import { Hero } from '@/components/sections/Hero';
import { Work } from '@/components/sections/Work';
import { Results } from '@/components/sections/Results';
import { About } from '@/components/sections/About';
import { Contact } from '@/components/sections/Contact';
import { useRoutes } from '@/lib/route';
import type { Signal } from '@/lib/wires';

/** How each wire looks before anyone touches its demo. */
const START: Signal[] = [
  { dead: true, note: 'nothing gets past the broken service' },
  { cores: 2, note: 'one strand for each document Aditya may read' },
  {},
  { note: 'this side only needs the beads' },
  { note: 'flat line, nobody has been seen' },
  { print: 'TIMETABLES\u2002NOTICES\u2002EXAMS\u2002CAMPUS MAP' },
  { print: 'PLANS\u2002TRAINERS\u2002WHATSAPP' },
];

const App = () => {
  const page = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const [signals, setSignals] = useState(START);
  const touched = useRef(-1e4);
  const beat = useRef(0);
  useRoutes();

  const touch = useCallback(() => {
    touched.current = performance.now();
  }, []);
  const signal = useCallback((wire: number, next: Signal) => {
    setSignals((all) => all.map((s, k) => (k === wire ? { ...s, ...next } : s)));
  }, []);

  return (
    <div className="page" ref={page}>
      <a className="skip" href="/projects">
        Skip to the projects
      </a>
      <Ribbon root={page} pointed={pointed} signals={signals} beat={beat} touched={touched} />
      <span className="lane" data-wire="lane" />
      <span className="lane lane-right" data-wire="lane-right" />
      <header className="top">
        <Logo />
        <nav aria-label="Main">
          <a href="/projects">Projects</a>
          <a href="/results">Results</a>
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
        </nav>
      </header>
      <main>
        <Hero onPoint={setPointed} />
        <Work onTouch={touch} onSignal={signal} beat={beat} />
        <span className="cross" data-wire="cross" />
        <Results />
        <About />
        <Contact />
      </main>
    </div>
  );
};

export default App;
