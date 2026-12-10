import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TechnicalBaseline from './components/TechnicalBaseline';
import Configurator from './components/Configurator';
import Workflow from './components/Workflow';
import Architecture from './components/Architecture';
import Hardware from './components/Hardware';
import LightboxModal from './components/LightboxModal';

export default function App() {
  const [lightboxAsset, setLightboxAsset] = useState(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = document.querySelectorAll('.reveal-item');
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    items.forEach((el) => io.observe(el));

    const timer = setTimeout(() => {
      items.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 120) el.classList.add('is-visible');
      });
    }, 1200);

    const heroParallax = document.getElementById('hero-parallax');
    const baselinePanel = document.getElementById('baseline-panel');
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        if (heroParallax && y < 700) {
          heroParallax.style.transform = `translate3d(0, ${(y * 0.08).toFixed(1)}px, 0)`;
        }
        if (baselinePanel && baselinePanel.classList.contains('is-visible')) {
          const r = baselinePanel.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          const prog = Math.min(1, Math.max(0, 1 - Math.abs(r.top + r.height * 0.5 - vh * 0.5) / vh));
          const s = 0.97 + prog * 0.03;
          baselinePanel.style.transform = `scale(${s.toFixed(4)})`;
        }
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const openLightbox = (src, caption) => setLightboxAsset({ src, caption });
  const closeLightbox = () => setLightboxAsset(null);

  return (
    <>
      <Navbar />
      <Hero onOpenLightbox={openLightbox} />
      <TechnicalBaseline onOpenLightbox={openLightbox} />
      <Configurator onOpenLightbox={openLightbox} />
      <Workflow />
      <Architecture onOpenLightbox={openLightbox} />
      <Hardware onOpenLightbox={openLightbox} />
      <LightboxModal asset={lightboxAsset} onClose={closeLightbox} />
    </>
  );
}
