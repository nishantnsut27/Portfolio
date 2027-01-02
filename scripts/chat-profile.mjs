// Generate only the public fields used in the portfolio. Run from the site root.
import {createServer} from 'vite';
import {readFile, writeFile} from 'node:fs/promises';

const vite = await createServer({ server: {middlewareMode:true, hmr:false}, appType:'custom' });
try {
  const {person,projects} = await vite.ssrLoadModule('/src/data/content.ts');
  const lc = JSON.parse(await readFile('src/data/leetcode.json', 'utf8'));
  // Reviewed professional details from Nishant's handoff. Keep the raw document private.
  // Only these portfolio projects may enter either chat or recruiter context.
  const catalog = [
    ['soundrift', 'major', ['Full-stack web', 'Backend & APIs', 'Streaming']],
    ['tracedesk', 'major', ['Applied AI & LLMs', 'Backend & APIs', 'Observability']],
    ['llm-arena', 'major', ['Applied AI & LLMs', 'Full-stack web', 'Streaming']],
    ['permission-aware-rag', 'major', ['Applied AI & LLMs', 'Backend & APIs', 'RAG & document search']],
    ['smart-intruder', 'additional', ['Embedded systems & IoT']],
    ['nsut-genie', 'additional', ['Full-stack web', 'Campus tools']],
    ['muscle-torture', 'additional', ['Frontend & UI']],
  ].map(([id, tier, topics]) => {
    const project = projects.find(p => p.id === id);
    if (!project) throw new Error('Unknown portfolio project ' + id);
    return {...project, tier, topics};
  });
  const notes = {
    tracedesk: 'Import a Sentry snapshot or paste logs, select an incident, run an investigation and open a citation to inspect the original observation. PostgreSQL indexes evidence. Trace and span relationships connect services when present.',
    soundrift: 'Search for a song, queue it and save a supported track offline. The PWA uses browser Cache Storage on that device. Account playlists and favorites sync separately. JioSaavn is primary, Jamendo a fallback. Recovery retries are bounded.',
    'permission-aware-rag': 'Try the same question with two demo personas and compare the cited sources. The 11 Nov 2026 snapshot combines 23 targeted cases across runs. Recall@5 was 88.04%, answer correctness 67.39%, 14 passed and 9 failed. These measure different things.',
    'llm-arena': 'Pick two or three models, send one prompt, compare latency and token use, then vote on completed responses. Pairwise comparisons update Elo rankings. The sample is simulated.',
    'smart-intruder': 'Smart Intruder Detection System is an embedded prototype. Trigger the PIR in the kitchen simulation. The hardware uses Wi-Fi to upload an image to a backend that alerts a mobile client. No measured detection accuracy.',
    'nsut-genie': 'Explore campus resources and compare class schedules with notices. Team project. Individual module ownership and its connection to the hackathon award remain unconfirmed.',
    'muscle-torture': 'Personal mobile-first frontend project. Browse trainers and plans, try the BMI calculator, then use EmailJS or a prefilled WhatsApp message. Includes Google Maps and Framer Motion.',
  };
  const kaggle = [
    ['Predicting Student Test Scores', 'RMSE', 41, 4317, 'Top 1%. Target exam_score. Linear regression validation RMSE 8.87, not a leaderboard score. Also tried Random Forest.'],
    ['Predicting Heart Disease', 'ROC-AUC', 107, 4370, 'Tried XGBoost, LightGBM, CatBoost and Random Forest with K-fold validation, feature engineering and tuning.'],
    ['Predict Customer Churn', 'ROC-AUC', 456, 4142],
    ['Predicting Irrigation Need', 'Balanced Accuracy', 245, 4315],
    ['Predicting F1 Pit Stops', 'ROC-AUC', 186, 3022],
    ['March Machine Learning Mania 2026', 'Brier score', 1260, 3462],
  ];
  const sections = {
    profile: {
      id:'nishant', name:person.name, current_role:'Full-stack developer and final-year electronics student at NSUT Delhi',
      current_status:'Open to full-stack and applied AI internships and freelance work. Leads PR for Moksha, NSUT’s annual festival. Attended Jawahar Navodaya Vidyalaya, Jaffarpur Kalan (2015–2022). His interests span backend systems, applied AI and reliability, from embedded prototypes to full-stack applications. Public email: '+person.email,
    },
    education: [{id:'nsut', type:'undergraduate', institution:'Netaji Subhas University of Technology, Delhi',
      degree:'B.Tech', field:'Electronics and Communication', start_year:2023, end_year:2027, status:'Final year, expected graduation in 2027'}],
    projects: catalog.map(p=>({
      id:p.id, name:p.name, tier:p.tier, topics:p.topics, description:p.lead, category:p.topic, repository:p.code,
      technologies:p.stack.split(', '),
      features:[...p.notes.map(note =>
        p.id === 'soundrift' && note.includes('5,000') ? 'Reported by Nishant: '+note :
        p.id === 'permission-aware-rag' && note.includes('88%') ? 'The sample corpus has 63 documents.' : note
      ), ...(notes[p.id] ? [notes[p.id]] : []),
        ...(p.proof ? [p.proof.label+' '+p.proof.href] : []), ...(p.details ?? []).map(d=>d.title+' — '+d.body),
        'Walkthrough: https://www.nishantraj.me/projects/'+p.id+'/', ...(p.live ? ['Live demo: '+p.live] : [])],
    })),
    skills:catalog.map(p=>({id:p.id, category:p.name, skills:p.stack.split(', ')})),
    experience:[{
      id:'valours', company:'VALOURS.in', role:'Software Engineering Intern', start_year:2026, end_year:2026,
      responsibilities:['Resume-reported, June to August 2026. Worked on product search, shopping cart, reusable storefront components and checkout integration with the team.'],
    }], certifications:[],
    achievements:[
      ...kaggle.map(([name, metric, rank, teams, detail], i) => ({
        id:'kaggle-'+(i+1), platform:'Kaggle',
        title:name+' — reported rank '+rank+' of '+teams.toLocaleString('en-US')+' teams',
        description:[metric,detail,'https://www.kaggle.com/competitions/'+(i===5?'march-machine-learning-mania-2026':'playground-series-s6e'+(i+1))].filter(Boolean).join(' '),
      })),
      {id:'titanic',platform:'Kaggle',title:'Also reported participation in Titanic and Spaceship Titanic. Ranks unknown.'},
      {id:'hackathon',title:'His team took third place (second runner-up) at an NSUT hackathon. Event name, year, team count and project are unconfirmed.'},
      {id:'campus',title:'Reported campus activities',description:'Planning technical events at NSUT IIF. NPTEL preparation in Psychology of Learning and Responsible and Safe AI. No confirmed course certificates.'},
      {id:'leetcode',platform:'LeetCode',title:'Snapshot on '+lc.updated+' — '+lc.solved.all.solved+' problems solved, contest rating '+lc.contest.rating,
        description:lc.solved.easy.solved+' easy, '+lc.solved.medium.solved+' medium, '+lc.solved.hard.solved+' hard. '+lc.contest.attended+' contests. Practices DSA in C++ including hash maps.'},
    ],
    socials:[{id:'portfolio',platform:'Portfolio',url:'https://www.nishantraj.me/'},
      ...person.links.filter(l=>['GitHub','LinkedIn','LeetCode','Kaggle'].includes(l.label))
        .map(l=>({id:l.label.toLowerCase(),platform:l.label,url:l.href}))],
  };
  for (const [section,data] of Object.entries(sections)) {
    await writeFile('backend/app/data/'+section+'.json',JSON.stringify(data,null,2)+'\n');
  }
} finally { await vite.close(); }
