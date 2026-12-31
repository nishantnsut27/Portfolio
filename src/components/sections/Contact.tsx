import { useEffect, useRef, useState, type FormEvent } from 'react';
import emailjs from '@emailjs/browser';
import { person } from '@/data/content';
import { Dawn } from '@/components/Dawn';
import './contact.css';

type Status = 'idle' | 'sending' | 'sent' | 'failed';
const LIMIT = 5000;

const Letter = () => (
  <svg className="contact-letter" viewBox="0 0 132 80" fill="none" aria-hidden="true">
    <path d="M2 62C35 71 63 38 42 35C21 32 32 79 85 46" stroke="#f5ac80" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
    <path fill="#ffd18a" d="M64 6h3v5h5v3h-5v5h-3v-5h-5v-3h5zm52 47h3v4h4v3h-4v4h-3v-4h-4v-3h4zM20 29h4v4h-4z"/>
    <g transform="translate(76 24) rotate(-16) scale(2.65)">
      <path fill="#bd4754" d="M0 1h16v11H0z"/>
      <path fill="#ffb37b" d="M0 0h16v10H0z"/>
      <path fill="#fff2cf" d="M0 0h16v2h-2v2h-2v2h-2v2H6V6H4V4H2V2H0z"/>
      <path stroke="#a33745" d="M0 1.5h2v2h2v2h2v2h4v-2h2v-2h2v-2h2"/>
    </g>
  </svg>
);

export const Contact = () => {
  const [status, setStatus] = useState<Status>('idle');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [length, setLength] = useState(0);
  const timer = useRef<number>();
  const sending = status === 'sending';
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    setStatus('sending');
    try {
      await emailjs.sendForm(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        form,
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
      );
      form.reset();
      setLength(0);
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopyState('idle'), 1800);
  };

  return (
    <section id="contact" className="contact" tabIndex={-1} aria-labelledby="contact-title">
      <div className="contact-in">
        <div className="contact-info">
          <h2 id="contact-title">Get in touch <Letter /></h2>
          <p className="contact-note">I’m looking for an internship in full-stack development or applied AI. I’m also open to freelance work.</p>
          <div className="contact-mail">
            <a href={`mailto:${person.email}`}>{person.email}</a>
            <div className="copy-wrap">
              <button type="button" title="Copy email address" className="copy-email" onClick={copy} aria-label="Copy email address">
                <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  {copyState === 'copied' ? <path d="m3 10 5 5L17 5"/> : <>
                    <rect x="7" y="7" width="11" height="11" rx="2"/><path d="M4 13a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2"/>
                  </>}
                </svg>
              </button>
              <span className="copy-popup" role="status">{copyState === 'copied' && 'Copied!'}</span>
            </div>
          </div>
          {copyState === 'failed' && <p role="status">Select the email address to copy it manually.</p>}
          <nav className="contact-links" aria-label="Social profiles">
            {person.resume && <a href={person.resume}>Résumé</a>}
            {person.links.map(l => (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
            ))}
          </nav>
        </div>
        <form className="contact-form" onSubmit={submit} aria-label="Send a message"
          onInput={() => { if (!sending) setStatus('idle'); }}>
          <label>
            Your name
            <input name="name" autoComplete="name" placeholder="Full name" required readOnly={sending} maxLength={100}
              pattern=".*\S.*" title="Enter your name" />
          </label>
          <label>
            Your email
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required readOnly={sending} maxLength={200} />
          </label>
          <label className="contact-message">
            Message
            <textarea name="message" rows={4} required readOnly={sending} maxLength={LIMIT} placeholder="What would you like to work on?"
              onChange={({ currentTarget: field }) => {
                field.setCustomValidity(field.value && !field.value.trim() ? 'Please enter a message.' : '');
                setLength(field.value.length);
              }} />
          </label>
          <div className="contact-submit">
            <button type="submit" disabled={sending}>
              {sending ? 'Sending…' : status === 'failed' ? 'Try again' : 'Send message'}
            </button>
            <span className="message-count" aria-label="Message length">{length} / {LIMIT}</span>
          </div>
          <p role="status" className="form-status" data-state={status}>
            {status === 'sent' && 'Message sent. I’ll reply by email.'}
            {status === 'failed' && <>Your message couldn’t be sent. Try again or <a href={`mailto:${person.email}`}>email me directly</a>.</>}
          </p>
        </form>
      </div>
      <Dawn />
    </section>
  );
};
