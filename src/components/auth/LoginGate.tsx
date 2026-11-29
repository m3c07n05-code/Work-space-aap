import React from 'react';
import NateeLogo from '@/components/common/NateeLogo';
import { AuthComponent } from '@/components/ui/sign-up';
import type { VerifiedCorsAck } from '@/lib/backend-gateway';

interface LoginGateProps {
  onAuthenticated: (ack: VerifiedCorsAck) => void;
}

export default function LoginGate({ onAuthenticated }: LoginGateProps) {
  return (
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
  );
}
