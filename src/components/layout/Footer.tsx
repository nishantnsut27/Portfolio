import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { socialLinks } from '@/data/content';
export const Footer = () => (
  <footer className="site-footer dark-section">
    <div className="shell footer-inner">
      <a href="#home" className="brand-mark" aria-label="Nishant Raj, back to top">n<span>/</span>r<span>.</span></a>
      <span className="mono footer-credit">© {new Date().getFullYear()} NISHANT RAJ<br />BUILT WITH CURIOSITY, IN NEW DELHI.</span>
      <nav aria-label="Social profiles" className="footer-socials">
        {socialLinks.map(link => <a className="text-link" key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}<ArrowUpRight size={14} /></a>)}
      </nav>
      <a className="back-to-top" href="#home" aria-label="Back to top"><ArrowUp size={20} /></a>
    </div>
  </footer>
);
