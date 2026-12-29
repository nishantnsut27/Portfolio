import { useRef, useState, type FormEvent, type CSSProperties } from 'react';
import emailjs from '@emailjs/browser';
import { person } from '@/data/content';
import { WIRES } from '@/lib/wires';
import { Dawn } from '@/components/Dawn';

type Status = 'idle' | 'sending' | 'sent' | 'failed';

export const Contact = () => {
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [copied, setCopied] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.current || status === 'sending') return;
    setStatus('sending');
    try {
      await emailjs.sendForm(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        form.current,
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
      );
      form.current.reset();
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${person.email}`;
    }
  };

  return (
    <section id="contact" className="contact" tabIndex={-1}>
      <div className="sockets" aria-hidden="true">
        {WIRES.map((colour, k) => (
          <i key={colour} style={{ '--cable': colour, '--order': WIRES.length - k - 1 } as CSSProperties} />
        ))}
      </div>
      <div className="contact-in">
        <div>
          <h2>All seven wires end with me</h2>
          <p className="contact-mail">
            <a href={`mailto:${person.email}`}>{person.email}</a>
            <button type="button" className="btn btn-light" onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </p>
          <p className="contact-links">
            {person.resume && (
              <a className="link" href={person.resume}>
                Résumé
              </a>
            )}
            {person.links.map((l) => (
              <a key={l.label} className="link" href={l.href} target="_blank" rel="noreferrer">
                {l.label}
              </a>
            ))}
          </p>
        </div>
        <form ref={form} onSubmit={submit}>
          <label>
            Your name
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
          <label>
            Your email
            <input name="email" type="email" autoComplete="email" required maxLength={200} />
          </label>
          <label>
            Message
            <textarea name="message" rows={5} required maxLength={5000} />
          </label>
          <button type="submit" className="btn btn-light" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending' : 'Send message'}
          </button>
          <p role="status" className="form-status">
            {status === 'sent' && 'Sent. I’ll reply by email.'}
            {status === 'failed' && (
              <>
                That didn’t send, and your message is still here. Try again, or write to <a href={`mailto:${person.email}`}>{person.email}</a>.
              </>
            )}
          </p>
        </form>
      </div>
      <Dawn />
    </section>
  );
};
