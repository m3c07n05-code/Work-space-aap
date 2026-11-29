import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { WORK_CONFIGS } from '@/lib/crd-work-store';
import { dispatchCrdJob, CRD_JOB_ACTIONS } from '@/lib/crd-job-dispatcher';
import HeroCarousel from '@/components/home/HeroCarousel';
import WorkProcessSection from '@/components/crd/WorkProcessSection';
import { BackOfficeAdminHub } from '@/components/BackOfficeAdminHub';

export default function Home() {
  const location = useLocation();
  const navigate = useNavigate();
  const scrollTo = location.state?.scrollTo;
  const selectWorkId = location.state?.selectWorkId;
  const openWorkWindowId = location.state?.openWorkWindowId;

  // Consume route state (`{ scrollTo, selectWorkId, openWorkWindowId }`) set by Navbar / Search / child pages
  // after Home has mounted, then clear it so a later refresh does not re-trigger unexpectedly.
  useEffect(() => {
    if (!scrollTo && typeof selectWorkId !== 'number' && typeof openWorkWindowId !== 'number') {
      return undefined;
    }
    const frameId = requestAnimationFrame(() => {
      if (typeof selectWorkId === 'number') {
        dispatchCrdJob(CRD_JOB_ACTIONS.SELECT_WORK_STAGE, {
          workId: selectWorkId,
          source: 'home-route-state',
          scrollTarget: 'active-work-control-panel',
        });
      }
      if (typeof openWorkWindowId === 'number') {
        dispatchCrdJob(CRD_JOB_ACTIONS.OPEN_WORK_WINDOW, {
          workId: openWorkWindowId,
          source: 'home-route-state',
        });
      }
      if (scrollTo) {
        dispatchCrdJob(CRD_JOB_ACTIONS.SCROLL_SECTION, {
          targetId: scrollTo,
          source: 'home-route-state',
        });
      }
      navigate(`${location.pathname}${location.search}${location.hash}`, {
        replace: true,
        state: null,
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [
    scrollTo,
    selectWorkId,
    openWorkWindowId,
    location.pathname,
    location.search,
    location.hash,
    navigate,
  ]);

  return (
    <div className="crd-canvas-frost min-h-[100dvh]">
      {/* Top Visual Hero Banner (WORK 1-9 Cartoon Artwork & Quick Stage Controls) */}
      <HeroCarousel workSlides={WORK_CONFIGS} />

      {/* Operational Workspace: Cooperative Overview Dashboard, WORK 1-9 Grid, Workspace & Gemini AI */}
      <WorkProcessSection />

      {/* Unified Back Office Hub (4 Explicit Categories — Continuous Design Language) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20">
        <BackOfficeAdminHub defaultActiveView="ai-studio" />
      </div>
    </div>
  );
}
