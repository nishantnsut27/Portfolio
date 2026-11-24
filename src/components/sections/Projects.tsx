import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Github } from 'lucide-react';
import { spotlightProjects, socialLinks } from '@/data/content';
import { Reveal } from '@/components/common/Reveal';
import { SectionHeading } from '@/components/common/SectionHeading';
import nsutImg from '@/assets/Projects/NSUT-GENIE.png';
import gymImg from '@/assets/Projects/Muscle-torture-fitness.png';
import musicImg from '@/assets/Projects/Notify-music-player.png';
import llmImg from '@/assets/Projects/llmarena.png';
import iotImg from '@/assets/Projects/Iot-based-smart-intruder.png';

type Category = 'All' | 'Web' | 'AI' | 'IoT';
const presentation: Record<string, { image: string; category: Category; tags: string; summary: string; color: string }> = {
  'LLM Arena': { image: llmImg, category: 'AI', tags: 'AI COMPARISON / WEB APPLICATION', color: 'arena', summary: 'One prompt. Multiple models. Compare answers, response times and token counts side by side, then decide which model earns its place.' },
  'NSUT Genie': { image: nsutImg, category: 'Web', tags: 'CAMPUS UTILITIES / WEB APPLICATION', color: 'genie', summary: 'A little less campus chaos. Timetables, notices, exam updates and everyday utilities, brought together for NSUT students.' },
  'Notify Music': { image: musicImg, category: 'Web', tags: 'MUSIC STREAMING / FULL STACK', color: 'music', summary: 'Find your next favourite track. A music platform with search, streaming, synced lyrics and playlists across your devices.' },
  'Muscle Torture Fitness': { image: gymImg, category: 'Web', tags: 'FITNESS / RESPONSIVE WEBSITE', color: 'fitness', summary: 'A stronger online presence for a gym, with membership information, trainer highlights and a direct path to WhatsApp onboarding.' },
  'IoT Smart Intruder Detection': { image: iotImg, category: 'IoT', tags: 'ESP32-CAM / CONNECTED HARDWARE', color: 'iot', summary: 'When hardware meets awareness. Motion-triggered footage, mobile alerts and stored evidence, built around an ESP32-CAM.' },
};
const ordered = ['LLM Arena', 'NSUT Genie', 'Notify Music', 'Muscle Torture Fitness', 'IoT Smart Intruder Detection']
  .map(name => spotlightProjects.find(project => project.name === name)!);

export const Projects = () => {
  const [category, setCategory] = useState<Category>('All');
  const visible = ordered.filter(project => category === 'All' || presentation[project.name].category === category);
  return (
    <section id="projects" className="projects section shell">
      <div className="projects-heading">
        <SectionHeading title="Selected work" number="01" />
        <div className="filter-tabs" aria-label="Filter projects">
          {(['All', 'Web', 'AI', 'IoT'] as Category[]).map(tab => (
            <button key={tab} aria-pressed={category === tab} onClick={() => setCategory(tab)}>
              {tab}{tab === 'All' && <sup>05</sup>}
              {category === tab && <motion.span className="tab-underline" layoutId="project-filter" transition={{ type: 'spring', stiffness: 350, damping: 30 }} />}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">Showing {visible.length} {category === 'All' ? '' : category} projects.</p>
      <motion.div layout className="project-grid">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map(project => {
            const item = presentation[project.name];
            const index = ordered.indexOf(project);
            return (
              <motion.article layout key={project.name} className={`project ${index === 0 ? 'featured-project' : ''}`}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                transition={{ type: 'spring', stiffness: 250, damping: 30 }}>
                <Reveal kind="image" className={`project-image ${item.color}`}>
                  <a href={project.liveUrl || project.repoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${project.name}: ${project.liveUrl ? 'open live project' : 'view source code'}`}>
                    <img src={item.image} alt={`${project.name} project preview`} loading={index === 0 ? 'eager' : 'lazy'} width="1440" height="900" />
                    <span className="image-arrow" aria-hidden="true"><ArrowUpRight size={24} /></span>
                  </a>
                </Reveal>
                <div className="project-copy">
                  <div className="project-kicker mono"><span>BUILD / {String(index + 1).padStart(2, '0')}</span><span>{item.category === 'IoT' ? 'HARDWARE' : item.category.toUpperCase()}</span></div>
                  <h3>{project.name}<span className="project-period">.</span></h3>
                  <p>{item.summary}</p>
                  <div className="project-tags mono">{item.tags}</div>
                  <div className="project-links">
                    {project.liveUrl && <a className="text-link" href={project.liveUrl} target="_blank" rel="noopener noreferrer">Live project <ArrowUpRight size={16} /></a>}
                    <a className="text-link code-link" href={project.repoUrl} target="_blank" rel="noopener noreferrer"><Github size={16} /> Source code <ArrowUpRight size={14} /></a>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>
      <a className="project-end text-link" href={socialLinks[0].href} target="_blank" rel="noopener noreferrer">More experiments on GitHub <ArrowUpRight size={18} /></a>
    </section>
  );
};
