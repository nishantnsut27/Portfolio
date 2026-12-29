import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import { projects } from './data/content';
import { findPage } from './lib/route';
import './index.css';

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
