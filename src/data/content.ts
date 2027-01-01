import { galleryShots } from './galleryShots';

export const person = {
  name: 'Nishant Raj',
  email: 'yournishantraj@gmail.com',
  /** Put a PDF in /public and set this to its path, for example '/nishant-raj-resume.pdf'. The link appears once it is set. */
  resume: '' as string,
  links: [
    { label: 'GitHub', href: 'https://github.com/Nishantnsut27' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/nishant-raj-nsut27/' },
    { label: 'LeetCode', href: 'https://leetcode.com/u/yourNishantRaj/' },
    { label: 'Kaggle', href: 'https://www.kaggle.com/nishant30488' },
    { label: 'X', href: 'https://x.com/cvinreview' },
    { label: 'Instagram', href: 'https://instagram.com/yournishantraj' },
  ],
};

type Detail = { title: string; body: string };

export type Project = {
  id: string;
  name: string;
  /** Caption in the project index. */
  short: string;
  topic: string;
  /** The sentence under the project name. */
  lead: string;
  /** What was built and what was measured. */
  notes: string[];
  details: Detail[];
  /** Where a reader can check the numbers. */
  proof?: { label: string; href: string };
  stack: string;
  live?: string;
  code: string;
  shots: { src: string; alt: string }[];
};

/** Shown in this order in the gallery and next-project links. */
export const projects: Project[] = [
  {
    id: 'tracedesk',
    name: 'TraceDesk',
    topic: 'AI Log Analysis',
    short: 'Find the failing service and test a fix.',
    lead: 'Investigate Sentry errors and log files with TraceDesk. Follow a failed checkout across services and test a fix against the logs.',
    notes: [
      'I built TraceDesk to investigate errors from Sentry or a raw log file. Each finding in the report links back to the log line I used to verify it.',
      'By my own timing, investigating a failure takes 60–70% less time, and a finished report arrives in 3–5 minutes.',
    ],
    details: [
      {
        title: 'A claim without a log line is rejected',
        body: 'The agent has to cite saved observations by id, and a report that cites evidence it was never given fails validation. The cost is that some investigations end as “inconclusive”. I prefer that to a confident guess.',
      },
      {
        title: 'Timeouts and retry limits',
        body: 'I set timeouts and retry limits for model requests and capped the database connection pool. That limits how long a slow provider can hold up an investigation.',
      },
    ],
    stack: 'Python, Starlette, LangGraph, PostgreSQL, React, TypeScript, Sentry OAuth',
    live: 'https://tracedesk.nishantraj.me/',
    code: 'https://github.com/Nishantnsut27/TraceDesk',
    shots: galleryShots['tracedesk'],
  },
  {
    id: 'soundrift',
    name: 'Soundrift',
    topic: 'Offline Music Player',
    short: 'Cut the connection and hear how long the music lasts.',
    lead: 'Soundrift caches audio for offline playback. Try the interactive demo to see how long music keeps playing when the network drops.',
    notes: [
      'Upcoming tracks are saved ahead of time by a service worker, which can also seek inside a saved song with no connection at all.',
      'More than 50 people have used it, for over 5,000 plays. Playback starts in under 2 seconds, and caching cut requests to the music provider by 30–40%.',
    ],
    details: [
      {
        title: 'Identical searches share one request',
        body: 'A cache only helps once a request has finished. Soundrift also shares requests that are still running, so identical searches made at the same moment wait on the same promise.',
      },
      {
        title: 'How offline seeking works',
        body: 'Audio elements ask for byte ranges, not whole files. The service worker answers those range requests from the cache, the way a media server would.',
      },
    ],
    stack: 'React, TypeScript, Zustand, Node.js, Express, MongoDB',
    live: 'https://www.soundrift.tech/',
    code: 'https://github.com/Nishantnsut27/soundrift',
    shots: galleryShots['soundrift'],
  },
  {
    id: 'permission-aware-rag',
    name: 'Permission-Aware RAG',
    topic: 'Document Search',
    short: 'Switch accounts to see which sources you can access.',
    lead: 'See how role-based access changes which documents a retrieval-augmented generation (RAG) assistant can search and cite.',
    notes: [
      'Filtering the final answer would still let the model see private documents. I check access before the search, again on the results and once more before sending passages to the model.',
      'In the published evaluation, the right passage was among the top five results 88% of the time, over 63 sample documents.',
    ],
    details: [
      {
        title: 'How the server checks access',
        body: 'Role, department, clearance and seller access all come from the signed-in session. A request can narrow its own scope and can never widen it.',
      },
      {
        title: 'Two searches, one ranking',
        body: 'Vector search understands paraphrases, and BM25 is better at exact names and codes. I merge both lists with reciprocal rank fusion, then rerank. It means keeping two indexes in step, which is most of the work.',
      },
    ],
    proof: { label: 'See the full evaluation', href: 'https://github.com/Nishantnsut27/PermissionAwareRAG#readme' },
    stack: 'Python, Qdrant, Jina embeddings, BM25, React, TypeScript',
    live: 'https://permissionawarerag.vercel.app/',
    code: 'https://github.com/Nishantnsut27/PermissionAwareRAG',
    shots: galleryShots['permission-aware-rag'],
  },
  {
    id: 'llm-arena',
    name: 'LLM Arena',
    topic: 'AI Model Comparison',
    short: 'Compare three replies and vote for the best one.',
    lead: 'Compare responses from three language models, measure sequential and parallel response times, and vote for the clearest answer.',
    notes: [
      'Each answer streams on its own, so a slow model never holds up a fast one, and a failed one can be retried without losing the rest. Votes feed a public leaderboard.',
      'The repository has a benchmark you can run. With three simulated providers, the last answer arrives after 1,509 ms in series and 701 ms in parallel.',
    ],
    details: [
      {
        title: 'The database refuses a second vote',
        body: 'Checking for duplicates in code leaves a gap between the check and the write. A unique constraint on the turn closes it, and the vote is saved inside a transaction.',
      },
      {
        title: 'Three streams, three separate states',
        body: 'I track text, timing and errors separately for each model. If one connection drops, you can retry that model while the other replies keep streaming.',
      },
    ],
    proof: { label: 'See the benchmark', href: 'https://github.com/Nishantnsut27/LLM-arena#verify-and-measure' },
    stack: 'Next.js, TypeScript, PostgreSQL, Prisma, Vercel AI SDK, Clerk',
    live: 'https://llmarena.nishantraj.tech/',
    code: 'https://github.com/Nishantnsut27/LLM-arena',
    shots: galleryShots['llm-arena'],
  },
  {
    id: 'smart-intruder',
    name: 'Smart Intruder',
    topic: 'ESP32-CAM Motion Alerts',
    short: 'Test what triggers the motion sensor.',
    lead: 'Explore our ESP32-CAM motion detector. Try the kitchen simulation to see how a PIR sensor triggers a photo and a phone alert.',
    notes: [
      'A college team project on an ESP32-CAM. Motion raises an interrupt, the buzzer sounds for two seconds, the flash fires for 150 milliseconds, and the photo goes out over HTTPS.',
      'The whole firmware is one Arduino sketch.',
    ],
    details: [],
    stack: 'Arduino C++, ESP32-CAM, HC-SR501 PIR sensor',
    code: 'https://github.com/Nishantnsut27/Smart-intruder-system',
    shots: galleryShots['smart-intruder'],
  },
  {
    id: 'nsut-genie',
    name: 'NSUT Genie',
    topic: 'Campus Timetables and Notices',
    short: 'Check class schedules and campus notices.',
    lead: 'A teammate and I built NSUT Genie so students at NSUT Delhi can check class schedules, exam updates, notices and a campus map.',
    notes: [],
    details: [],
    stack: 'JavaScript, TypeScript, PostgreSQL',
    live: 'https://nsut-genie.netlify.app/',
    code: 'https://github.com/DishantSaini55/GENIEEE',
    shots: galleryShots['nsut-genie'],
  },
  {
    id: 'muscle-torture',
    name: 'Muscle Torture Fitness',
    topic: 'Gym Website',
    short: 'Compare gym plans and meet the trainers.',
    lead: 'Compare membership plans, meet trainers and contact the gym on WhatsApp through this React and TypeScript website.',
    notes: [],
    details: [],
    stack: 'React, TypeScript, Tailwind CSS',
    live: 'https://gym-website-ten-chi.vercel.app/',
    code: 'https://github.com/Nishantnsut27/Gym-Website',
    shots: galleryShots['muscle-torture'],
  },
];
