import { ArrowUpRight } from 'lucide-react';
import { educationHistory } from '@/data/content';
import { Reveal } from '@/components/common/Reveal';
import { SectionHeading } from '@/components/common/SectionHeading';
export const EducationTimeline = () => (
  <section id="education" className="education section shell">
    <SectionHeading title="Where it started" number="05" />
    <div className="education-list">
      {educationHistory.map((item, index) => <Reveal kind="line" className="education-row" key={item.title}>
        <div className="education-date mono"><span className="education-node" />{item.period}<span>{index === 0 ? 'CURRENT' : 'FOUNDATION'}</span></div>
        <div><h3>{index === 0 ? 'Netaji Subhas University of Technology' : 'Jawahar Navodaya Vidyalaya'}</h3>
          <p className="education-degree">{index === 0 ? 'B.Tech · Electronics & Communication Engineering' : 'Secondary & Senior Secondary · CBSE'}</p>
          <p>{index === 0 ? 'Exploring the intersection of embedded systems, intelligent software and modern web development.' : 'Classes 6–12 in a residential learning environment that shaped my curiosity, adaptability and teamwork.'}</p>
          <span className="mono education-location">{item.location}</span>
        </div>
        <ArrowUpRight size={28} strokeWidth={1.3} aria-hidden="true" />
      </Reveal>)}
    </div>
  </section>
);
