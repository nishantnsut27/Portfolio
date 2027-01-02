import { Portrait } from '@/components/Portrait';

const past = [
  {
    when: '2023 – 2027',
    what: 'B.Tech in Electronics and Communication, NSUT Delhi',
    note: 'I lead public relations for Moksha, NSUT’s annual festival.',
  },
  {
    when: '2015 – 2022',
    what: 'Jawahar Navodaya Vidyalaya, Jaffarpur Kalan',
    note: 'I studied here from Class 6 through Class 12.',
  },
];

const EducationTimeline = () => (
  <ol className="past" aria-label="Education">
    {past.map(({ when, what, note }) => (
      <li key={what}>
        <p className="when">{when}</p>
        <h4>{what}</h4>
        <p>{note}</p>
      </li>
    ))}
  </ol>
);

export const About = () => (
  <section id="about" className="about" tabIndex={-1}>
    <Portrait />
    <div className="about-words">
      <h2>About me</h2>
      <p className="lead">
        I’m Nishant Raj, a full-stack developer studying electronics at Netaji Subhas University of Technology (NSUT Delhi). For a college project, my team and I built <a href="/projects/smart-intruder/">Smart Intruder</a>, a camera that sends a photo to a phone when it detects motion.
      </p>
      <p>
        These days I spend more time writing software. I built <a href="/projects/tracedesk/">TraceDesk</a> to track down errors across services, and a teammate and I built <a href="/projects/nsut-genie/">NSUT Genie</a>
        to keep our timetables and campus notices in one place.
      </p>
    </div>
    <div className="education">
      <h3>Education</h3>
      <EducationTimeline />
    </div>
  </section>
);
