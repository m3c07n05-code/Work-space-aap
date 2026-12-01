import { useCallback, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { setActiveWorkId } from '@/lib/crd-work-store';
import { PendulumWipeHero } from '@/components/ui/pendulum-wipe-hero';
import CrdCategoryWorkspace from '@/components/gateway/CrdCategoryWorkspace';
import { useGatewayCategoryEvent } from '@/lib/workspace-ui-store';
import { useBackendGatewayState } from '@/lib/user-backend-service';

function parseCategory(raw) {
  if (raw === 'backend' || raw === 'security' || raw === 'frontend') {
    return raw;
  }
  return 'frontend';
}

export default function Home() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { manifestState, config } = useBackendGatewayState();

  const [activeCategory, setActiveCategory] = useState(() =>
    parseCategory(searchParams.get('category'))
  );

  // Sync URL ?category param
  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat === 'frontend' || paramCat === 'backend' || paramCat === 'security') {
      setActiveCategory(paramCat);
    }
  }, [searchParams]);

  const handleCategoryChange = useCallback(
    (nextCat, options = {}) => {
      setActiveCategory(nextCat);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('category', nextCat);
          return next;
        },
        { replace: true }
      );

      if (options.scrollToWorkspace) {
        setTimeout(() => {
          const el = document.getElementById('crd-category-workspace');
          if (el) {
            const headerOffset = window.innerWidth >= 768 ? 92 : 68;
            const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
            window.scrollTo({ top, behavior: 'smooth' });
          }
        }, 140);
      }
    },
    [setSearchParams]
  );

  // Subscribe to LiquidGlassNavbar category selection events
  useGatewayCategoryEvent(
    useCallback(
      (payload) => {
        handleCategoryChange(payload.category, {
          scrollToWorkspace: payload.scrollToWorkspace,
        });
      },
      [handleCategoryChange]
    )
  );

  // Handle route navigation state (WORK Stage selection, scroll targets, etc.)
  useEffect(() => {
    const navState = location.state;
    if (!navState) return;

    if (
      navState.category === 'frontend' ||
      navState.category === 'backend' ||
      navState.category === 'security'
    ) {
      setActiveCategory(navState.category);
    }

    if (typeof navState.workId === 'number') {
      setActiveWorkId(navState.workId);
      setActiveCategory('frontend');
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
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  const gatewayStatusLabel =
    config?.baseUrl || config?.webhookUrl
      ? 'CONFIGURED · CORS JSON ACK'
      : 'LOCAL / STANDBY · FAIL-CLOSED';

  const handleJumpToWorkspace = useCallback(() => {
    const el = document.getElementById('crd-category-workspace');
    if (!el) return;
    const headerOffset = window.innerWidth >= 768 ? 92 : 68;
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
    window.scrollTo({ top, behavior: 'smooth' });
  }, []);

  return (
    <div className="crd-canvas-frost min-h-[100dvh] min-w-0">
      {/* Entry Gateway: PendulumWipeHero (#141414 Ink & #ece7dd Bone + Category Switcher) */}
      <PendulumWipeHero
        activeCategory={activeCategory}
        onSelectCategory={handleCategoryChange}
        gatewayStatusLabel={gatewayStatusLabel}
        manifestUpdatedAt={manifestState?.lastSyncedAt || null}
        onJumpToSection={handleJumpToWorkspace}
      />

      {/* Non-Overlapping Isolated View Split (Front-End | Back-End | Security & Others) */}
      <CrdCategoryWorkspace
        activeCategory={activeCategory}
        onSelectCategory={(nextCat) => handleCategoryChange(nextCat)}
      />
    </div>
  );
}
