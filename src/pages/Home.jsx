import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { WORK_CONFIGS, setActiveWorkId } from '@/lib/crd-work-store';
import HeroCarousel from '@/components/home/HeroCarousel';
import WorkProcessSection from '@/components/crd/WorkProcessSection';

export default function Home() {
  const location = useLocation();

  useEffect(() => {
    const navState = location.state;
    if (!navState) return;

    if (typeof navState.workId === 'number') {
      setActiveWorkId(navState.workId);
    }

    if (navState.scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (navState.scrollTo) {
      const targetId = navState.scrollTo;
      const timer = setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          const headerOffset = window.innerWidth >= 768 ? 92 : 68;
          const top = Math.max(
            0,
            el.getBoundingClientRect().top + window.scrollY - headerOffset
          );
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  return (
    <div className="crd-canvas-frost min-h-[100dvh]">
      {/* Top Visual Hero Banner (WORK 1-9 Cartoon Artwork & Quick Stage Controls) */}
      <HeroCarousel workSlides={WORK_CONFIGS} />

      {/* Operational Workspace: Cooperative Overview Dashboard, WORK 1-9 Grid, Workspace & Gemini AI */}
      <WorkProcessSection />
    </div>
  );
}
