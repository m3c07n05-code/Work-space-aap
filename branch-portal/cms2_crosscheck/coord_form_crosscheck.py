#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
===============================================================================
CMS-2 Cross-Check Engine — coord_form_crosscheck.py
CRD Branch Reporting Portal (10 Coordination Centers of FTC)
===============================================================================
Performs 3-Way Validation across:
  1. Portal Exports (--portal-summary, --portal-details)
  2. Optional Gmail Intake Registry (--intake-registry from coord_01_gmail_intake.py)
  3. Local Master Workbook FTCPrg_TK_01*.xlsm (--master-db, STRICTLY READ-ONLY)

Non-Negotiable Invariants:
  - Mem_ID is ALWAYS preserved as a 5-character string with leading zeros ("00123").
  - Contract grain preserves NewLoanID and legacy spelling Loan_ID_Detial as strings.
  - Zero financial math: never sums balances across contracts, never calculates interest rates.
  - Business Rule: "มีมติพ้น ≠ พ้นจริง (PENDING_ACTUAL_TERMINATION_CHECK)".
  - Strictly Read-Only on FTCPrg_TK_01*.xlsm (openpyxl.load_workbook(..., read_only=True, data_only=True)).
  - Hard Write-Gate: rejects --out-dir targeting 00_MASTER_SOURCE, CRD PROJECT\\2026,
    S:\\2026, D:\\COOP\\VIEWREPORT, or any path outside STAGING_WAIT_REVIEW.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import column_index_from_string, get_column_letter

BANGKOK_TZ = timezone(timedelta(hours=7))

# Exact 10 FTC Coordination Centers (Master Registry)
FTC_10_CENTERS: List[Tuple[str, str]] = [
    ("PK", "ศูนย์ประสานงานภูเก็ต"),
    ("CB", "ศูนย์ประสานงานชลบุรี"),
    ("SK", "ศูนย์ประสานงานสงขลา"),
    ("YST", "ศูนย์ประสานงานยโสธร"),
    ("NK", "ศูนย์ประสานงานนครราชสีมา"),
    ("CM", "ศูนย์ประสานงานเชียงใหม่"),
    ("SR", "ศูนย์ประสานงานสุราษฎร์ธานี"),
    ("KK", "ศูนย์ประสานงานขอนแก่น"),
    ("KJP", "ศูนย์ประสานงานกาญจนาภิเษก"),
    ("NST", "ศูนย์ประสานงานนครศรีธรรมราช"),
]

TERMINATION_RULE_REMINDER = "มีมติพ้น ≠ พ้นจริง (PENDING_ACTUAL_TERMINATION_CHECK)"

FORBIDDEN_WRITE_MARKERS: Tuple[str, ...] = (
    "00_master_source",
    "crd project\\2026",
    "crd project/2026",
    "s:\\2026",
    "s:/2026",
    "d:\\coop\\viewreport",
    "d:/coop/viewreport",
    "#05_แม่แบบและแผนงาน_project work1-9",
)

THAI_NAME_PREFIXES: Tuple[str, ...] = (
    "นางสาว",
    "น.ส.",
    "นส.",
    "นาย",
    "นาง",
    "ด.ช.",
    "ด.ญ.",
    "คุณ",
    "ว่าที่ร.ต.",
    "ว่าที่ ร.ต.",
    "ร.ต.อ.",
    "ร.ต.ท.",
    "ร.ต.ต.",
    "จ.ส.อ.",
    "จ.ส.ท.",
    "จ.ส.ต.",
    "ส.อ.",
    "ส.ท.",
    "ส.ต.",
)


# =============================================================================
# 1. WRITE-GATE & NORMALIZATION HELPERS
# =============================================================================

def validate_write_gate(out_dir: str | Path) -> Path:
    """
    Enforces the hard Write-Gate:
      - Rejects if out_dir targets 00_MASTER_SOURCE, CRD PROJECT\\2026, S:\\2026,
        D:\\COOP\\VIEWREPORT, or #05_แม่แบบและแผนงาน_Project work1-9.
      - Requires 'STAGING_WAIT_REVIEW' in the path structure.
    """
    raw_str = str(out_dir).strip()
    if not raw_str:
        raise ValueError("Write-Gate Blocked: --out-dir must not be empty.")

    norm_lower = raw_str.lower().replace("/", "\\")
    for marker in FORBIDDEN_WRITE_MARKERS:
        marker_norm = marker.lower().replace("/", "\\")
        if marker_norm in norm_lower:
            raise PermissionError(
                f"WRITE_GATE_VIOLATION: Forbidden target directory '{raw_str}' "
                f"(matched protected source path '{marker}')."
            )

    if "staging_wait_review" not in norm_lower:
        raise PermissionError(
            f"WRITE_GATE_VIOLATION: Output path '{raw_str}' must reside inside "
            f"'STAGING_WAIT_REVIEW'."
        )

    return Path(raw_str)


def normalize_mem_id(raw_val: Any) -> str:
    """
    Normalizes any Mem_ID input to a 5-character string with leading zeros.
    Never casts to int in output structures.
    """
    if raw_val is None:
        return ""
    s = str(raw_val).strip().lstrip("'").strip('"').strip()
    if not s:
        return ""
    # Handle accidental float strings like "123.0"
    if re.match(r"^\d+\.0+$", s):
        s = s.split(".")[0]
    digits_only = re.sub(r"\D", "", s)
    if not digits_only:
        return s.zfill(5)
    return digits_only.zfill(5)


def normalize_thai_name(raw_name: Any) -> str:
    """
    Strips common Thai title prefixes (นาย/นาง/นางสาว/น.ส.) and collapses spaces
    for deterministic full-name comparison.
    """
    if raw_name is None:
        return ""
    s = str(raw_name).strip()
    s = re.sub(r"\s+", " ", s)
    for prefix in sorted(THAI_NAME_PREFIXES, key=len, reverse=True):
        if s.startswith(prefix):
            s = s[len(prefix):].strip()
            break
    return re.sub(r"\s+", " ", s).strip()


def is_termination_contract_type(contract_type: str, new_loan_id: str, loan_id_detial: str) -> bool:
    """
    Returns True if a contract is a termination-type (พม. / PM) contract rather than
    another active loan contract (สามัญ / ฉุกเฉิน / พิเศษ).
    """
    ct = str(contract_type or "").strip().upper()
    nl = str(new_loan_id or "").strip().upper()
    ld = str(loan_id_detial or "").strip().upper()
    pm_tokens = ("พม", "พม.", "PM", "TERMINATION", "พ้นสมาชิก")
    for tok in pm_tokens:
        if ct == tok or ct.startswith("พม") or ct.startswith("PM"):
            return True
    if nl.startswith("PM") or nl.startswith("พม") or ld.startswith("PM") or ld.startswith("พม"):
        return True
    return False


def is_excluded_borrower_role(role_val: Any) -> bool:
    """
    Excludes guarantors and co-borrowers so S_Data_Loan checks operate on
    primary borrower grain only.
    """
    r = str(role_val or "").strip().upper()
    if not r:
        return False
    excluded_markers = (
        "ผู้ค้ำ",
        "ค้ำประกัน",
        "ผู้กู้ร่วม",
        "กู้ร่วม",
        "GUARANTOR",
        "CO_BORROWER",
        "CO-BORROWER",
        "COBORROWER",
    )
    return any(m in r for m in excluded_markers)


def is_inactive_contract_status(status_val: Any) -> bool:
    """
    Returns True if the contract row in S_Data_Loan is already closed/cancelled.
    """
    st = str(status_val or "").strip().upper()
    if not st:
        return False
    closed_markers = ("CLOSED", "ปิดบัญชี", "ยกเลิก", "CANCELLED", "CANCELED", "INACTIVE", "0")
    return st in closed_markers or "ปิดบัญชี" in st or "ยกเลิก" in st


# =============================================================================
# 2. READERS: PORTAL CSVs, INTAKE REGISTRY, & READ-ONLY MASTER WORKBOOK
# =============================================================================

def load_portal_summary_csv(csv_path: str | Path) -> Dict[str, Dict[str, Any]]:
    """
    Reads portal_summary_YYYY-MM.csv into a dictionary keyed by branch_code.
    """
    summary_by_branch: Dict[str, Dict[str, Any]] = {}
    with open(csv_path, mode="r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            code = str(row.get("branch_code") or "").strip().upper()
            if not code:
                continue
            summary_by_branch[code] = {
                "submission_id": str(row.get("submission_id") or "").strip(),
                "report_month": str(row.get("report_month") or "").strip(),
                "branch_code": code,
                "branch_name": str(row.get("branch_name") or "").strip(),
                "status": str(row.get("status") or "NOT_SUBMITTED").strip().upper(),
                "c01_debt": int(row.get("c01_debt") or 0),
                "c02_z100": int(row.get("c02_z100") or 0),
                "c03_stop_rev": int(row.get("c03_stop_rev") or 0),
                "c04_interest_cnt": int(row.get("c04_interest_cnt") or 0),
                "c05_1_pm_cnt": int(row.get("c05_1_pm_cnt") or 0),
                "c05_2_pm_other_cnt": int(row.get("c05_2_pm_other_cnt") or 0),
                "c06_cancel_defer_cnt": int(row.get("c06_cancel_defer_cnt") or 0),
                "c07_legal_cnt": int(row.get("c07_legal_cnt") or 0),
                "revision_no": int(row.get("revision_no") or 0),
                "updated_at": str(row.get("updated_at") or "").strip(),
            }
    return summary_by_branch


def load_portal_details_csv(csv_path: str | Path) -> List[Dict[str, Any]]:
    """
    Reads portal_details_YYYY-MM.csv while strictly normalizing Mem_ID to 5-digit text.
    Filters to active detail rows (is_active == TRUE).
    """
    details: List[Dict[str, Any]] = []
    with open(csv_path, mode="r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            is_active_raw = str(row.get("is_active", "TRUE")).strip().upper()
            if is_active_raw in ("FALSE", "0", "NO"):
                continue
            mem_id = normalize_mem_id(row.get("mem_id"))
            details.append({
                "detail_id": str(row.get("detail_id") or "").strip(),
                "submission_id": str(row.get("submission_id") or "").strip(),
                "report_month": str(row.get("report_month") or "").strip(),
                "branch_code": str(row.get("branch_code") or "").strip().upper(),
                "category_code": str(row.get("category_code") or "").strip().upper(),
                "mem_id": mem_id,
                "member_name": str(row.get("member_name") or "").strip(),
                "contract_ref": str(row.get("contract_ref") or "").strip().lstrip("'"),
                "note": str(row.get("note") or "").strip(),
                "revision_no": int(row.get("revision_no") or 1),
            })
    return details


def load_intake_registry(intake_path: Optional[str | Path]) -> Optional[Dict[str, Dict[str, Any]]]:
    """
    Loads optional Gmail attachment intake registry (.json or .csv) from coord_01_gmail_intake.py.
    Returns dict keyed by branch_code.
    """
    if not intake_path:
        return None
    p = Path(intake_path)
    if not p.exists():
        raise FileNotFoundError(f"Intake registry file not found: {p}")

    registry: Dict[str, Dict[str, Any]] = {}
    if p.suffix.lower() == ".json":
        with open(p, mode="r", encoding="utf-8-sig") as f:
            data = json.load(f)
        items = data.get("branches", data) if isinstance(data, dict) else data
        if isinstance(items, dict):
            for k, v in items.items():
                code = str(k).strip().upper()
                registry[code] = {
                    "branch_code": code,
                    "has_email_file": bool(v.get("has_email_file", True)),
                    "c04_interest_cnt": int(v.get("c04_interest_cnt", 0)),
                    "c05_1_pm_cnt": int(v.get("c05_1_pm_cnt", 0)),
                    "c05_2_pm_other_cnt": int(v.get("c05_2_pm_other_cnt", 0)),
                    "total_items": int(
                        v.get(
                            "total_items",
                            int(v.get("c04_interest_cnt", 0))
                            + int(v.get("c05_1_pm_cnt", 0))
                            + int(v.get("c05_2_pm_other_cnt", 0)),
                        )
                    ),
                }
        elif isinstance(items, list):
            for v in items:
                code = str(v.get("branch_code") or "").strip().upper()
                if not code:
                    continue
                registry[code] = {
                    "branch_code": code,
                    "has_email_file": bool(v.get("has_email_file", True)),
                    "c04_interest_cnt": int(v.get("c04_interest_cnt", 0)),
                    "c05_1_pm_cnt": int(v.get("c05_1_pm_cnt", 0)),
                    "c05_2_pm_other_cnt": int(v.get("c05_2_pm_other_cnt", 0)),
                    "total_items": int(
                        v.get(
                            "total_items",
                            int(v.get("c04_interest_cnt", 0))
                            + int(v.get("c05_1_pm_cnt", 0))
                            + int(v.get("c05_2_pm_other_cnt", 0)),
                        )
                    ),
                }
    else:
        with open(p, mode="r", encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            for row in reader:
                code = str(row.get("branch_code") or "").strip().upper()
                if not code:
                    continue
                has_file_raw = str(row.get("has_email_file", "TRUE")).strip().upper()
                has_file = has_file_raw not in ("FALSE", "0", "NO", "")
                c04 = int(row.get("c04_interest_cnt") or 0)
                c051 = int(row.get("c05_1_pm_cnt") or 0)
                c052 = int(row.get("c05_2_pm_other_cnt") or 0)
                tot = int(row.get("total_items") or (c04 + c051 + c052))
                registry[code] = {
                    "branch_code": code,
                    "has_email_file": has_file,
                    "c04_interest_cnt": c04,
                    "c05_1_pm_cnt": c051,
                    "c05_2_pm_other_cnt": c052,
                    "total_items": tot,
                }
    return registry


def load_master_db_readonly(master_db_path: str | Path) -> Tuple[Dict[str, List[Dict[str, Any]]], Set[str]]:
    """
    Opens FTCPrg_TK_01*.xlsm STRICTLY in Read-Only mode:
      openpyxl.load_workbook(filename=master_db_path, read_only=True, data_only=True)
    Returns:
      - contracts_by_mem_id: active primary-borrower contracts keyed by 5-digit Mem_ID
      - ref_bc_lookup_set: set of valid rate reference values from Ref!BC
    """
    wb = openpyxl.load_workbook(filename=str(master_db_path), read_only=True, data_only=True)
    try:
        if "S_Data_Loan" not in wb.sheetnames:
            raise KeyError("Master workbook is missing required worksheet 'S_Data_Loan'.")

        ws_loan = wb["S_Data_Loan"]
        loan_rows = ws_loan.iter_rows(values_only=True)
        try:
            raw_headers = next(loan_rows)
        except StopIteration:
            raw_headers = ()

        header_map: Dict[str, int] = {}
        for idx, h in enumerate(raw_headers):
            if h is not None:
                header_map[str(h).strip().lower()] = idx

        def pick_col(candidates: Tuple[str, ...], fallback_idx: int) -> int:
            for c in candidates:
                if c.lower() in header_map:
                    return header_map[c.lower()]
            return fallback_idx

        col_mem_id = pick_col(("mem_id", "member_id", "รหัสสมาชิก"), 0)
        col_name = pick_col(("member_name", "full_name", "name", "ชื่อ-สกุล", "ชื่อสมาชิก"), 1)
        col_branch = pick_col(("branch_code", "branch", "สาขา", "ศูนย์"), 2)
        col_new_loan = pick_col(("newloanid", "new_loan_id", "เลขที่สัญญาใหม่"), 3)
        col_loan_detial = pick_col(("loan_id_detial", "loan_id_detail", "เลขที่สัญญาเดิม"), 4)
        col_contract_type = pick_col(("contract_type", "loan_type", "ประเภทสัญญา"), 5)
        col_borrower_role = pick_col(("borrower_role", "role", "สถานะผู้กู้"), 6)
        col_contract_status = pick_col(("contract_status", "status", "สถานะสัญญา"), 7)
        # Column I in Excel is 0-based index 8
        col_rate_i = pick_col(("rate_ref_i", "col_i", "rate_code", "interest_ref", "s_data_loan_i"), 8)

        contracts_by_mem_id: Dict[str, List[Dict[str, Any]]] = {}

        for row in loan_rows:
            if not row:
                continue

            def get_cell(col_idx: int) -> Any:
                return row[col_idx] if col_idx < len(row) else None

            raw_mem = get_cell(col_mem_id)
            mem_id = normalize_mem_id(raw_mem)
            if not mem_id or mem_id == "00000":
                continue

            role_val = get_cell(col_borrower_role)
            if is_excluded_borrower_role(role_val):
                continue

            status_val = get_cell(col_contract_status)
            if is_inactive_contract_status(status_val):
                continue

            member_name = str(get_cell(col_name) or "").strip()
            branch_code = str(get_cell(col_branch) or "").strip().upper()
            new_loan_id = str(get_cell(col_new_loan) or "").strip().lstrip("'")
            loan_id_detial = str(get_cell(col_loan_detial) or "").strip().lstrip("'")
            contract_type = str(get_cell(col_contract_type) or "").strip()
            rate_col_i = str(get_cell(col_rate_i) or "").strip()

            contract_record = {
                "mem_id": mem_id,
                "member_name": member_name,
                "branch_code": branch_code,
                "NewLoanID": new_loan_id,
                "Loan_ID_Detial": loan_id_detial,
                "contract_type": contract_type,
                "borrower_role": str(role_val or "PRIMARY").strip(),
                "contract_status": str(status_val or "ACTIVE").strip(),
                "S_Data_Loan_I": rate_col_i,
            }
            contracts_by_mem_id.setdefault(mem_id, []).append(contract_record)

        # Read Ref!BC lookup values (strictly lookup — zero interest rate calculation)
        ref_bc_lookup_set: Set[str] = set()
        if "Ref" in wb.sheetnames:
            ws_ref = wb["Ref"]
            bc_col_idx_0 = column_index_from_string("BC") - 1  # 54 (0-based)
            ref_rows = ws_ref.iter_rows(values_only=True)
            try:
                ref_headers = next(ref_rows)
            except StopIteration:
                ref_headers = ()

            target_ref_col = bc_col_idx_0
            for idx, h in enumerate(ref_headers):
                if h is not None and str(h).strip().lower() in ("bc", "ref_bc", "ref!bc", "rate_ref_bc"):
                    target_ref_col = idx
                    break

            # Also check if header row itself in column BC has a value when headerless
            for r in ref_rows:
                if not r:
                    continue
                val = None
                if target_ref_col < len(r) and r[target_ref_col] is not None:
                    val = r[target_ref_col]
                elif bc_col_idx_0 < len(r) and r[bc_col_idx_0] is not None:
                    val = r[bc_col_idx_0]
                if val is not None:
                    clean_v = str(val).strip()
                    if clean_v:
                        ref_bc_lookup_set.add(clean_v)
    finally:
        wb.close()

    return contracts_by_mem_id, ref_bc_lookup_set


# =============================================================================
# 3. CORE CROSS-CHECK ENGINE (CATEGORIES 05, 04, & 3-WAY RECONCILIATION)
# =============================================================================

def run_crosscheck_engine(
    portal_summary: Dict[str, Dict[str, Any]],
    portal_details: List[Dict[str, Any]],
    contracts_by_mem_id: Dict[str, List[Dict[str, Any]]],
    ref_bc_lookup_set: Set[str],
    report_month: str,
    intake_registry: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Executes the 3-way validation and returns structured results for the 4 Excel
    worksheets and the Zero-PII JSON summary.
    """
    termination_rows: List[Dict[str, Any]] = []
    interest_rows: List[Dict[str, Any]] = []
    exception_rows: List[Dict[str, Any]] = []
    flag_counts: Dict[str, int] = {
        "MATCHED": 0,
        "MATCHED_SINGLE_CONTRACT": 0,
        "ZERO_CONFIRMED": 0,
        "GROUP_CONFLICT_MOVE_TO_PM_OTHER": 0,
        "GROUP_CONFLICT_CHECK_PM_ONLY": 0,
        "MULTI_CONTRACT_REVIEW": 0,
        "NAME_MISMATCH_CHECK_MEM_ID": 0,
        "KEY_NOT_FOUND_OR_CLOSED": 0,
        "RATE_REF_MISMATCH": 0,
        "COUNT_MISMATCH": 0,
        "MISSING_EMAIL_FILE": 0,
        "MISSING_PORTAL_FORM": 0,
    }

    def bump_flag(flg: str) -> None:
        flag_counts[flg] = flag_counts.get(flg, 0) + 1

    # Track verified unique Mem_IDs per branch & category in Master DB
    verified_db_headcount_by_branch: Dict[str, Dict[str, Set[str]]] = {
        code: {"04_INTEREST": set(), "05_1_PM": set(), "05_2_PM_OTHER": set()}
        for code, _ in FTC_10_CENTERS
    }
    portal_detail_count_by_branch: Dict[str, Dict[str, int]] = {
        code: {
            "04_INTEREST": 0,
            "05_1_PM": 0,
            "05_2_PM_OTHER": 0,
            "06_CANCEL_DEFER": 0,
            "07_LEGAL": 0,
        }
        for code, _ in FTC_10_CENTERS
    }

    for det in portal_details:
        b_code = det["branch_code"]
        cat = det["category_code"]
        mem_id = normalize_mem_id(det["mem_id"])
        portal_name = det["member_name"]
        contract_ref = det.get("contract_ref", "")
        note = det.get("note", "")

        if b_code in portal_detail_count_by_branch and cat in portal_detail_count_by_branch[b_code]:
            portal_detail_count_by_branch[b_code][cat] += 1

        active_contracts = contracts_by_mem_id.get(mem_id, [])

        # ---------------------------------------------------------------------
        # FOCUS A: Category 05_1_PM & 05_2_PM_OTHER (Membership Termination)
        # ---------------------------------------------------------------------
        if cat in ("05_1_PM", "05_2_PM_OTHER"):
            if not active_contracts:
                bump_flag("KEY_NOT_FOUND_OR_CLOSED")
                row_obj = {
                    "report_month": report_month,
                    "branch_code": b_code,
                    "category_code": cat,
                    "mem_id": mem_id,
                    "portal_member_name": portal_name,
                    "db_member_name": "",
                    "NewLoanID": "",
                    "Loan_ID_Detial": "",
                    "contract_type": "",
                    "primary_flag": "KEY_NOT_FOUND_OR_CLOSED",
                    "all_flags": "KEY_NOT_FOUND_OR_CLOSED",
                    "termination_rule_note": TERMINATION_RULE_REMINDER,
                    "portal_note": note,
                }
                termination_rows.append(row_obj)
                exception_rows.append({
                    "report_month": report_month,
                    "branch_code": b_code,
                    "source_section": "02_Focus_05_Termination",
                    "category_code": cat,
                    "mem_id": mem_id,
                    "NewLoanID": "",
                    "Loan_ID_Detial": "",
                    "flag": "KEY_NOT_FOUND_OR_CLOSED",
                    "detail_message": f"ไม่พบรหัสสมาชิก {mem_id} หรือไม่มีสัญญาที่ยังมีผลใน S_Data_Loan",
                })
                continue

            # Member exists in S_Data_Loan -> record deduplicated headcount for branch
            if b_code in verified_db_headcount_by_branch:
                verified_db_headcount_by_branch[b_code][cat].add(mem_id)

            pm_contracts = [
                c for c in active_contracts
                if is_termination_contract_type(c["contract_type"], c["NewLoanID"], c["Loan_ID_Detial"])
            ]
            other_contracts = [
                c for c in active_contracts
                if not is_termination_contract_type(c["contract_type"], c["NewLoanID"], c["Loan_ID_Detial"])
            ]

            member_flags: List[str] = []
            if cat == "05_1_PM" and len(other_contracts) > 0:
                member_flags.append("GROUP_CONFLICT_MOVE_TO_PM_OTHER")
                bump_flag("GROUP_CONFLICT_MOVE_TO_PM_OTHER")
            elif cat == "05_2_PM_OTHER" and len(other_contracts) == 0 and len(pm_contracts) > 0:
                member_flags.append("GROUP_CONFLICT_CHECK_PM_ONLY")
                bump_flag("GROUP_CONFLICT_CHECK_PM_ONLY")

            db_name_first = active_contracts[0]["member_name"]
            if normalize_thai_name(portal_name) != normalize_thai_name(db_name_first):
                member_flags.append("NAME_MISMATCH_CHECK_MEM_ID")
                bump_flag("NAME_MISMATCH_CHECK_MEM_ID")

            if not member_flags:
                member_flags.append("MATCHED")
                bump_flag("MATCHED")

            primary_flag = member_flags[0]
            all_flags_str = "|".join(member_flags)

            # Output 1 row = 1 contract (Contract Grain)
            for c in active_contracts:
                row_obj = {
                    "report_month": report_month,
                    "branch_code": b_code,
                    "category_code": cat,
                    "mem_id": mem_id,
                    "portal_member_name": portal_name,
                    "db_member_name": c["member_name"],
                    "NewLoanID": c["NewLoanID"],
                    "Loan_ID_Detial": c["Loan_ID_Detial"],
                    "contract_type": c["contract_type"],
                    "primary_flag": primary_flag,
                    "all_flags": all_flags_str,
                    "termination_rule_note": TERMINATION_RULE_REMINDER,
                    "portal_note": note,
                }
                termination_rows.append(row_obj)

                if primary_flag != "MATCHED":
                    exception_rows.append({
                        "report_month": report_month,
                        "branch_code": b_code,
                        "source_section": "02_Focus_05_Termination",
                        "category_code": cat,
                        "mem_id": mem_id,
                        "NewLoanID": c["NewLoanID"],
                        "Loan_ID_Detial": c["Loan_ID_Detial"],
                        "flag": all_flags_str,
                        "detail_message": (
                            f"ตรวจสอบหมวด {cat}: Portal='{portal_name}' vs DB='{c['member_name']}' "
                            f"(สัญญา {c['NewLoanID']} / {c['Loan_ID_Detial']} ประเภท {c['contract_type']})"
                        ),
                    })

        # ---------------------------------------------------------------------
        # FOCUS B: Category 04_INTEREST (Default Interest Rate Adjustment)
        # ---------------------------------------------------------------------
        elif cat == "04_INTEREST":
            if not active_contracts:
                bump_flag("KEY_NOT_FOUND_OR_CLOSED")
                row_obj = {
                    "report_month": report_month,
                    "branch_code": b_code,
                    "category_code": cat,
                    "mem_id": mem_id,
                    "portal_member_name": portal_name,
                    "db_member_name": "",
                    "portal_contract_ref": contract_ref,
                    "NewLoanID": "",
                    "Loan_ID_Detial": "",
                    "contract_type": "",
                    "S_Data_Loan_I": "",
                    "Ref_BC_Lookup": "NOT_FOUND",
                    "primary_flag": "KEY_NOT_FOUND_OR_CLOSED",
                    "all_flags": "KEY_NOT_FOUND_OR_CLOSED",
                    "portal_note": note,
                }
                interest_rows.append(row_obj)
                exception_rows.append({
                    "report_month": report_month,
                    "branch_code": b_code,
                    "source_section": "03_Focus_04_Interest",
                    "category_code": cat,
                    "mem_id": mem_id,
                    "NewLoanID": "",
                    "Loan_ID_Detial": "",
                    "flag": "KEY_NOT_FOUND_OR_CLOSED",
                    "detail_message": f"ไม่พบรหัสสมาชิก {mem_id} หรือไม่มีสัญญาที่ยังมีผลใน S_Data_Loan",
                })
                continue

            if b_code in verified_db_headcount_by_branch:
                verified_db_headcount_by_branch[b_code][cat].add(mem_id)

            candidate_contracts = active_contracts
            if contract_ref:
                matched_by_ref = [
                    c for c in active_contracts
                    if contract_ref.upper() in (c["NewLoanID"].upper(), c["Loan_ID_Detial"].upper())
                ]
                if len(matched_by_ref) == 1:
                    candidate_contracts = matched_by_ref

            is_multi_contract = len(candidate_contracts) > 1
            if is_multi_contract:
                bump_flag("MULTI_CONTRACT_REVIEW")
            else:
                bump_flag("MATCHED_SINGLE_CONTRACT")

            db_name_first = candidate_contracts[0]["member_name"]
            has_name_mismatch = normalize_thai_name(portal_name) != normalize_thai_name(db_name_first)
            if has_name_mismatch:
                bump_flag("NAME_MISMATCH_CHECK_MEM_ID")

            for c in candidate_contracts:
                c_flags: List[str] = []
                if is_multi_contract:
                    c_flags.append("MULTI_CONTRACT_REVIEW")
                else:
                    c_flags.append("MATCHED_SINGLE_CONTRACT")

                if has_name_mismatch:
                    c_flags.append("NAME_MISMATCH_CHECK_MEM_ID")

                rate_i_val = c["S_Data_Loan_I"]
                ref_bc_ok = bool(rate_i_val) and (rate_i_val in ref_bc_lookup_set)
                if not ref_bc_ok:
                    c_flags.append("RATE_REF_MISMATCH")
                    bump_flag("RATE_REF_MISMATCH")

                primary_c_flag = (
                    "RATE_REF_MISMATCH"
                    if "RATE_REF_MISMATCH" in c_flags
                    else (
                        "NAME_MISMATCH_CHECK_MEM_ID"
                        if "NAME_MISMATCH_CHECK_MEM_ID" in c_flags
                        else c_flags[0]
                    )
                )
                all_c_flags_str = "|".join(c_flags)

                row_obj = {
                    "report_month": report_month,
                    "branch_code": b_code,
                    "category_code": cat,
                    "mem_id": mem_id,
                    "portal_member_name": portal_name,
                    "db_member_name": c["member_name"],
                    "portal_contract_ref": contract_ref,
                    "NewLoanID": c["NewLoanID"],
                    "Loan_ID_Detial": c["Loan_ID_Detial"],
                    "contract_type": c["contract_type"],
                    "S_Data_Loan_I": rate_i_val,
                    "Ref_BC_Lookup": "MATCHED_REF_BC" if ref_bc_ok else "RATE_REF_MISMATCH",
                    "primary_flag": primary_c_flag,
                    "all_flags": all_c_flags_str,
                    "portal_note": note,
                }
                interest_rows.append(row_obj)

                if any(f != "MATCHED_SINGLE_CONTRACT" for f in c_flags):
                    exception_rows.append({
                        "report_month": report_month,
                        "branch_code": b_code,
                        "source_section": "03_Focus_04_Interest",
                        "category_code": cat,
                        "mem_id": mem_id,
                        "NewLoanID": c["NewLoanID"],
                        "Loan_ID_Detial": c["Loan_ID_Detial"],
                        "flag": all_c_flags_str,
                        "detail_message": (
                            f"ตรวจสอบหมวด 04_INTEREST: สัญญา {c['NewLoanID']}/{c['Loan_ID_Detial']} "
                            f"(S_Data_Loan!I='{rate_i_val}' vs Ref!BC)"
                        ),
                    })

    # -------------------------------------------------------------------------
    # FOCUS C: 3-Way Branch-Level Reconciliation (10 Coordination Centers)
    # -------------------------------------------------------------------------
    branch_3way_rows: List[Dict[str, Any]] = []

    for b_code, b_name in FTC_10_CENTERS:
        sub = portal_summary.get(b_code)
        det_counts = portal_detail_count_by_branch[b_code]
        db_heads = verified_db_headcount_by_branch[b_code]
        intake_info = intake_registry.get(b_code) if intake_registry is not None else None

        if not sub or sub.get("status") == "NOT_SUBMITTED":
            branch_flag = "MISSING_PORTAL_FORM"
            bump_flag("MISSING_PORTAL_FORM")
            exception_rows.append({
                "report_month": report_month,
                "branch_code": b_code,
                "source_section": "01_Branch_3Way_Summary",
                "category_code": "ALL",
                "mem_id": "",
                "NewLoanID": "",
                "Loan_ID_Detial": "",
                "flag": "MISSING_PORTAL_FORM",
                "detail_message": f"{b_code} ({b_name}) ยังไม่ได้ส่งรายงานผ่าน Portal ในงวด {report_month}",
            })
            branch_3way_rows.append({
                "report_month": report_month,
                "branch_code": b_code,
                "branch_name": b_name,
                "portal_status": "NOT_SUBMITTED",
                "portal_c04": 0,
                "portal_c05_1": 0,
                "portal_c05_2": 0,
                "detail_c04": det_counts["04_INTEREST"],
                "detail_c05_1": det_counts["05_1_PM"],
                "detail_c05_2": det_counts["05_2_PM_OTHER"],
                "intake_has_file": "YES" if (intake_info and intake_info.get("has_email_file")) else ("NO" if intake_registry is not None else "N/A"),
                "intake_c04": intake_info["c04_interest_cnt"] if intake_info else "N/A",
                "intake_c05_1": intake_info["c05_1_pm_cnt"] if intake_info else "N/A",
                "intake_c05_2": intake_info["c05_2_pm_other_cnt"] if intake_info else "N/A",
                "db_verified_c04": len(db_heads["04_INTEREST"]),
                "db_verified_c05_1": len(db_heads["05_1_PM"]),
                "db_verified_c05_2": len(db_heads["05_2_PM_OTHER"]),
                "reconciliation_flag": branch_flag,
            })
            continue

        p_status = sub["status"]
        p_c04 = sub["c04_interest_cnt"]
        p_c051 = sub["c05_1_pm_cnt"]
        p_c052 = sub["c05_2_pm_other_cnt"]
        p_total = (
            sub["c01_debt"]
            + sub["c02_z100"]
            + sub["c03_stop_rev"]
            + p_c04
            + p_c051
            + p_c052
            + sub["c06_cancel_defer_cnt"]
            + sub["c07_legal_cnt"]
        )

        d_c04 = det_counts["04_INTEREST"]
        d_c051 = det_counts["05_1_PM"]
        d_c052 = det_counts["05_2_PM_OTHER"]

        db_c04 = len(db_heads["04_INTEREST"])
        db_c051 = len(db_heads["05_1_PM"])
        db_c052 = len(db_heads["05_2_PM_OTHER"])

        # Determine 3-way reconciliation flag
        if p_status == "ZERO_CONFIRMED" and p_total == 0:
            if intake_registry is not None and intake_info and intake_info.get("total_items", 0) > 0:
                branch_flag = "COUNT_MISMATCH"
                bump_flag("COUNT_MISMATCH")
            else:
                branch_flag = "ZERO_CONFIRMED"
                bump_flag("ZERO_CONFIRMED")
        elif (
            intake_registry is not None
            and (p_c04 + p_c051 + p_c052) > 0
            and (not intake_info or not intake_info.get("has_email_file"))
        ):
            branch_flag = "MISSING_EMAIL_FILE"
            bump_flag("MISSING_EMAIL_FILE")
            exception_rows.append({
                "report_month": report_month,
                "branch_code": b_code,
                "source_section": "01_Branch_3Way_Summary",
                "category_code": "ALL",
                "mem_id": "",
                "NewLoanID": "",
                "Loan_ID_Detial": "",
                "flag": "MISSING_EMAIL_FILE",
                "detail_message": f"{b_code} ส่งข้อมูลใน Portal แต่ไม่พบไฟล์แนบในทะเบียนอีเมล (Intake Registry)",
            })
        elif (
            p_c04 != d_c04
            or p_c051 != d_c051
            or p_c052 != d_c052
            or p_c04 != db_c04
            or p_c051 != db_c051
            or p_c052 != db_c052
            or (
                intake_registry is not None
                and intake_info is not None
                and (
                    p_c04 != intake_info.get("c04_interest_cnt", p_c04)
                    or p_c051 != intake_info.get("c05_1_pm_cnt", p_c051)
                    or p_c052 != intake_info.get("c05_2_pm_other_cnt", p_c052)
                )
            )
        ):
            branch_flag = "COUNT_MISMATCH"
            bump_flag("COUNT_MISMATCH")
            exception_rows.append({
                "report_month": report_month,
                "branch_code": b_code,
                "source_section": "01_Branch_3Way_Summary",
                "category_code": "ALL",
                "mem_id": "",
                "NewLoanID": "",
                "Loan_ID_Detial": "",
                "flag": "COUNT_MISMATCH",
                "detail_message": (
                    f"{b_code} จำนวนไม่ตรงกัน: Portal(4={p_c04}, 5.1={p_c051}, 5.2={p_c052}) "
                    f"vs Details(4={d_c04}, 5.1={d_c051}, 5.2={d_c052}) "
                    f"vs DB(4={db_c04}, 5.1={db_c051}, 5.2={db_c052})"
                ),
            })
        else:
            branch_flag = "MATCHED"
            bump_flag("MATCHED")

        branch_3way_rows.append({
            "report_month": report_month,
            "branch_code": b_code,
            "branch_name": b_name,
            "portal_status": p_status,
            "portal_c04": p_c04,
            "portal_c05_1": p_c051,
            "portal_c05_2": p_c052,
            "detail_c04": d_c04,
            "detail_c05_1": d_c051,
            "detail_c05_2": d_c052,
            "intake_has_file": "YES" if (intake_info and intake_info.get("has_email_file")) else ("NO" if intake_registry is not None else "N/A"),
            "intake_c04": intake_info["c04_interest_cnt"] if intake_info else "N/A",
            "intake_c05_1": intake_info["c05_1_pm_cnt"] if intake_info else "N/A",
            "intake_c05_2": intake_info["c05_2_pm_other_cnt"] if intake_info else "N/A",
            "db_verified_c04": db_c04,
            "db_verified_c05_1": db_c051,
            "db_verified_c05_2": db_c052,
            "reconciliation_flag": branch_flag,
        })

    # Build strictly Zero-PII summary JSON (ready for CRD WEB dashboard)
    zero_pii_summary = {
        "schemaVersion": "CMS2_CROSSCHECK_ZERO_PII_V1",
        "reportMonth": report_month,
        "generatedAt": datetime.now(BANGKOK_TZ).isoformat(),
        "zeroPiiGuaranteed": True,
        "terminationBusinessRule": TERMINATION_RULE_REMINDER,
        "totals": {
            "totalCenters": len(FTC_10_CENTERS),
            "terminationContractRowsChecked": len(termination_rows),
            "interestContractRowsChecked": len(interest_rows),
            "totalExceptionsFlagged": len(exception_rows),
        },
        "flagTotals": flag_counts,
        "branches": [
            {
                "branch_code": r["branch_code"],
                "branch_name": r["branch_name"],
                "portal_status": r["portal_status"],
                "portal_c04": r["portal_c04"],
                "portal_c05_1": r["portal_c05_1"],
                "portal_c05_2": r["portal_c05_2"],
                "db_verified_c04": r["db_verified_c04"],
                "db_verified_c05_1": r["db_verified_c05_1"],
                "db_verified_c05_2": r["db_verified_c05_2"],
                "reconciliation_flag": r["reconciliation_flag"],
            }
            for r in branch_3way_rows
        ],
    }

    return {
        "branch_3way_rows": branch_3way_rows,
        "termination_rows": termination_rows,
        "interest_rows": interest_rows,
        "exception_rows": exception_rows,
        "zero_pii_summary": zero_pii_summary,
    }


# =============================================================================
# 4. OUTPUT WRITER (4-Tab Excel Report with @ Text Mem_ID + Zero-PII JSON)
# =============================================================================

def write_crosscheck_outputs(
    results: Dict[str, Any],
    out_dir: str | Path,
    report_month: str,
) -> Tuple[Path, Path]:
    """
    Validates the Write-Gate on out_dir, then writes:
      1. crosscheck_report_YYYY-MM.xlsx (4 tabs, @ text format on Mem_ID & contract IDs)
      2. crosscheck_summary_zero_pii_YYYY-MM.json
    """
    safe_dir = validate_write_gate(out_dir)
    safe_dir.mkdir(parents=True, exist_ok=True)

    xlsx_path = safe_dir / f"crosscheck_report_{report_month}.xlsx"
    json_path = safe_dir / f"crosscheck_summary_zero_pii_{report_month}.json"

    wb = openpyxl.Workbook()
    header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    header_font = Font(name="Sarabun", size=11, bold=True, color="FFFFFF")
    body_font = Font(name="Sarabun", size=10.5)
    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1"),
    )

    def populate_sheet(
        ws: Any,
        headers: List[str],
        rows: List[Dict[str, Any]],
        text_format_cols: Set[str],
    ) -> None:
        ws.append(headers)
        for col_idx in range(1, len(headers) + 1):
            cell = ws.cell(row=1, column=col_idx)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center", vertical="center")

        for r_idx, r_dict in enumerate(rows, start=2):
            for c_idx, h_key in enumerate(headers, start=1):
                val = r_dict.get(h_key, "")
                if h_key in text_format_cols and val is not None and str(val) != "":
                    val = str(val)
                cell = ws.cell(row=r_idx, column=c_idx, value=val)
                cell.font = body_font
                cell.border = thin_border
                if h_key in text_format_cols:
                    cell.number_format = "@"
                    cell.data_type = "s"

        ws.freeze_panes = "A2"
        for col_idx, h_key in enumerate(headers, start=1):
            col_letter = get_column_letter(col_idx)
            ws.column_dimensions[col_letter].width = max(len(h_key) + 5, 16)

    # Sheet 1: 01_Branch_3Way_Summary
    ws1 = wb.active
    ws1.title = "01_Branch_3Way_Summary"
    populate_sheet(
        ws1,
        [
            "report_month",
            "branch_code",
            "branch_name",
            "portal_status",
            "portal_c04",
            "portal_c05_1",
            "portal_c05_2",
            "detail_c04",
            "detail_c05_1",
            "detail_c05_2",
            "intake_has_file",
            "intake_c04",
            "intake_c05_1",
            "intake_c05_2",
            "db_verified_c04",
            "db_verified_c05_1",
            "db_verified_c05_2",
            "reconciliation_flag",
        ],
        results["branch_3way_rows"],
        {"report_month", "branch_code"},
    )

    # Sheet 2: 02_Focus_05_Termination_Check
    ws2 = wb.create_sheet(title="02_Focus_05_Termination_Check")
    populate_sheet(
        ws2,
        [
            "report_month",
            "branch_code",
            "category_code",
            "mem_id",
            "portal_member_name",
            "db_member_name",
            "NewLoanID",
            "Loan_ID_Detial",
            "contract_type",
            "primary_flag",
            "all_flags",
            "termination_rule_note",
            "portal_note",
        ],
        results["termination_rows"],
        {"report_month", "branch_code", "category_code", "mem_id", "NewLoanID", "Loan_ID_Detial"},
    )

    # Sheet 3: 03_Focus_04_Interest_Check
    ws3 = wb.create_sheet(title="03_Focus_04_Interest_Check")
    populate_sheet(
        ws3,
        [
            "report_month",
            "branch_code",
            "category_code",
            "mem_id",
            "portal_member_name",
            "db_member_name",
            "portal_contract_ref",
            "NewLoanID",
            "Loan_ID_Detial",
            "contract_type",
            "S_Data_Loan_I",
            "Ref_BC_Lookup",
            "primary_flag",
            "all_flags",
            "portal_note",
        ],
        results["interest_rows"],
        {
            "report_month",
            "branch_code",
            "category_code",
            "mem_id",
            "portal_contract_ref",
            "NewLoanID",
            "Loan_ID_Detial",
            "S_Data_Loan_I",
        },
    )

    # Sheet 4: 04_All_Exceptions_Review
    ws4 = wb.create_sheet(title="04_All_Exceptions_Review")
    populate_sheet(
        ws4,
        [
            "report_month",
            "branch_code",
            "source_section",
            "category_code",
            "mem_id",
            "NewLoanID",
            "Loan_ID_Detial",
            "flag",
            "detail_message",
        ],
        results["exception_rows"],
        {"report_month", "branch_code", "category_code", "mem_id", "NewLoanID", "Loan_ID_Detial"},
    )

    wb.save(str(xlsx_path))
    wb.close()

    with open(json_path, mode="w", encoding="utf-8") as jf:
        json.dump(results["zero_pii_summary"], jf, ensure_ascii=False, indent=2)

    return xlsx_path, json_path


# =============================================================================
# 5. SELF-CONTAINED SYNTHETIC GENERATOR (--synthetic)
# =============================================================================

def generate_synthetic_dataset(work_dir: Path, report_month: str = "2026-11") -> Tuple[Path, Path, Path, Path]:
    """
    Creates a 100% synthetic (Zero-PII) test dataset covering all required flags:
      - MATCHED, ZERO_CONFIRMED, MATCHED_SINGLE_CONTRACT
      - GROUP_CONFLICT_MOVE_TO_PM_OTHER
      - GROUP_CONFLICT_CHECK_PM_ONLY
      - MULTI_CONTRACT_REVIEW
      - NAME_MISMATCH_CHECK_MEM_ID
      - KEY_NOT_FOUND_OR_CLOSED
      - RATE_REF_MISMATCH
      - COUNT_MISMATCH, MISSING_EMAIL_FILE, MISSING_PORTAL_FORM
    """
    work_dir.mkdir(parents=True, exist_ok=True)
    master_path = work_dir / "FTCPrg_TK_01_synthetic.xlsm"
    summary_csv_path = work_dir / f"portal_summary_{report_month}.csv"
    details_csv_path = work_dir / f"portal_details_{report_month}.csv"
    intake_json_path = work_dir / f"intake_registry_{report_month}.json"

    # 1. Create Synthetic Master Workbook (S_Data_Loan + Ref!BC)
    wb = openpyxl.Workbook()
    ws_loan = wb.active
    ws_loan.title = "S_Data_Loan"
    ws_loan.append([
        "Mem_ID",          # Col A (0)
        "member_name",     # Col B (1)
        "branch_code",     # Col C (2)
        "NewLoanID",       # Col D (3)
        "Loan_ID_Detial",  # Col E (4)
        "contract_type",   # Col F (5)
        "borrower_role",   # Col G (6)
        "contract_status", # Col H (7)
        "S_Data_Loan_I",   # Col I (8)
    ])

    synthetic_loan_rows = [
        # PK: 00001 -> PM only (MATCHED for 05_1_PM)
        ["00001", "นายสมมติ ทดสอบหนึ่ง", "PK", "PM680001", "LD-00001-A", "พม.", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        # PK: 00001 -> Guarantor row on another member's loan (must be excluded by primary borrower filter)
        ["00001", "นายสมมติ ทดสอบหนึ่ง", "PK", "LN689999", "LD-99999-G", "สามัญ", "ผู้ค้ำประกัน", "ACTIVE", "RATE_STD_01"],
        # PK: 00002 -> PM + Ordinary loan (MATCHED for 05_2_PM_OTHER)
        ["00002", "นางสมมติ ทดสอบสอง", "PK", "PM680002", "LD-00002-A", "พม.", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        ["00002", "นางสมมติ ทดสอบสอง", "PK", "LN680002", "LD-00002-B", "สามัญ", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        # PK: 00003 -> Single contract for 04_INTEREST with valid Ref!BC rate (MATCHED_SINGLE_CONTRACT)
        ["00003", "นางสาวสมมติ ทดสอบสาม", "PK", "LN680003", "LD-00003-A", "สามัญ", "PRIMARY", "ACTIVE", "RATE_DEF_01"],
        # CB: 00004 -> Reported as 05_1_PM, but has active Ordinary loan too -> GROUP_CONFLICT_MOVE_TO_PM_OTHER
        ["00004", "นายสมมติ ทดสอบสี่", "CB", "PM680004", "LD-00004-A", "พม.", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        ["00004", "นายสมมติ ทดสอบสี่", "CB", "LN680004", "LD-00004-B", "สามัญ", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        # CB: 00005 -> Reported as 05_2_PM_OTHER, but only has PM contract -> GROUP_CONFLICT_CHECK_PM_ONLY
        ["00005", "นางสมมติ ทดสอบห้า", "CB", "PM680005", "LD-00005-A", "พม.", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        # SK: 00006 -> Reported in 05_1_PM with wrong name -> NAME_MISMATCH_CHECK_MEM_ID
        ["00006", "นายสมมติ ชื่อจริงในฐานข้อมูล", "SK", "PM680006", "LD-00006-A", "พม.", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        # YST: 00007 -> Multiple active contracts for 04_INTEREST without contract_ref -> MULTI_CONTRACT_REVIEW
        ["00007", "นายสมมติ ทดสอบเจ็ด", "YST", "LN680007A", "LD-00007-A", "สามัญ", "PRIMARY", "ACTIVE", "RATE_DEF_01"],
        ["00007", "นายสมมติ ทดสอบเจ็ด", "YST", "LN680007B", "LD-00007-B", "ฉุกเฉิน", "PRIMARY", "ACTIVE", "RATE_DEF_02"],
        # NK: 00008 -> 04_INTEREST with S_Data_Loan!I code not in Ref!BC -> RATE_REF_MISMATCH
        ["00008", "นางสาวสมมติ ทดสอบแปด", "NK", "LN680008", "LD-00008-A", "สามัญ", "PRIMARY", "ACTIVE", "INVALID_RATE_99"],
        # CM: 00009 -> Closed contract only -> KEY_NOT_FOUND_OR_CLOSED
        ["00009", "นายสมมติ ปิดบัญชีแล้ว", "CM", "PM680009", "LD-00009-A", "พม.", "PRIMARY", "ปิดบัญชี", "RATE_STD_01"],
        # KK: 00010 -> Valid PM contract (for MISSING_EMAIL_FILE branch test)
        ["00010", "นายสมมติ ทดสอบสิบ", "KK", "PM680010", "LD-00010-A", "พม.", "PRIMARY", "ACTIVE", "RATE_STD_01"],
        # KJP: 00011 -> Valid PM contract (for COUNT_MISMATCH branch test)
        ["00011", "นางสมมติ ทดสอบสิบเอ็ด", "KJP", "PM680011", "LD-00011-A", "พม.", "PRIMARY", "ACTIVE", "RATE_STD_01"],
    ]

    for r in synthetic_loan_rows:
        ws_loan.append(r)

    # Create Ref sheet with column BC (column 55) populated with valid rate codes
    ws_ref = wb.create_sheet(title="Ref")
    bc_col_idx = column_index_from_string("BC")
    ws_ref.cell(row=1, column=bc_col_idx, value="BC")
    ws_ref.cell(row=2, column=bc_col_idx, value="RATE_STD_01")
    ws_ref.cell(row=3, column=bc_col_idx, value="RATE_DEF_01")
    ws_ref.cell(row=4, column=bc_col_idx, value="RATE_DEF_02")

    wb.save(str(master_path))
    wb.close()

    # 2. Create Synthetic Portal Summary CSV (10 Centers)
    summary_headers = [
        "submission_id", "report_month", "branch_code", "branch_name", "status",
        "c01_debt", "c02_z100", "c03_stop_rev", "c04_interest_cnt",
        "c05_1_pm_cnt", "c05_2_pm_other_cnt", "c06_cancel_defer_cnt", "c07_legal_cnt",
        "revision_no", "submitted_by", "submitted_at", "updated_at",
    ]
    summary_rows = [
        # PK: MATCHED
        ["SUB-202611-PK", report_month, "PK", "ศูนย์ประสานงานภูเก็ต", "SUBMITTED", 1, 0, 2, 1, 1, 1, 0, 0, 1, "pk@ftccoop.com", "2026-11-22T09:00:00+07:00", "2026-11-22T09:00:00+07:00"],
        # CB: GROUP_CONFLICT_MOVE_TO_PM_OTHER & GROUP_CONFLICT_CHECK_PM_ONLY
        ["SUB-202611-CB", report_month, "CB", "ศูนย์ประสานงานชลบุรี", "SUBMITTED", 0, 0, 0, 0, 1, 1, 0, 0, 1, "cb@ftccoop.com", "2026-11-22T09:10:00+07:00", "2026-11-22T09:10:00+07:00"],
        # SK: NAME_MISMATCH_CHECK_MEM_ID
        ["SUB-202611-SK", report_month, "SK", "ศูนย์ประสานงานสงขลา", "SUBMITTED", 0, 0, 0, 0, 1, 0, 0, 0, 1, "sk@ftccoop.com", "2026-11-22T09:20:00+07:00", "2026-11-22T09:20:00+07:00"],
        # YST: MULTI_CONTRACT_REVIEW
        ["SUB-202611-YST", report_month, "YST", "ศูนย์ประสานงานยโสธร", "SUBMITTED", 0, 0, 0, 1, 0, 0, 0, 0, 1, "yst@ftccoop.com", "2026-11-22T09:30:00+07:00", "2026-11-22T09:30:00+07:00"],
        # NK: RATE_REF_MISMATCH
        ["SUB-202611-NK", report_month, "NK", "ศูนย์ประสานงานนครราชสีมา", "SUBMITTED", 0, 0, 0, 1, 0, 0, 0, 0, 1, "nk@ftccoop.com", "2026-11-22T09:40:00+07:00", "2026-11-22T09:40:00+07:00"],
        # CM: KEY_NOT_FOUND_OR_CLOSED
        ["SUB-202611-CM", report_month, "CM", "ศูนย์ประสานงานเชียงใหม่", "SUBMITTED", 0, 0, 0, 0, 1, 0, 0, 0, 1, "cm@ftccoop.com", "2026-11-22T09:50:00+07:00", "2026-11-22T09:50:00+07:00"],
        # SR: ZERO_CONFIRMED
        ["SUB-202611-SR", report_month, "SR", "ศูนย์ประสานงานสุราษฎร์ธานี", "ZERO_CONFIRMED", 0, 0, 0, 0, 0, 0, 0, 0, 1, "sr@ftccoop.com", "2026-11-22T10:00:00+07:00", "2026-11-22T10:00:00+07:00"],
        # KK: MISSING_EMAIL_FILE (submitted in portal, missing in intake registry)
        ["SUB-202611-KK", report_month, "KK", "ศูนย์ประสานงานขอนแก่น", "SUBMITTED", 0, 0, 0, 0, 1, 0, 0, 0, 1, "kk@ftccoop.com", "2026-11-22T10:10:00+07:00", "2026-11-22T10:10:00+07:00"],
        # KJP: COUNT_MISMATCH (portal summary says 1, intake registry says 3)
        ["SUB-202611-KJP", report_month, "KJP", "ศูนย์ประสานงานกาญจนาภิเษก", "SUBMITTED", 0, 0, 0, 0, 1, 0, 0, 0, 1, "ftc.txm@gmail.com", "2026-11-22T10:20:00+07:00", "2026-11-22T10:20:00+07:00"],
        # NST: NOT_SUBMITTED -> MISSING_PORTAL_FORM
        ["", report_month, "NST", "ศูนย์ประสานงานนครศรีธรรมราช", "NOT_SUBMITTED", 0, 0, 0, 0, 0, 0, 0, 0, 0, "", "", ""],
    ]

    with open(summary_csv_path, mode="w", encoding="utf-8-sig", newline="") as sf:
        writer = csv.writer(sf)
        writer.writerow(summary_headers)
        writer.writerows(summary_rows)

    # 3. Create Synthetic Portal Details CSV
    detail_headers = [
        "detail_id", "submission_id", "report_month", "branch_code", "category_code",
        "mem_id", "member_name", "contract_ref", "note", "revision_no", "is_active", "updated_at",
    ]
    detail_rows = [
        ["D01", "SUB-202611-PK", report_month, "PK", "05_1_PM", "00001", "สมมติ ทดสอบหนึ่ง", "", "มติพ้นงวดนี้", 1, "TRUE", "2026-11-22T09:00:00+07:00"],
        ["D02", "SUB-202611-PK", report_month, "PK", "05_2_PM_OTHER", "00002", "สมมติ ทดสอบสอง", "", "พม.+สามัญ", 1, "TRUE", "2026-11-22T09:00:00+07:00"],
        ["D03", "SUB-202611-PK", report_month, "PK", "04_INTEREST", "00003", "สมมติ ทดสอบสาม", "", "ปรับดอกเบี้ย", 1, "TRUE", "2026-11-22T09:00:00+07:00"],
        ["D04", "SUB-202611-CB", report_month, "CB", "05_1_PM", "00004", "สมมติ ทดสอบสี่", "", "แจ้งไว้ 5.1 แต่มีสัญญาอื่น", 1, "TRUE", "2026-11-22T09:10:00+07:00"],
        ["D05", "SUB-202611-CB", report_month, "CB", "05_2_PM_OTHER", "00005", "สมมติ ทดสอบห้า", "", "แจ้งไว้ 5.2 แต่มีเฉพาะ พม.", 1, "TRUE", "2026-11-22T09:10:00+07:00"],
        ["D06", "SUB-202611-SK", report_month, "SK", "05_1_PM", "00006", "สมมติ ชื่อไม่ตรงกับฐาน", "", "ทดสอบชื่อไม่ตรง", 1, "TRUE", "2026-11-22T09:20:00+07:00"],
        ["D07", "SUB-202611-YST", report_month, "YST", "04_INTEREST", "00007", "สมมติ ทดสอบเจ็ด", "", "มีหลายสัญญา", 1, "TRUE", "2026-11-22T09:30:00+07:00"],
        ["D08", "SUB-202611-NK", report_month, "NK", "04_INTEREST", "00008", "สมมติ ทดสอบแปด", "", "รหัสดอกเบี้ยไม่อยู่ใน Ref!BC", 1, "TRUE", "2026-11-22T09:40:00+07:00"],
        ["D09", "SUB-202611-CM", report_month, "CM", "05_1_PM", "00009", "สมมติ ปิดบัญชีแล้ว", "", "สัญญาปิดแล้ว", 1, "TRUE", "2026-11-22T09:50:00+07:00"],
        ["D10", "SUB-202611-KK", report_month, "KK", "05_1_PM", "00010", "สมมติ ทดสอบสิบ", "", "ส่งพอร์ทัลแต่ไม่ส่งเมล", 1, "TRUE", "2026-11-22T10:10:00+07:00"],
        ["D11", "SUB-202611-KJP", report_month, "KJP", "05_1_PM", "00011", "สมมติ ทดสอบสิบเอ็ด", "", "จำนวนไม่ตรงกับไฟล์เมล", 1, "TRUE", "2026-11-22T10:20:00+07:00"],
    ]

    with open(details_csv_path, mode="w", encoding="utf-8-sig", newline="") as df:
        writer = csv.writer(df)
        writer.writerow(detail_headers)
        writer.writerows(detail_rows)

    # 4. Create Synthetic Intake Registry JSON
    intake_data = {
        "reportMonth": report_month,
        "branches": {
            "PK":  {"has_email_file": True,  "c04_interest_cnt": 1, "c05_1_pm_cnt": 1, "c05_2_pm_other_cnt": 1, "total_items": 3},
            "CB":  {"has_email_file": True,  "c04_interest_cnt": 0, "c05_1_pm_cnt": 1, "c05_2_pm_other_cnt": 1, "total_items": 2},
            "SK":  {"has_email_file": True,  "c04_interest_cnt": 0, "c05_1_pm_cnt": 1, "c05_2_pm_other_cnt": 0, "total_items": 1},
            "YST": {"has_email_file": True,  "c04_interest_cnt": 1, "c05_1_pm_cnt": 0, "c05_2_pm_other_cnt": 0, "total_items": 1},
            "NK":  {"has_email_file": True,  "c04_interest_cnt": 1, "c05_1_pm_cnt": 0, "c05_2_pm_other_cnt": 0, "total_items": 1},
            "CM":  {"has_email_file": True,  "c04_interest_cnt": 0, "c05_1_pm_cnt": 1, "c05_2_pm_other_cnt": 0, "total_items": 1},
            "SR":  {"has_email_file": False, "c04_interest_cnt": 0, "c05_1_pm_cnt": 0, "c05_2_pm_other_cnt": 0, "total_items": 0},
            "KK":  {"has_email_file": False, "c04_interest_cnt": 0, "c05_1_pm_cnt": 0, "c05_2_pm_other_cnt": 0, "total_items": 0},
            "KJP": {"has_email_file": True,  "c04_interest_cnt": 0, "c05_1_pm_cnt": 3, "c05_2_pm_other_cnt": 0, "total_items": 3},
            "NST": {"has_email_file": False, "c04_interest_cnt": 0, "c05_1_pm_cnt": 0, "c05_2_pm_other_cnt": 0, "total_items": 0},
        },
    }
    with open(intake_json_path, mode="w", encoding="utf-8") as inf:
        json.dump(intake_data, inf, ensure_ascii=False, indent=2)

    return master_path, summary_csv_path, details_csv_path, intake_json_path


# =============================================================================
# 6. CLI ENTRYPOINT
# =============================================================================

def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="CMS-2 3-Way Cross-Check Engine for CRD Branch Reporting Portal (10 FTC Centers)"
    )
    parser.add_argument("--portal-summary", type=str, help="Path to portal_summary_YYYY-MM.csv")
    parser.add_argument("--portal-details", type=str, help="Path to portal_details_YYYY-MM.csv")
    parser.add_argument(
        "--intake-registry",
        type=str,
        default=None,
        help="Optional path to Gmail intake registry CSV or JSON (from coord_01_gmail_intake.py)",
    )
    parser.add_argument(
        "--master-db",
        type=str,
        help="Path to local master workbook FTCPrg_TK_01*.xlsm (opened strictly Read-Only)",
    )
    parser.add_argument(
        "--report-month",
        type=str,
        default="2026-11",
        help="Reporting period in YYYY-MM format (default: 2026-11)",
    )
    parser.add_argument(
        "--out-dir",
        type=str,
        default=None,
        help="Output directory inside OneDrive\\CRD PROJECT\\AI_OUTPUT\\STAGING_WAIT_REVIEW\\",
    )
    parser.add_argument(
        "--synthetic",
        action="store_true",
        help="Run self-contained synthetic verification without touching real DB",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)
    report_month = str(args.report_month or "2026-11").strip()

    default_out = os.path.join(
        "OneDrive",
        "CRD PROJECT",
        "AI_OUTPUT",
        "STAGING_WAIT_REVIEW",
        f"CROSSCHECK_{report_month}",
    )
    out_dir_str = args.out_dir or default_out

    # Validate Write-Gate before reading or writing anything
    safe_out_dir = validate_write_gate(out_dir_str)

    if args.synthetic:
        synth_input_dir = safe_out_dir / "_synthetic_inputs"
        master_path, sum_path, det_path, intake_path = generate_synthetic_dataset(
            synth_input_dir, report_month=report_month
        )
    else:
        if not args.portal_summary or not args.portal_details or not args.master_db:
            parser.error(
                "--portal-summary, --portal-details, and --master-db are required unless --synthetic is specified."
            )
        master_path = Path(args.master_db)
        sum_path = Path(args.portal_summary)
        det_path = Path(args.portal_details)
        intake_path = Path(args.intake_registry) if args.intake_registry else None

    portal_summary = load_portal_summary_csv(sum_path)
    portal_details = load_portal_details_csv(det_path)
    intake_registry = load_intake_registry(intake_path) if intake_path else None
    contracts_by_mem_id, ref_bc_lookup_set = load_master_db_readonly(master_path)

    results = run_crosscheck_engine(
        portal_summary=portal_summary,
        portal_details=portal_details,
        contracts_by_mem_id=contracts_by_mem_id,
        ref_bc_lookup_set=ref_bc_lookup_set,
        report_month=report_month,
        intake_registry=intake_registry,
    )

    xlsx_path, json_path = write_crosscheck_outputs(results, safe_out_dir, report_month)

    print(f"[CMS-2 CROSSCHECK OK] Report Month: {report_month}")
    print(f"  Excel Report : {xlsx_path}")
    print(f"  Zero-PII JSON: {json_path}")
    print(f"  Flag Totals  : {json.dumps(results['zero_pii_summary']['flagTotals'], ensure_ascii=False)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
