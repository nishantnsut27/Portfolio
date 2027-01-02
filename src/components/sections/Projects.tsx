import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Github } from 'lucide-react';
import { spotlightProjects, socialLinks } from '@/data/content';
import { SectionHeading } from '@/components/common/SectionHeading';
import nsutImg from '@/assets/Projects/NSUT-GENIE.png';
import gymImg from '@/assets/Projects/Muscle-torture-fitness.png';
import musicImg from '@/assets/Projects/Notify-music-player.png';
import llmImg from '@/assets/Projects/llmarena.png';
import iotImg from '@/assets/Projects/Iot-based-smart-intruder.png';
import ragImg from '@/assets/Projects/PermissionAwareRAG.png';
import traceDeskImg from '@/assets/Projects/TraceDesk.png';

type Category = 'All' | 'Web' | 'AI' | 'IoT';
const presentation: Record<string, { image: string; category: Category; tags: string; summary: string; color: string }> = {
  'PermissionAwareRAG': { image: ragImg, category: 'AI', tags: 'PERMISSION-AWARE RAG / ENTERPRISE KNOWLEDGE', color: 'rag', summary: 'Useful answers, within the right permissions. An enterprise knowledge assistant that checks access before retrieval and cites the authorized sources behind each answer.' },
  'TraceDesk': { image: traceDeskImg, category: 'AI', tags: 'AI INVESTIGATION / OBSERVABILITY', color: 'tracedesk', summary: 'Follow a failure back to its evidence. Import logs or connect Sentry, investigate with AI, and inspect assessments with citations to the original observations.' },
  'LLM Arena': { image: llmImg, category: 'AI', tags: 'AI COMPARISON / WEB APPLICATION', color: 'arena', summary: 'One prompt. Multiple models. Compare answers, response times and token counts side by side, then decide which model earns its place.' },
  'NSUT Genie': { image: nsutImg, category: 'Web', tags: 'CAMPUS UTILITIES / WEB APPLICATION', color: 'genie', summary: 'A little less campus chaos. Timetables, notices, exam updates and everyday utilities, brought together for NSUT students.' },
  'Notify Music': { image: musicImg, category: 'Web', tags: 'MUSIC STREAMING / FULL STACK', color: 'music', summary: 'Find your next favourite track. A music platform with search, streaming, synced lyrics and playlists across your devices.' },
  'Muscle Torture Fitness': { image: gymImg, category: 'Web', tags: 'FITNESS / RESPONSIVE WEBSITE', color: 'fitness', summary: 'A stronger online presence for a gym, with membership information, trainer highlights and a direct path to WhatsApp onboarding.' },
  'IoT Smart Intruder Detection': { image: iotImg, category: 'IoT', tags: 'ESP32-CAM / CONNECTED HARDWARE', color: 'iot', summary: 'When hardware meets awareness. Motion-triggered footage, mobile alerts and stored evidence, built around an ESP32-CAM.' },
};
const ordered = ['LLM Arena', 'PermissionAwareRAG', 'TraceDesk', 'NSUT Genie', 'Notify Music', 'Muscle Torture Fitness', 'IoT Smart Intruder Detection']
  .map(name => spotlightProjects.find(project => project.name === name)!);

export const Projects = () => {
  const [category, setCategory] = useState<Category>('All');
  const [selectedName, setSelectedName] = useState(ordered[0].name);
  const visible = ordered.filter(project => category === 'All' || presentation[project.name].category === category);
  const selected = visible.find(project => project.name === selectedName) || visible[0];
  const selectCategory = (next: Category) => {
    setCategory(next);
    if (next !== 'All' && presentation[selectedName].category !== next) {
      setSelectedName(ordered.find(project => presentation[project.name].category === next)!.name);
    }
  };
  const projectDetails = (project: typeof selected, mobile = false) => {
    const item = presentation[project.name];
    const index = ordered.indexOf(project);
    const prefix = mobile ? 'mobile' : 'desktop';
    return (
      <article className="project-detail" id={prefix + '-project-' + index} aria-labelledby={prefix + '-title-' + index}>
        <div className={'project-image ' + item.color}>
          <div className="preview-caption">
            <span className="mono">PROJECT {String(index + 1).padStart(2, '0')} / {item.category.toUpperCase()}</span>
            <div className="project-links">
              {project.liveUrl && <a className="text-link" href={project.liveUrl} target="_blank" rel="noopener noreferrer">Live project</a>}
              <a className="text-link code-link" href={project.repoUrl} target="_blank" rel="noopener noreferrer"><Github size={15} /> Source code</a>
            </div>
          </div>
          <a href={project.liveUrl || project.repoUrl} target="_blank" rel="noopener noreferrer" aria-label={project.name + (project.liveUrl ? ': open live project' : ': view source code')}>
            <img src={item.image} alt={project.name + ' project preview'} loading="eager" width="1440" height="900" />
          </a>
        </div>
        <div className="project-detail-bottom">
          <div className="project-copy">
            <h3 className={mobile ? 'sr-only' : undefined} id={prefix + '-title-' + index}>{project.name}</h3>
            <p>{item.summary}</p>
          </div>
          <div className="project-detail-aside">
            <div className="project-tags mono">{item.tags}</div>
          </div>
        </div>
      </article>
    );
  };
  return (
    <section id="projects" className="projects section shell">
      <div className="projects-heading">
        <SectionHeading title="The work register" number="01" />
        <div className="filter-tabs" aria-label="Filter projects">
          {(['All', 'Web', 'AI', 'IoT'] as Category[]).map(tab => (
            <button key={tab} aria-pressed={category === tab} onClick={() => selectCategory(tab)}>
              {tab}{tab === 'All' && <sup>{String(ordered.length).padStart(2, '0')}</sup>}
              {category === tab && <motion.span className="tab-underline" layoutId="project-filter" transition={{ type: 'spring', stiffness: 350, damping: 30 }} />}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">Showing {visible.length} projects. Selected: {selected.name}.</p>
      <div className="work-register">
        <div className="register-index">
          <div className="register-caption mono"><span>PROJECT INDEX</span><span>{String(visible.length).padStart(2, '0')} ENTRIES</span></div>
          <ol className="register-list">
            {visible.map(project => {
              const index = ordered.indexOf(project);
              const isSelected = project.name === selected.name;
              return <li key={project.name}>
                <button className="register-row desktop-register-row" aria-pressed={isSelected} onClick={() => setSelectedName(project.name)}>
                  <span className="register-number mono">{String(index + 1).padStart(2, '0')}</span>
                  <span className="register-name">{project.name}<small>{presentation[project.name].category === 'IoT' ? 'CONNECTED HARDWARE' : presentation[project.name].category === 'AI' ? 'ARTIFICIAL INTELLIGENCE' : 'WEB APPLICATION'}</small></span>
                  <span className="selection-dot" aria-hidden="true" />
                </button>
                <button className="register-row mobile-register-row" aria-expanded={isSelected} aria-controls={'mobile-project-' + index} onClick={() => setSelectedName(project.name)}>
                  <span className="register-number mono">{String(index + 1).padStart(2, '0')}</span>
                  <span className="register-name">{project.name}<small>{presentation[project.name].category.toUpperCase()}</small></span>
                  <span className="selection-dot" aria-hidden="true" />
                </button>
                <div className="mobile-project-panel" hidden={!isSelected}>{projectDetails(project, true)}</div>
              </li>;
            })}
          </ol>
          <div className="register-note"><a className="text-link" href={socialLinks[0].href} target="_blank" rel="noopener noreferrer">More on GitHub</a></div>
        </div>
        <div className="desktop-project-stage">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={selected.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>{projectDetails(selected)}</motion.div>
          </AnimatePresence>
        </div>
      </div>
      <div className="register-footer mono"><span>DESIGNED, DEVELOPED, AND ALWAYS LEARNING.</span><a href="#about">ABOUT THE BUILDER</a></div>
    </section>
  );
};
