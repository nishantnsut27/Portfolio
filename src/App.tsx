import { Logo } from '@/components/Logo';
import { Backdrop } from '@/components/Backdrop';
import { Hero } from '@/components/sections/Hero';
import { Work } from '@/components/sections/Work';
import { Results } from '@/components/sections/Results';
import { About } from '@/components/sections/About';
import { Contact } from '@/components/sections/Contact';
import { useRoutes } from '@/lib/route';

const App = () => {
  useRoutes();

  return (
    <div className="page">
      <Backdrop />
      <a className="skip" href="/projects">
        Skip to the projects
      </a>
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
        <Hero />
        <Work />
        <Results />
        <About />
        <Contact />
      </main>
    </div>
  );
};

export default App;
