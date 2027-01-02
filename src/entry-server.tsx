import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { projects } from './data/content';

export { skyPreview, updateDelhiSky } from './lib/delhiSky';
export { person, projects } from './data/content';
export { default as portrait } from './assets/nishant-transparent.webp';
export { pages } from './lib/route';

export const render = (target: string) =>
  renderToString(
    <StrictMode>
      <App project={projects.find(p => p.id === target)} />
    </StrictMode>,
  );
