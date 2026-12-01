> **[PARKED / HISTORICAL CYCLE]**  
> แผนงาน `CRD-SYNC-20261019` ด้านล่างเป็นบันทึกประวัติยุคเริ่มต้น (ยังอ้างถึง `src/lib/store.js` และ events เดิม)  
> สถานะจริงและข้อกำหนดปัจจุบันทั้งหมดให้ยึด **`m3c07n05-code/Work-space-aap` (`main`)** และ [STATUS.md](./STATUS.md) เป็นหลัก (ยังคงกฎ Phase 3 Guardrail & Zero-PII/No-Push ตาม `AGENTS.md`)

# PLAN.md — CRD CENTER V2 Synchronization & Audit Architecture

**Current Cycle**: CRD-SYNC-20261019  
**Timezone**: Asia/Bangkok (GMT+7)  
**Status**: Phase 2 In Progress (SYNC-06 Executed; Phase 3 Blocked by Policy)

---

## 1. Phase Breakdown

### Phase 1: Baseline Architecture & Visual Integration [COMPLETED]
- **SYNC-01**: Baseline verification and environment readiness check.
- **SYNC-02**: WORK 1 to WORK 9 prominent task integration into Hero Carousel.
- **SYNC-03**: Four-pillar event categorization (`Workshops`, `Art Exhibitions`, `Music Festivals`, `Community Gatherings`).
- **SYNC-04**: React runtime stability and UI component error remediation.
- **SYNC-05**: Number-correlated 3D isometric operational asset generation (WORK 1–9).

### Phase 2: Metadata Registry & Readiness Audit (Current)
- **SYNC-06**: Metadata schema audit (Source, Mapping, Column, Refresh Status) without reading PII.
  - Audit source registry in `src/lib/store.js`.
  - Validate column integrity across all WORK items.
  - Evaluate readiness breakdown: `CONFIRMED` / `UNCONFIRMED` / `BLOCKED`.
  - Update `TASK_STATUS_NUMBERED.md` with verifiable evidence.

### Phase 3: Live Integration & Synchronization [BLOCKED]
- **SYNC-07**: Production sync engine.
  - **Status**: **BLOCKED** per directive (`ห้ามเริ่ม Phase 3`, `ห้าม Sync ข้อมูลจริง`, `ห้าม Git add/commit/push/deploy`).
