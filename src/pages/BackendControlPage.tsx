import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PendulumWipeHero } from '@/components/ui/pendulum-wipe-hero';
import CrdCategoryWorkspace from '@/components/gateway/CrdCategoryWorkspace';
import {
  useGatewayCategoryEvent,
  type CrdGatewayCategory,
} from '@/lib/workspace-ui-store';
import { useBackendGatewayState } from '@/lib/user-backend-service';

function resolveInitialBackendCategory(params: URLSearchParams): CrdGatewayCategory {
  const cat = params.get('category');
  if (cat === 'frontend' || cat === 'backend' || cat === 'security') return cat;
  const view = params.get('view');
  if (view === 'stop-gates' || view === '3d-view') return 'security';
  return 'backend';
}

export default function BackendControlPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { manifestState, config } = useBackendGatewayState();
  const [activeCategory, setActiveCategory] = useState<CrdGatewayCategory>(() =>
    resolveInitialBackendCategory(searchParams)
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleCategoryChange = useCallback(
    (nextCat: CrdGatewayCategory, options: { scrollToWorkspace?: boolean } = {}) => {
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
        }, 120);
      }
    },
    [setSearchParams]
  );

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

  const gatewayStatusLabel =
    config?.baseUrl || config?.webhookUrl
      ? 'CONFIGURED · CORS JSON ACK'
      : 'LOCAL / STANDBY · FAIL-CLOSED';

  return (
    <div className="crd-canvas-frost min-h-[100dvh] min-w-0">
      <PendulumWipeHero
        activeCategory={activeCategory}
        onSelectCategory={handleCategoryChange}
        gatewayStatusLabel={gatewayStatusLabel}
        manifestUpdatedAt={manifestState?.lastSyncedAt || null}
        onJumpToSection={() => {
          const el = document.getElementById('crd-category-workspace');
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />
      <CrdCategoryWorkspace
        activeCategory={activeCategory}
        onSelectCategory={(nextCat) => handleCategoryChange(nextCat)}
      />
    </div>
  );
}
