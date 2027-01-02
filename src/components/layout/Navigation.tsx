import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
const links = [
  { href: '#projects', label: 'Work' }, { href: '#about', label: 'About' },
  { href: '#skills', label: 'Toolkit' }, { href: '#analytics', label: 'Practice' },
];
export const Navigation = () => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) setActive(`#${entry.target.id}`); });
    }, { rootMargin: '-15% 0px -60% 0px' });
    ['home', 'projects', 'about', 'skills', 'analytics', 'education', 'contact'].forEach(id => {
      const node = document.getElementById(id); if (node) observer.observe(node);
    });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); menuButton.current?.focus(); }
    };
    const onResize = () => { if (window.innerWidth > 760) setOpen(false); };
    window.addEventListener('keydown', onEscape);
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('keydown', onEscape); window.removeEventListener('resize', onResize); };
  }, [open]);
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <a className="brand" href="#home" aria-label="Nishant Raj, home" onClick={() => setOpen(false)}>
          <span className="brand-mark" aria-hidden="true">n<span>/</span>r<span>.</span></span>
          <span className="brand-caption mono">ENGINEERING<br />& EXPLORATION</span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(link => <a key={link.href} href={link.href} aria-current={active === link.href ? 'location' : undefined}>
            {link.label}<span className="nav-dot" /></a>)}
        </nav>
        <a href="#contact" className="header-contact">Let’s talk <ArrowUpRight size={16} /></a>
        <button ref={menuButton} className="menu-button" aria-expanded={open} aria-controls="mobile-navigation"
          aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen(!open)}>
          {open ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>
      <AnimatePresence>
        {open && <motion.nav id="mobile-navigation" aria-label="Mobile navigation" className="mobile-nav"
          initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
          {[...links, { href: '#education', label: 'Education' }, { href: '#contact', label: 'Contact' }].map((link, i) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              <span className="mono">0{i + 1}</span>{link.label}<ArrowUpRight size={20} />
            </a>
          ))}
        </motion.nav>}
      </AnimatePresence>
    </header>
  );
};
