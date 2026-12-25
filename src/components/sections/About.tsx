import { Portrait } from '@/components/Portrait';

const past = [
  {
    when: '2023 to 2027',
    what: 'B.Tech in Electronics and Communication, NSUT Delhi',
    note: 'Also public relations lead for Moksha, the annual festival.',
  },
  {
    when: '2015 to 2022',
    what: 'Jawahar Navodaya Vidyalaya, Jaffarpur Kalan',
    note: 'A government boarding school you enter through a national exam. I was there from class 6 to 12.',
  },
];

export const About = () => (
  <section id="about" className="about" tabIndex={-1}>
    <div className="about-photo">
      <Portrait />
    </div>
    <div className="about-words">
      <h2>I study circuits and ship software</h2>
      <p className="lead">
        Electronics teaches you to ask where a signal went. I ask the same thing of code: who sent this, what changed it, and where did it stop?
      </p>
      <p>
        That question runs through most of what I build. I’m looking for internships and freelance work in full-stack or applied AI, where I can own a
        feature from the database to the button.
      </p>
      <ol className="past">
        {past.map((p) => (
          <li key={p.what}>
            <h3>{p.what}</h3>
            <p className="when">{p.when}</p>
            <p>{p.note}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);
