import { type FormEvent, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, LoaderCircle, Send } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { contactInfo } from '@/data/content';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Reveal } from '@/components/common/Reveal';
export const Contact = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' });
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formRef.current || isLoading) return;
    const service = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const template = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    if (!service || !template || !publicKey) {
      setStatus({ type: 'error', message: 'The message couldn’t be sent. Please email me directly using the link beside this form.' });
      return;
    }
    setIsLoading(true); setStatus({ type: null, message: '' });
    try {
      await emailjs.sendForm(service, template, formRef.current, publicKey);
      setStatus({ type: 'success', message: 'Message sent. Thanks for reaching out — I’ll get back to you soon.' });
      formRef.current.reset();
    } catch {
      setStatus({ type: 'error', message: 'The message couldn’t be sent. Your draft is still here. Try again, or email me directly.' });
    } finally { setIsLoading(false); }
  };
  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(contactInfo.email); setCopied(true); setCopyError(false); }
    catch { setCopyError(true); }
  };
  return (
    <section id="contact" className="contact dark-section section">
      <div className="shell">
        <SectionHeading title="Let’s make something work" number="06" />
        <div className="contact-grid">
          <Reveal className="contact-copy">
            <div className="contact-signal" aria-hidden="true"><ArrowUpRight strokeWidth={1} /></div>
            <h3>Good things start<br />with a conversation<span>.</span></h3>
            <p>Have an opportunity, an interesting problem, or a half-formed idea? I’d love to hear about it.</p>
            <div className="contact-email"><a href={`mailto:${contactInfo.email}`}>{contactInfo.email}<ArrowUpRight size={20} /></a>
              <button onClick={copyEmail} aria-label={copied ? 'Email copied' : 'Copy email address'}>{copied ? <Check size={18} /> : <Copy size={18} />}</button></div>
            <span className="copy-status" role="status">{copied ? 'Email address copied.' : copyError ? 'Please select the email address to copy it.' : ''}</span>
            <div className="contact-details mono"><span>NEW DELHI, INDIA</span><a href={`tel:+91${contactInfo.phone}`}>+91 {contactInfo.phone} <ArrowUpRight size={14} /></a></div>
            <span className="availability mono"><i /> OPEN TO INTERNSHIPS & FREELANCE</span>
          </Reveal>
          <Reveal className="contact-form-wrap" delay={0.08}>
            <form ref={formRef} onSubmit={handleSubmit} className="contact-form" aria-label="Send Nishant a message" aria-busy={isLoading}>
              <div className="form-heading mono"><span>START A CONVERSATION</span><span>↗</span></div>
              <div className="form-field"><label htmlFor="name">Your name</label><input id="name" name="name" autoComplete="name" placeholder="What should I call you?" required maxLength={120} disabled={isLoading} /></div>
              <div className="form-field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} disabled={isLoading} /></div>
              <div className="form-field"><label htmlFor="message">What’s on your mind?</label><textarea id="message" name="message" rows={4} placeholder="Tell me a little about your idea or opportunity…" required maxLength={5000} disabled={isLoading} /></div>
              {status.type && <p className={`form-status ${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>{status.message}</p>}
              <button type="submit" className="button contact-submit" disabled={isLoading}>{isLoading ? <>Sending <LoaderCircle className="spinner" size={18} /></> : <>Send message <Send size={17} /></>}</button>
              <p className="form-note">Straight to my inbox. I’ll reply by email.</p>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
