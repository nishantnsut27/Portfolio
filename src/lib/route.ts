import { useEffect } from 'react';
import { projects } from '@/data/content';
import { solved } from '@/data/leetcode.json';

/** Each project has its own page. The remaining routes are sections on the homepage. */
type Page = { title?: string; path: string; target: string; description: string };

const about = 'Nishant Raj is a final-year electronics student at NSUT Delhi who builds full-stack apps and AI tools.';

export const pages: Page[] = [
  {
    path: '/',
    target: 'top',
    title: 'Nishant Raj | Full-Stack Developer & Applied AI | NSUT Delhi',
    description: 'Nishant Raj is a full-stack developer and electronics student at NSUT Delhi. Explore his work in applied AI, web development and embedded systems.',
  },
  {
    path: '/projects',
    target: 'projects',
    description: 'Explore TraceDesk, Soundrift, Permission-Aware RAG, LLM Arena and Smart Intruder through interactive demos, plus NSUT Genie and Muscle Torture Fitness.',
  },
  ...projects.map((p) => ({ path: `/projects/${p.id}`, target: p.id, title: `${p.name} – ${p.topic} | Nishant Raj`, description: p.lead })),
  {
    path: '/results',
    target: 'results',
    description: `41st of 4,317 in a Kaggle competition, 3rd among 1,500+ teams at the NSUT Hackathon, and ${solved.all.solved} problems solved on LeetCode.`,
  },
  { path: '/about', target: 'about', description: about },
  {
    path: '/contact',
    target: 'contact',
    description: 'Write to Nishant Raj about an internship, freelance work, or anything on this site.',
  },
];

const clean = (path: string) => path.replace(/\/+$/, '') || '/';
export const findPage = (path: string) => pages.find((p) => p.path === clean(path));

const show = (page: Page, behavior: ScrollBehavior) => {
  const node = document.getElementById(page.target);
  if (!node) return;
  if (page.path === '/') window.scrollTo({ top: 0, behavior });
  else node.scrollIntoView({ behavior });
};

/** Turns clicks on links like /about into a scroll, and opens the page at the right section. */
export function useRoutes(projectId?: string) {
  useEffect(() => {
    // Direct links to a project demo, the notes or the expanded activity calendar.
    const reveal = () => {
      const id = window.location.hash.slice(1);
      if (id === 'page-top') return true;
      if (id !== 'notes' && id !== 'activity' && id !== 'demo') return false;
      const section = document.getElementById(id);
      if (!section) return false;
      const details = section.querySelector('details');
      if (details) details.open = true;
      requestAnimationFrame(() => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
      return true;
    };
    window.addEventListener('hashchange', reveal);
    const stop = () => window.removeEventListener('hashchange', reveal);
    const anchored = reveal();
    if (projectId) return stop;
    // Links shared before the site had real addresses looked like /#about.
    const old = pages.find((p) => window.location.hash.slice(1) === p.target);
    if (old?.path.startsWith('/projects/')) {
      window.location.replace(old.path + '/');
      return;
    }
    if (old) window.history.replaceState(null, '', old.path);

    const first = findPage(window.location.pathname);
    // A reload or the back button already restores the scroll position.
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    let touched = false;
    if (!anchored && first && first.path !== '/' && (old || entry?.type === 'navigate')) {
      show(first, 'instant');
      // Late fonts move the page, so aim once more unless the reader has taken over.
      void document.fonts?.ready.then(() => requestAnimationFrame(() => !touched && show(first, 'instant')));
    }
    const take = () => {
      touched = true;
    };

    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest?.('a');
      if (!link || link.target || link.origin !== window.location.origin || link.hash === '#page-top') return;
      const page = findPage(link.pathname);
      if (!page || page.path.startsWith('/projects/')) return;
      event.preventDefault();
      touched = true;
      if (window.location.hash || clean(window.location.pathname) !== page.path) window.history.pushState(null, '', page.path);
      show(page, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
      document.getElementById(page.target)?.focus({ preventScroll: true });
    };

    document.addEventListener('click', click);
    const hands = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    hands.forEach((type) => window.addEventListener(type, take, { passive: true, once: true }));
    return () => {
      touched = true;
      stop();
      document.removeEventListener('click', click);
      hands.forEach((type) => window.removeEventListener(type, take));
    };
  }, [projectId]);
}
