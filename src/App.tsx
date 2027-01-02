import { DelhiTime } from '@/components/DelhiTime';
import { Assistant } from '@/components/chat/Assistant';
import { Logo } from '@/components/Logo';
import { Backdrop } from '@/components/Backdrop';
import { Hero } from '@/components/sections/Hero';
import { Gallery } from '@/components/sections/Gallery';
import { type Project } from '@/data/content';
import { Work } from '@/components/sections/Work';
import { Results } from '@/components/sections/Results';
import { About } from '@/components/sections/About';
import { Contact } from '@/components/sections/Contact';
import { useRoutes } from '@/lib/route';

const App = ({ project }: { project?: Project }) => {
  useRoutes(project?.id);

  return (
    <div id="page-top" className={project ? "page" : "page home"}>
      <Backdrop />
      <a className="skip" href={project ? '#' + project.id : '/projects'}>
        Skip to {project ? project.name : 'the projects'}
      </a>
      <header className="top">
        <Logo />
        <nav aria-label="Main">
          <a href="/projects">Projects</a>
          <a href="/results">Results</a>
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
        </nav>
        <DelhiTime />
      </header>
      <main>
        {project ? <Work project={project} /> : (
          <>
            <Hero />
            <Gallery />
            <Results />
            <About />
          </>
        )}
        <Contact />
      </main>
      <Assistant />
    </div>
  );
};

export default App;
