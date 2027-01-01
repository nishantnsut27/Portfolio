// Writes the rendered page into dist so it can be read without JavaScript. Every address gets a file
// with its own description and preview text, so /about works on a plain static host.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { skyPreview, updateDelhiSky, pages, render, projects, person, portrait } from '../dist-ssr/entry-server.js';

const dist = new URL('../dist/', import.meta.url);
const shell = (await readFile(new URL('index.html', dist), 'utf8')).replace(
  '</head>',
  () => `<script>(${updateDelhiSky})(Date.now(), (${skyPreview})(location.search))</script></head>`,
);
if (!shell.includes('<!--app-->')) throw new Error('dist/index.html has no <!--app--> marker');

const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const swap = (text, pattern, value) => {
  if (!pattern.test(text)) throw new Error(`index.html is missing ${pattern}`);
  return text.replace(pattern, (_, before, after) => before + value + after);
};

const site = 'https://www.nishantraj.me/';
const absolute = path => new URL(path, site).href;
const projectUrl = project => absolute('projects/' + project.id + '/');
const author = {
  '@type': 'Person',
  '@id': site + '#person',
  name: person.name,
  url: site,
  image: absolute(portrait),
  description: pages[0].description,
  address: { '@type': 'PostalAddress', addressLocality: 'New Delhi', addressCountry: 'IN' },
  affiliation: { '@type': 'CollegeOrUniversity', name: 'Netaji Subhas University of Technology', alternateName: 'NSUT Delhi' },
  knowsAbout: ['Full-stack development', 'Applied AI', 'Retrieval-augmented generation', 'TypeScript', 'React', 'Python', 'Embedded systems'],
  sameAs: person.links.map(link => link.href),
};
const creator = { '@id': author['@id'] };
const website = { '@type': 'WebSite', '@id': site + '#website', url: site, name: person.name, publisher: creator };
const works = projects.map(project => ({
  '@type': 'SoftwareSourceCode',
  codeRepository: project.code,
  keywords: project.stack,
  about: project.topic,
  '@id': projectUrl(project) + '#project',
  name: project.name,
  url: projectUrl(project),
  description: project.lead,
  creator,
  image: absolute(project.shots[0].src),
  sameAs: [project.code, project.live].filter(Boolean),
}));

function structuredData(page, work, url) {
  const document = {
    '@type': work ? 'WebPage' : 'ProfilePage',
    '@id': url + '#page',
    url,
    name: page.title,
    description: page.description,
    isPartOf: { '@id': website['@id'] },
    mainEntity: work ? { '@id': work['@id'] } : creator,
    author: creator,
    ...(!work && { mentions: works.map(item => ({ '@id': item['@id'] })) }),
  };
  const graph = [website, author, document, ...(work ? [work] : works)];
  if (work) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: person.name, item: site },
        { '@type': 'ListItem', position: 2, name: work.name, item: url },
      ],
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
}

const urls = [site, ...projects.map(projectUrl)];
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(url => '  <url><loc>' + escape(url) + '</loc></url>'),
  '</urlset>',
  '',
];
await writeFile(new URL('sitemap.xml', dist), sitemap.join('\n'));

const summary = [
  '# ' + person.name,
  '',
  '> ' + author.description,
  '',
  'Official portfolio: ' + site,
  'Education: B.Tech in Electronics and Communication, Netaji Subhas University of Technology (NSUT Delhi), 2023–2027.',
  '',
  '## Projects',
  ...works.map(work => '- [' + work.name + '](' + work.url + '): ' + work.description),
  '',
  '## Profiles',
  ...person.links.map(link => '- [' + link.label + '](' + link.href + ')'),
  '',
];
await writeFile(new URL('llms.txt', dist), summary.join('\n'));

for (const page of pages) {
  const work = works.find(item => new URL(item.url).pathname === page.path + '/');
  const canonical = work?.url ?? site;
  const metadataTags = [
    '<meta name="twitter:description" content="' + escape(page.description) + '" />',
    '<meta name="twitter:image" content="' + (work?.image ?? absolute('og.jpg')) + '" />',
    '<script type="application/ld+json">' + structuredData(work ? page : pages[0], work, canonical) + '</script>',
  ];
  if (work) {
    metadataTags.push('<link rel="preload" as="image" href="' + escape(new URL(work.image).pathname) + '" />');
  }
  const html = shell.replace('<!--page-metadata-->', () => metadataTags.join('\n    ')).replace('<!--app-->', () => render(page.target));
  const description = escape(page.description);
  let out = swap(html, /(<meta name="description" content=")[^"]*(")/, description);
  out = swap(out, /(<meta property="og:description" content=")[^"]*(")/, description);
  out = swap(out, /(<link rel="canonical" href=")[^"]*(")/, canonical);
  out = swap(out, /(<meta property="og:url" content=")[^"]*(")/, canonical);
  if (work) {
    const shot = projects.find(project => project.id === page.target).shots[0];
    out = swap(out, /(<meta property="og:image" content=")[^"]*(")/, escape(work.image));
    out = swap(out, /(<meta property="og:image:alt" content=")[^"]*(")/, escape(shot.alt));
    out = out.replace(/ *<meta property="og:image:(width|height)"[^>]+>/g, '');
  }
  if (page.title) {
    const title = escape(page.title);
    out = swap(out, /(<title>)[^<]*(<\/title>)/, title);
    out = swap(out, /(<meta property="og:title" content=")[^"]*(")/, title);
    out = swap(out, /(<meta name="twitter:title" content=")[^"]*(")/, title);
  }
  const folder = new URL(`.${page.path === '/' ? '/' : `${page.path}/`}`, dist);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('index.html', folder), out);
}
await rm(new URL('../dist-ssr', import.meta.url), { recursive: true });
console.log(`prerendered ${pages.length} pages`);
