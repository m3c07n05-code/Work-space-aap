import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Eye, EyeOff, KeyRound, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { toast } from '@/components/ui/toaster';
import {
  callCrdGateway,
  clearSessionGatewayToken,
  GatewayFailClosedError,
  getOwnerGateStatus,
  getSessionGatewayToken,
  setOwnerGateStatusLocal,
  setSessionGatewayToken,
  subscribeOwnerGateStatus,
} from '@/guards/crd-guards';
import type { OwnerGateStatus } from '@/types/crd-core';

export default function OwnerGateBanner() {
  const [gateStatus, setGateStatus] = useState<OwnerGateStatus>(() => getOwnerGateStatus());
  const [tokenInput, setTokenInput] = useState<string>(() => getSessionGatewayToken());
  const [showToken, setShowToken] = useState(false);
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getSessionGatewayToken()));

  const [isPinging, setIsPinging] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [lastAckId, setLastAckId] = useState<string | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setGateStatus(getOwnerGateStatus());
      setHasToken(Boolean(getSessionGatewayToken()));
    };
    sync();
    return subscribeOwnerGateStatus(sync);
  }, []);

  const handleSaveSessionToken = () => {
    const clean = tokenInput.trim();
    if (clean.length < 4) {
      toast.error('กรุณาระบุ CRD_GATEWAY_TOKEN อย่างน้อย 4 ตัวอักษร');
      return;
    }
    setSessionGatewayToken(clean);
    setHasToken(true);
    setErrorMessage(null);
    toast.success('บันทึก Token ลง sessionStorage (Zero localStorage) แล้ว');
  };

  const handleClearSessionToken = () => {
    clearSessionGatewayToken();
    setTokenInput('');
    setHasToken(false);
    setOwnerGateStatusLocal('WAITING_OWNER_CONFIRM');
    setLastAckId(null);
    setLastLatencyMs(null);
    toast.info('ล้าง Session Token และล็อก Gate เป็น WAITING_OWNER_CONFIRM แล้ว');
  };

  const handlePingProxy = async () => {
    setIsPinging(true);
    setErrorMessage(null);
    const started = performance.now();
    try {
      const ack = await callCrdGateway('PING', {});
      const latency = Math.max(1, Math.round(performance.now() - started));
      setLastAckId(ack.ackId);
      setLastLatencyMs(latency);
      if (ack.gateStatus === 'APPROVED' || ack.gateStatus === 'WAITING_OWNER_CONFIRM') {
        setOwnerGateStatusLocal(ack.gateStatus);
      }
      toast.success(`/api/crd-gateway ACK: ${ack.ackId} (${latency} ms)`);
    } catch (err: unknown) {
      const msg =
        err instanceof GatewayFailClosedError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Fail-Closed: Ping /api/crd-gateway ไม่สำเร็จ';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsPinging(false);
    }
  };

  const handleSyncGateStatus = async () => {
    setIsPinging(true);
    setErrorMessage(null);
    const started = performance.now();
    try {
      const ack = await callCrdGateway('GET_GATE_STATUS', {});
      const latency = Math.max(1, Math.round(performance.now() - started));
      setLastAckId(ack.ackId);
      setLastLatencyMs(latency);
      if (ack.gateStatus === 'APPROVED' || ack.gateStatus === 'WAITING_OWNER_CONFIRM') {
        setOwnerGateStatusLocal(ack.gateStatus);
      }
      toast.success(`ซิงก์ Gate: ${ack.gateStatus || gateStatus}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Fail-Closed: GET_GATE_STATUS ล้มเหลว';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsPinging(false);
    }
  };

  const handleToggleOwnerGate = async (target: OwnerGateStatus) => {
    setIsToggling(true);
    setErrorMessage(null);
    const started = performance.now();
    try {
      const ack = await callCrdGateway('SET_CONFIRM_GATE', { gateStatus: target });
      const latency = Math.max(1, Math.round(performance.now() - started));
      setLastAckId(ack.ackId);
      setLastLatencyMs(latency);
      const nextGate = ack.gateStatus === 'APPROVED' ? 'APPROVED' : 'WAITING_OWNER_CONFIRM';
      setOwnerGateStatusLocal(nextGate);
      toast.success(`SET_CONFIRM_GATE -> ${nextGate} (${ack.ackId})`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Fail-Closed: สลับ Gate ไม่สำเร็จ';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsToggling(false);
    }
  };

  const isApproved = gateStatus === 'APPROVED';

  return (
    <section
      id="module-e-owner-gate-banner"
      data-module-e-owner-gate
      className="bento-card rounded-2xl p-4 sm:p-6 space-y-4 min-w-0"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border/60 pb-3.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
              isApproved
                ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/12 border-amber-500/35 text-amber-600 dark:text-amber-400'
            }`}
          >
            {isApproved ? <CheckCircle2 className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </div>
          <h3 className="font-display text-base sm:text-lg font-bold text-foreground truncate">
            Owner Gate Control (/api/crd-gateway)
          </h3>
          <span
            data-module-e-gate-status
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
              isApproved
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35'
            }`}
          >
            {gateStatus}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {lastLatencyMs !== null && (
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 text-[11px] font-mono font-bold tabular-nums">
              {lastLatencyMs} ms
            </span>
          )}
          {lastAckId && (
            <span className="px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground border border-border text-[11px] font-mono">
              {lastAckId}
            </span>
          )}
          <button
            type="button"
            data-module-e-ping-btn
            disabled={isPinging}
            onClick={() => void handlePingProxy()}
            className="bento-pill-btn h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Activity className={`h-3.5 w-3.5 text-emerald-600 ${isPinging ? 'animate-pulse' : ''}`} />
            <span>Ping Proxy</span>
          </button>
          <button
            type="button"
            disabled={isPinging}
            onClick={() => void handleSyncGateStatus()}
            className="bento-pill-btn h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isPinging ? 'animate-spin' : ''}`} />
            <span>ซิงก์ Gate</span>
          </button>
        </div>
      </div>

      {/* Session-Only Token Bar (Never localStorage) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground shrink-0">
          <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
          <span>Session Token</span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-border text-[10px] font-mono text-muted-foreground">
            sessionStorage Only
          </span>
        </div>

        <div className="relative flex-1 min-w-0">
          <input
            type={showToken ? 'text' : 'password'}
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="ระบุ CRD_GATEWAY_TOKEN (ไม่บันทึกลง localStorage)"
            className="w-full h-9 pl-3 pr-9 rounded-xl border border-border bg-white/90 dark:bg-slate-900/80 text-xs font-mono text-foreground"
          />
          <button
            type="button"
            aria-label="แสดงหรือซ่อน Token"
            onClick={() => setShowToken((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSaveSessionToken}
            className="bento-pill-primary h-9 px-3.5 text-xs font-semibold cursor-pointer"
          >
            ตั้งใน Session
          </button>
          {hasToken && (
            <button
              type="button"
              onClick={handleClearSessionToken}
              className="bento-pill-btn h-9 px-3 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
            >
              ล้าง
            </button>
          )}
        </div>
      </div>

      {/* WAITING_OWNER_CONFIRM <-> APPROVED Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-xs text-muted-foreground">
          ปุ่มเขียนข้อมูลใน Back Office (Board 2) จะเปิดเมื่อ Gateway ตอบ <code className="font-mono font-semibold text-foreground">APPROVED</code> เท่านั้น
        </span>

        <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-border/70 shrink-0">
          <button
            type="button"
            data-module-e-set-waiting
            disabled={isToggling || !hasToken}
            onClick={() => void handleToggleOwnerGate('WAITING_OWNER_CONFIRM')}
            className={`h-8 px-3 rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer disabled:opacity-45 ${
              !isApproved
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            WAITING_OWNER_CONFIRM
          </button>
          <button
            type="button"
            data-module-e-set-approved
            disabled={isToggling || !hasToken}
            onClick={() => void handleToggleOwnerGate('APPROVED')}
            className={`h-8 px-3 rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer disabled:opacity-45 ${
              isApproved
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            APPROVED
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}
    </section>
  );
}
