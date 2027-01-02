import { useEffect, useRef, useState } from 'react';
import { person, projects } from '@/data/content';
import { CatMark } from '../Logo';
import { useReducedMotion } from '@/lib/hooks';
import { useAutoGrowTextarea } from './useAutoGrowTextarea';
import { API_BASE_URL, analyzeJobDescription, clearRecruiterContext, streamChat, friendlyChatError, ChatRequestError } from './api';
import './chat.css';

const suggestions = [
  'Who is Nishant?',
  'Walk me through TraceDesk.',
  'Which AI projects has he built?',
  'What’s his tech stack?',
  'How can I get in touch?',
];

const icons = {
  visitor: 'M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  close: 'M6 6l12 12M18 6 6 18',
  reset: 'M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6M17.5 3.5a2.12 2.12 0 0 1 3 3l-9 9-4 1 1-4z',
  send: 'M12 19V5M5.5 11.5 12 5l6.5 6.5',
  stop: 'M6 6h12v12H6z',
  ask: 'M5 12h14m-6-6 6 6-6 6',
  clip: 'M20.5 11.5 12 20a6 6 0 0 1-8.5-8.5l8.6-8.6a4 4 0 0 1 5.7 5.7l-8.6 8.6a2 2 0 0 1-2.8-2.8L14 6.8',
};
function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={name === 'stop' ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth={name === 'send' ? 2.6 : 1.9} strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}

// Resolve internal links from the site catalogue, never from a model-generated slug.
const trustedLinks = new Set([
  'https://www.nishantraj.me', 'https://www.nishantraj.me/contact',
  ...person.links.map(link => link.href),
  ...projects.flatMap(p => [p.code, p.live, p.proof?.href]),
].filter((url): url is string => !!url).map(url => url.replace(/\/$/, '')));

const projectNames = projects.map(project => ({
  project,
  match: new RegExp('\\b' + project.name.split(/[- ]/).join('[\\s–‑-]+') + '\\b', 'i'),
}));

function Answer({ text, writing }: { text: string; writing: boolean }) {
  const mentioned = new Set(projectNames.filter(({match}) => match.test(text)).map(({project}) => project));
  const plain = text.replace(/^#{1,5} (.+)$/gm, '**$1**').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '$1 $2')
    .replace(/(?<![\w./-])(?:https:\/\/(?:www\.)?nishantraj\.me)?\/projects\/([\w-]+)\/?/gi, (url, id) => {
      const project = projects.find(p => p.id === id.toLowerCase());
      if (project) mentioned.add(project);
      return project ? '' : url;
    })
    .replace(/\(\s*(?:(?:walkthrough|project page|demo|link)\s*:?\s*)?\)/gi, '')
    .replace(/(?:^|\n)[ \t]*(?:walkthrough|project page|link)\s*:\s*$/i, '')
    .trimEnd();
  return <>{plain.split(/(https:\/\/[^\s<>]+|\*\*[^*\n]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2,-2)}</strong>;
    if (!part.startsWith('https://')) return part;
    const href = part.replace(/[.,;)]+$/, '');
    if (!trustedLinks.has(href.replace(/\/$/, '')) &&
        !/^https:\/\/www\.kaggle\.com\/competitions\/(?:playground-series-s6e[1-5]|march-machine-learning-mania-2026)(?:\/leaderboard)?\/?$/.test(href)) return part;
    if (writing && href === part && plain.endsWith(part)) return part;
    return <a key={i} href={href} target="_blank" rel="noopener noreferrer">{href}</a>;
  })}
  {!writing && mentioned.size > 0 && <span className="n-project-links">
    {[...mentioned].map(p => <a key={p.id} href={'/projects/' + p.id + '/'}>
      Explore {p.name} <Icon name="ask" />
    </a>)}
  </span>}</>;
}

type Turn = { question: string; answer: string; error?: string; stopped?: boolean };

export function Assistant() {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<{ right: number; bottom: number } | null>(null);
  const [replySize, setReplySize] = useState(16);
  const upload = useRef<HTMLInputElement>(null);
  const conversation = useRef<string | null>(null);
  const active = useRef<AbortController | null>(null);
  const follow = useRef(true);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File>();
  const [context, setContext] = useState('');
  const [quota, setQuota] = useState<{remaining: number; until: number}>();
  const [now, setNow] = useState(Date.now);
  const [removing, setRemoving] = useState(false);
  const quotaVersion = useRef(0);
  const seconds = quota ? Math.max(0, Math.ceil((quota.until-now)/1000)) : 0;
  const blocked = seconds > 0;
  async function checkQuota() {
    const version = ++quotaVersion.current;
    try {
      const res = await fetch(API_BASE_URL + '/api/chat/quota', {cache:'no-store'});
      if (!res.ok) return;
      const data = await res.json();
      if (version !== quotaVersion.current) return;
      const time = Date.now();
      setNow(time);
      setQuota({remaining:data.remaining, until:time + data.retry_after * 1000});
    } catch { /* The server enforces the limit even when status is unavailable. */ }
  }
  useEffect(() => {
    if (!open) return;
    void checkQuota();
    window.addEventListener('focus', checkQuota);
    return () => window.removeEventListener('focus', checkQuota);
  }, [open]);
  useEffect(() => {
    if (!open || !blocked || !quota) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= quota.until) void checkQuota();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, blocked, quota]);
  const [notice, setNotice] = useState('');
  const input = useAutoGrowTextarea(draft);
  const reduced = useReducedMotion();

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    const el = list.current;
    if (open && el && follow.current) el.scrollTop = turns.length ? el.scrollHeight : 0;
  }, [turns, open, busy, replySize, quota]);

  // Avoid an unusable launcher before the deployment has an API origin.
  if (!API_BASE_URL) return null;

  function resize(width?: number, height?: number) {
    const panel = dialog.current;
    if (!panel) return;
    panel.style.setProperty('--chat-width', width ? Math.max(370, Math.min(width, 820)) + 'px' : '');
    panel.style.setProperty('--chat-height', height ? Math.max(375, Math.min(height, window.innerHeight)) + 'px' : '');
    if (list.current && follow.current) list.current.scrollTop = list.current.scrollHeight;
  }

  function reset() {
    active.current?.abort();
    active.current = null;
    const id = conversation.current;
    if (id) void fetch(API_BASE_URL + '/api/chat/' + encodeURIComponent(id), { method: 'DELETE' }).catch(() => {});
    conversation.current = null;
    follow.current = true;
    setTurns([]); setDraft(''); setBusy(false); setNotice(''); setContext(''); setFile(undefined);
    input.current?.focus();
  }

  async function send(raw: string) {
    const message = raw.trim();
    if (blocked || removing || active.current || (!message && !file)) return;
    const ctl = new AbortController();
    active.current = ctl;
    const question = file ? file.name + (message ? '\n' + message : '') : message;
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus({preventScroll:true});
    const turn: Turn = { question, answer: '' };
    setBusy(true); setDraft(''); setNotice(''); setFile(undefined);
    setTurns(old => [...old, turn]);
    follow.current = true;
    let answer = '', shown = '', timer = 0, timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; ctl.abort(); }, file ? 120000 : 90000);
    const paint = (extra: Partial<Turn> = {}) => {
      if (active.current !== ctl) return;
      const next = { ...turn, answer: shown, ...extra };
      setTurns(old => [...old.slice(0,-1), next]);
    };
    // Drain bursts separately from network reads, even when a proxy buffers the SSE.
    const animate = () => {
      timer = 0;
      if (ctl.signal.aborted || shown.length >= answer.length) return;
      const backlog = answer.length - shown.length;
      const step = reduced ? backlog : Math.max(2, Math.ceil(backlog / 55));
      let end = shown.length + step;
      if (/[\uD800-\uDBFF]/.test(answer.charAt(end-1))) end++;
      shown = answer.slice(0, end);
      paint();
      if (shown !== answer) timer = window.setTimeout(animate, 24);
    };
    function append(chunk: string) {
      answer += chunk;
      if (!timer) timer = window.setTimeout(animate, 16);
    }
    try {
      if (file) {
        const result = await analyzeJobDescription(file, conversation.current, message, false, ctl.signal);
        if (ctl.signal.aborted) { paint({ stopped: true }); return; }
        conversation.current = result.conversation_id;
        setContext(file.name);
        append(result.report);
      } else {
        let done = false;
        for await (const event of streamChat(message, conversation.current, ctl.signal)) {
          if (ctl.signal.aborted) break;
          if (event.type === 'conversation') conversation.current = event.conversation_id;
          if (event.type === 'delta') append(event.content);
          if (event.type === 'error') throw new ChatRequestError(event.error, event.status_code, event.code);
          if (event.type === 'done') done = true;
        }
        if (!done || !answer.trim()) throw new Error('Incomplete stream');
      }
      window.clearTimeout(timeout);
      while (shown !== answer && !ctl.signal.aborted) await new Promise(resolve => window.setTimeout(resolve, 30));
      if (ctl.signal.aborted) paint({ stopped: true });
    } catch (err) {
      if (active.current !== ctl) return;
      const expired = err instanceof ChatRequestError && err.status === 404;
      if (expired) { conversation.current = null; setContext(''); }
      if (ctl.signal.aborted && !timedOut) paint({ stopped: true });
      else {
        paint({error: expired ? 'Session expired. Send again to start fresh.' :
          timedOut ? 'The server took too long. Please try again.' : friendlyChatError(err)});
        setDraft(current => current || message);
        if (file && !(err instanceof ChatRequestError && [400,413,415,422].includes(err.status))) setFile(file);
      }
    } finally {
      window.clearTimeout(timer); window.clearTimeout(timeout);
      void checkQuota();
      if (active.current === ctl) { active.current = null; setBusy(false); }
    }
  }

  return <>
    <button ref={trigger} className="ask-cat" aria-haspopup="dialog" aria-expanded={open} aria-label="Ask about Nishant"
      onClick={() => { dialog.current?.showModal(); setOpen(true); }}>
      <CatMark /><span aria-hidden="true">Ask about Nishant</span>
    </button>
    <dialog className="n-chat" ref={dialog} aria-labelledby="assistant-title" onClose={() => { setOpen(false); trigger.current?.focus({preventScroll:true}); }}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="n-shell">
        <button type="button" className="n-grip" aria-label="Resize chat"
          title="Drag to resize, or click to switch sizes"
          onPointerDown={e => {
            if (e.button !== 0 || !dialog.current) return;
            delete e.currentTarget.dataset.moved;
            const box = dialog.current.getBoundingClientRect();
            drag.current = { right: box.width + e.clientX, bottom: box.height + e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e => {
            const start = drag.current;
            if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const width = start.right - e.clientX, height = start.bottom - e.clientY;
            const box = dialog.current?.getBoundingClientRect();
            if (box && Math.abs(width - box.width) + Math.abs(height - box.height) < 3) return;
            e.currentTarget.dataset.moved = 'yes';
            resize(width, height);
          }}
          onLostPointerCapture={() => { drag.current = null; }}
          onClick={e => {
            const moved = e.currentTarget.dataset.moved;
            delete e.currentTarget.dataset.moved;
            if (moved && e.detail) return;
            if (dialog.current?.style.getPropertyValue('--chat-width')) resize();
            else resize(600, 760);
          }}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 9 9 2M6 12l6-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>
        <header className="n-head">
          <CatMark />
          <h2 id="assistant-title">Nishant AI</h2>
          {!!turns.length && <>
            <button aria-label="Smaller replies" title="Smaller replies" disabled={replySize <= 14}
              onClick={() => setReplySize(size => size - 2)}>A−</button>
            <button aria-label="Larger replies" title="Larger replies" disabled={replySize >= 24}
              onClick={() => setReplySize(size => size + 2)}>A+</button>
            <span className="sr-only" role="status">Reply size {replySize} pixels</span>
            <button aria-label="New chat" title="New chat" onClick={reset}><Icon name="reset" /></button>
          </>}
          <button aria-label="Close chat" title="Close chat" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </header>
        <div className="n-thread" ref={list} tabIndex={0} aria-label="Conversation" role="region"
          onScroll={e=>{ const el=e.currentTarget; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 55; }}>
          {!turns.length ? <div className="n-intro">
            <p>Hey there!</p>
            <p>I’m Nishant’s AI assistant. What would you like to know about him?</p>
            <div className="n-prompts">{suggestions.map(s=>
              <button key={s} disabled={blocked || !!file || removing} onClick={()=>void send(s)}>{s}<Icon name="ask" /></button>)}</div>
          </div> : turns.map((t,i) => {
            const writing = busy && i === turns.length-1;
            return <div key={i} className="n-turn">
              <div className="n-question">
                <p><span className="sr-only">You: </span>{t.question}</p><Icon name="visitor" />
              </div>
              <div className="n-answer"><CatMark /><div style={{ fontSize: replySize }}>
                {t.answer && <p><Answer text={t.answer} writing={writing} />{writing && <i className="n-caret" />}</p>}
                {writing && !t.answer && <span className="n-dots" aria-label="Waiting for a reply"><i/><i/><i/></span>}
                {t.stopped && <small>Response stopped</small>}
                {t.error && <small role="alert">{t.error}</small>}
              </div></div>
            </div>;
          })}
        </div>
        <div className="sr-only" role="status">{busy ? 'Replying' : turns[turns.length-1]?.answer}</div>
        <footer className="n-footer">
          {(file || context) && <div className="n-file">
            <span>{file ? 'Job description · ' + file.name : 'Discussing · ' + context}</span>
            <button type="button" disabled={busy || removing} aria-label="Remove job description" onClick={async()=>{
              if (file) { setFile(undefined); setNotice(''); return; }
              setRemoving(true);
              try {
                if (conversation.current) await clearRecruiterContext(conversation.current);
                setContext(''); setNotice('Document cleared. Follow-ups will start fresh.');
              } catch { setNotice('Could not clear the PDF. Start a new chat.'); }
              finally { setRemoving(false); }
            }}><Icon name="close" /></button>
          </div>}
          {notice && <p role="alert">{notice}</p>}
          <form onSubmit={e=>{e.preventDefault();void send(draft);}}>
            <input hidden ref={upload} type="file" accept=".pdf,application/pdf" onChange={e=>{
              const pdf = e.target.files?.[0]; e.target.value='';
              if (!pdf) return;
              if (!pdf.size || !/\.pdf$/i.test(pdf.name) || pdf.size > 10*1024*1024) { setNotice('Choose a PDF up to 10 MB.'); return; }
              setFile(pdf); setNotice('');
            }} />
            <button type="button" disabled={busy || blocked || removing} aria-label="Attach a job description PDF" title="Compare a job description (PDF)" onClick={()=>upload.current?.click()}><Icon name="clip" /></button>
            <textarea ref={input} disabled={blocked} rows={1} maxLength={4000} value={draft} aria-label="Message Nishant AI"
              placeholder={file ? 'Compare this role…' : 'Ask about Nishant…'} onChange={e=>setDraft(e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(draft);}}}/>
            {busy ? <button key="stop" type="button" className="n-send" aria-label="Stop reply" onClick={()=>active.current?.abort()}><Icon name="stop"/></button>
              : <button key="send" type="submit" className="n-send" aria-label="Send message" disabled={blocked || removing || (!draft.trim() && !file)}><Icon name="send"/></button>}
          </form>
          {file && <p>Public job PDFs only. Extracted requirements go to Groq.</p>}
          {quota && <p>{blocked
            ? '4 of 4 used · Try again in ' + Math.floor(seconds/3600) + 'h ' + Math.floor(seconds/60)%60 + 'm ' + seconds%60 + 's'
            : (quota.remaining || 4) + ' of 4 questions left · 12h cooldown after the fourth'}</p>}
        </footer>
      </div>
    </dialog>
  </>;
}
