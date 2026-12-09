import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import CorbelDashboard from '@/components/ui/corbel-sales-dashboard';

export default function CorbelPreviewPage(): React.ReactElement {
  return (
    <div className="relative min-h-screen w-full">
      <CorbelDashboard
        storeName="CRD Executive"
        ownerName="Natee"
        palette="ocean"
        theme="light"
      />

      {/* Compact floating return pill: top-right beside avatar on mobile (<lg), bottom-left below vertical dock on desktop (lg+) */}
      <Link
        to="/"
        aria-label="กลับหน้าหลัก CRD WEB"
        className="fixed top-[19px] right-[66px] lg:top-auto lg:right-auto lg:bottom-4 lg:left-4 z-[60] inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold bg-white/85 hover:bg-white text-slate-900 border border-slate-900/12 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.28)] backdrop-blur-md transition-all"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        <span>หน้าหลัก</span>
      </Link>
    </div>
  );
}
