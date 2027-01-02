import { ArrowUpRight, Braces, Cpu, Workflow } from 'lucide-react';
import { Reveal } from '@/components/common/Reveal';
import { SectionHeading } from '@/components/common/SectionHeading';
import { skills } from '@/data/content';
const groups = [
  { title: 'Interfaces & experiences', note: 'From components to complete products.', Icon: Braces, names: ['React', 'Next.js', 'JavaScript', 'TypeScript', 'Tailwind CSS'] },
  { title: 'Logic & intelligence', note: 'The systems behind the screen.', Icon: Workflow, names: ['Python', 'Node.js', 'GitHub'] },
  { title: 'Hardware & the real world', note: 'Connecting code to something tangible.', Icon: Cpu, names: ['C++', 'Arduino'] },
];
export const Skills = () => (
  <section id="skills" className="skills section shell">
    <SectionHeading title="My working toolkit" number="03" />
    <div className="toolkit-list">
      {groups.map(({ title, note, Icon, names }, index) => <Reveal kind="line" key={title} className="toolkit-row" delay={index * 0.05}>
        <span className="toolkit-index mono">0{index + 1}</span>
        <div className="toolkit-label"><Icon size={24} strokeWidth={1.5} /><h3>{title}</h3><p>{note}</p></div>
        <ul className="toolkit-tools">{names.map(name => {
          const skill = skills.find(item => item.name === name);
          return <li key={name} title={skill?.category}>{name}</li>;
        })}</ul>
        <ArrowUpRight className="toolkit-arrow" size={26} strokeWidth={1.4} aria-hidden="true" />
      </Reveal>)}
    </div>
  </section>
);
