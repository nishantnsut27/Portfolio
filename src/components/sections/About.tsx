import { Portrait } from '@/components/Portrait';

const past = [
  {
    when: '2023 – 2027',
    what: 'B.Tech in Electronics and Communication, NSUT Delhi',
    note: 'Also public relations lead for Moksha, the annual festival.',
  },
  {
    when: '2015 – 2022',
    what: 'Jawahar Navodaya Vidyalaya, Jaffarpur Kalan',
    note: 'A government boarding school you enter through a national exam. I was there from class 6 to 12.',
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
        I’m a final-year electronics student at NSUT Delhi. One of my college projects involved wiring a motion sensor to a camera and getting it to send a photo to a phone.
      </p>
      <p>
        These days I spend more time writing software. I built TraceDesk to track down errors across services, and a teammate and I built NSUT Genie
        to keep our timetables and campus notices in one place.
      </p>
      <p>I’m looking for internships and freelance work in full-stack development or applied AI.</p>
    </div>
    <div className="education">
      <h3>Education</h3>
      <EducationTimeline />
    </div>
  </section>
);
