import { WORK_CONFIGS } from '@/lib/crd-work-store';
import HeroCarousel from '@/components/home/HeroCarousel';
import WorkProcessSection from '@/components/crd/WorkProcessSection';
import { BackOfficeAdminHub } from '@/components/BackOfficeAdminHub';

export default function Home() {
  return (
    <div className="bg-background min-h-screen">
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
