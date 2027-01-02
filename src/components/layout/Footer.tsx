import { socialLinks } from '@/data/content';
export const Footer = () => (
  <footer className="site-footer dark-section">
    <div className="shell footer-inner">
      <a href="#home" className="brand-mark" aria-label="Nishant Raj, back to top">nr<span>.</span></a>
      <span className="mono footer-credit">© {new Date().getFullYear()} NISHANT RAJ<br />MADE WITH CARE IN NEW DELHI.</span>
      <nav aria-label="Social profiles" className="footer-socials">
        {socialLinks.map(link => <a className="text-link" key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>)}
      </nav>
      <a className="back-to-top" href="#home" aria-label="Back to top">Back to top</a>
    </div>
  </footer>
);
