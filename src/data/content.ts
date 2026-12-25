import tracedesk from '@/assets/shots/tracedesk-2.webp';
import rag from '@/assets/shots/permission-aware-rag-3.webp';
import arena from '@/assets/shots/llm-arena-3.webp';
import soundrift from '@/assets/shots/soundrift.webp';
import genie from '@/assets/shots/nsut-genie.webp';
import gym from '@/assets/shots/muscle-torture-fitness.webp';
import intruder from '@/assets/shots/iot-smart-intruder.webp';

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
    { label: 'X', href: 'https://x.com/nishant30488' },
    { label: 'Instagram', href: 'https://instagram.com/nishant.ofii' },
  ],
};

type Detail = { title: string; body: string };

export type Project = {
  id: string;
  name: string;
  /** Shown beside the plug in the hero. */
  short: string;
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
  shot: string;
  shotAlt: string;
  /** Pixel size of the image when it isn't 1440 by 900. */
  shotSize?: [number, number];
};

/**
 * Order matters: the wire colours follow the resistor colour code,
 * so the first project is brown (1) and the seventh is violet (7).
 */
export const projects: Project[] = [
  {
    id: 'tracedesk',
    name: 'TraceDesk',
    short: 'Finds the service that broke',
    lead: 'When a request fails, every service complains and only one is guilty. TraceDesk works out which.',
    notes: [
      'It takes Sentry events or a raw log file, follows one request across every service it touched, and writes a report where each claim links to the log line behind it.',
      'By my own timing, investigating a failure takes 60–70% less time, and a finished report arrives in 3–5 minutes.',
    ],
    details: [
      {
        title: 'A claim without a log line is rejected',
        body: 'The agent has to cite saved observations by id, and a report that cites evidence it was never given fails validation. The cost is that some investigations end as “inconclusive”. I prefer that to a confident guess.',
      },
      {
        title: 'Every outside call has a limit',
        body: 'Model calls have timeouts and a fixed number of attempts, and database access goes through a bounded pool. A slow provider can spoil one report. It can’t hang the app.',
      },
    ],
    stack: 'Python, Starlette, LangGraph, PostgreSQL, React, TypeScript, Sentry OAuth',
    live: 'https://tracedesk.nishantraj.me/',
    code: 'https://github.com/Nishantnsut27/TraceDesk',
    shot: tracedesk,
    shotAlt: 'TraceDesk showing a failed checkout request traced from the gateway to the billing service',
  },
  {
    id: 'permission-aware-rag',
    name: 'Permission-Aware RAG',
    short: 'Answers only from what you may read',
    lead: 'An assistant for company documents that never reads a file you aren’t cleared for, so it can’t let one slip.',
    notes: [
      'Most document chatbots fetch everything and filter the answer afterwards. By then the model has already seen the secret. Mine checks permissions before the search, after it, and once more before the model gets a word.',
      'In the published evaluation, the right passage was among the top five results 88% of the time, over 63 sample documents.',
    ],
    details: [
      {
        title: 'The server decides who you are',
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
    shot: rag,
    shotAlt: 'Permission-Aware RAG sign-in screen, where you pick a sample account to explore with',
  },
  {
    id: 'llm-arena',
    name: 'LLM Arena',
    short: 'One prompt, three models, you judge',
    lead: 'Send one prompt to three language models, watch them answer side by side, and vote for the one that earned it.',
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
        body: 'Every answer keeps its own text, timing and error. It is more bookkeeping than one shared state, and it is why a single failure stays single.',
      },
    ],
    proof: { label: 'See the benchmark', href: 'https://github.com/Nishantnsut27/LLM-arena#verify-and-measure' },
    stack: 'Next.js, TypeScript, PostgreSQL, Prisma, Vercel AI SDK, Clerk',
    live: 'https://llmarena.nishantraj.tech/',
    code: 'https://github.com/Nishantnsut27/LLM-arena',
    shot: arena,
    shotAlt: 'LLM Arena page for comparing two models head to head',
  },
  {
    id: 'soundrift',
    name: 'Soundrift',
    short: 'Music that survives a bad connection',
    lead: 'A music player for people whose internet comes and goes. The song keeps playing when the network doesn’t.',
    notes: [
      'Upcoming tracks are saved ahead of time by a service worker, which can also seek inside a saved song with no connection at all.',
      'More than 50 people have used it, for over 5,000 plays. Playback starts in under 2 seconds, and caching cut requests to the music provider by 30–40%.',
    ],
    details: [
      {
        title: 'Ten people asking is still one request',
        body: 'A cache only helps once a request has finished. Soundrift also shares requests that are still running, so identical searches made at the same moment wait on the same promise.',
      },
      {
        title: 'Seeking offline means faking a server',
        body: 'Audio elements ask for byte ranges, not whole files. The service worker answers those range requests from the cache, the way a media server would.',
      },
    ],
    stack: 'React, TypeScript, Zustand, Node.js, Express, MongoDB',
    live: 'https://www.soundrift.tech/',
    code: 'https://github.com/Nishantnsut27/soundrift',
    shot: soundrift,
    shotAlt: 'Soundrift home screen with a featured song and a row of trending tracks',
  },
  {
    id: 'smart-intruder',
    name: 'Smart Intruder',
    short: 'A camera that wakes when you move',
    lead: 'A motion sensor, a buzzer and a tiny camera that photographs whoever walks in and sends the picture to a phone.',
    notes: [
      'A college team project on an ESP32-CAM. Motion raises an interrupt, the buzzer sounds for two seconds, the flash fires for 150 milliseconds, and the photo goes out over HTTPS.',
      'The whole firmware is one Arduino sketch.',
    ],
    details: [],
    stack: 'Arduino C++, ESP32-CAM, HC-SR501 PIR sensor',
    code: 'https://github.com/Nishantnsut27/Smart-intruder-system',
    shot: intruder,
    shotAlt: 'ESP32-CAM, motion sensor and buzzer wired on a breadboard, next to a phone that reads Intruder Detected',
    shotSize: [1536, 1024],
  },
  {
    id: 'nsut-genie',
    name: 'NSUT Genie',
    short: 'Campus life in one place',
    lead: 'Timetables, notices, exam updates and a campus map for NSUT students, so nobody has to ask the class group again. Built with a teammate.',
    notes: [],
    details: [],
    stack: 'JavaScript, TypeScript, PostgreSQL',
    live: 'https://nsut-genie.netlify.app/',
    code: 'https://github.com/DishantSaini55/GENIEEE',
    shot: genie,
    shotAlt: 'NSUT Genie home page with the headline Your Campus Genie',
  },
  {
    id: 'muscle-torture',
    name: 'Muscle Torture Fitness',
    short: 'A gym website that gets to the point',
    lead: 'A site for a gym: membership plans, trainers, and a WhatsApp button that gets a visitor talking to a person.',
    notes: [],
    details: [],
    stack: 'React, TypeScript, Tailwind CSS',
    live: 'https://gym-website-ten-chi.vercel.app/',
    code: 'https://github.com/Nishantnsut27/Gym-Website',
    shot: gym,
    shotAlt: 'Muscle Torture Fitness page introducing the gym’s four trainers',
  },
];
