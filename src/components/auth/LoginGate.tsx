import React from 'react';
import NateeLogo from '@/components/common/NateeLogo';
import { AuthComponent } from '@/components/ui/sign-up';
import type { VerifiedCorsAck } from '@/lib/backend-gateway';

interface LoginGateProps {
  onAuthenticated: (ack: VerifiedCorsAck) => void;
  onClose?: () => void;
}

export default function LoginGate({ onAuthenticated, onClose }: LoginGateProps) {
  return (
    <div className="relative">
      {onClose && (
        <div className="fixed top-4 right-4 z-[80]">
          <button
            type="button"
            onClick={onClose}
            className="crd-btn-secondary shadow-md"
          >
            ข้าม / ปิดหน้าต่าง (เข้าใช้งานหน้าเว็บต่อ)
          </button>
        </div>
      )}
      <AuthComponent
        logo={
          <NateeLogo
            to=""
            size="md"
            showSubtitle={false}
            interactive={false}
          />
        }
        brandName=""
        onAuthenticated={onAuthenticated}
      />
    </div>
  );
}
