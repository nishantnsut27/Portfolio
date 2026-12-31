import { updateDelhiSky } from './lib/delhiSky';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import { projects } from './data/content';
import { findPage } from './lib/route';
import './index.css';
import './components/demos/demos.css';
import './components/scrollbar.css';

updateDelhiSky(Date.now(), import.meta.env.DEV ? new URLSearchParams(location.search).get('sky') ?? undefined : undefined);
const root = document.getElementById('root')!;
const page = findPage(window.location.pathname);
const project = projects.find(p => p.id === page?.target);
if (page?.title) document.title = page.title;
const app = (
  <StrictMode>
    <App project={project} />
  </StrictMode>
);

// Some static hosts serve the home document for a deep link without a trailing slash.
const renderedProject = root.querySelector('article.case')?.id;
if (root.firstElementChild && renderedProject === project?.id) hydrateRoot(root, app);
else createRoot(root).render(app);
