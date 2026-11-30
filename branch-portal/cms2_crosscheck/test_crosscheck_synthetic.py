#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
===============================================================================
Full Synthetic Verification Suite — test_crosscheck_synthetic.py
CMS-2 Cross-Check Engine (coord_form_crosscheck.py)
===============================================================================
Verifies 100% of required flags, edge cases, data grain rules, and security gates:
  1. Write-Gate rejection tests (00_MASTER_SOURCE, CRD PROJECT\\2026, S:\\2026, etc.)
  2. 5-Digit Mem_ID text normalization & @ Excel cell formatting preservation
  3. Primary borrower filter (guarantor / co-borrower exclusion)
  4. Category 05_1_PM & 05_2_PM_OTHER flags:
     - MATCHED
     - GROUP_CONFLICT_MOVE_TO_PM_OTHER
     - GROUP_CONFLICT_CHECK_PM_ONLY
     - NAME_MISMATCH_CHECK_MEM_ID
     - KEY_NOT_FOUND_OR_CLOSED
     - Business rule stamp: "มีมติพ้น ≠ พ้นจริง (PENDING_ACTUAL_TERMINATION_CHECK)"
  5. Category 04_INTEREST flags:
     - MATCHED_SINGLE_CONTRACT
     - MULTI_CONTRACT_REVIEW
     - RATE_REF_MISMATCH (S_Data_Loan!I vs Ref!BC lookup)
  6. 3-Way Branch-Level Reconciliation across all 10 FTC Coordination Centers:
     - MATCHED, ZERO_CONFIRMED, MISSING_EMAIL_FILE, MISSING_PORTAL_FORM, COUNT_MISMATCH
  7. Zero-PII JSON output verification (0 member names or Mem_IDs in JSON summary)
"""

from __future__ import annotations

import json
import shutil
import tempfile
import unittest
from pathlib import Path

import openpyxl

from coord_form_crosscheck import (
    FTC_10_CENTERS,
    TERMINATION_RULE_REMINDER,
    generate_synthetic_dataset,
    load_intake_registry,
    load_master_db_readonly,
    load_portal_details_csv,
    load_portal_summary_csv,
    main,
    normalize_mem_id,
    normalize_thai_name,
    run_crosscheck_engine,
    validate_write_gate,
    write_crosscheck_outputs,
)


class TestCms2CrossCheckSynthetic(unittest.TestCase):
    def setUp(self) -> None:
        self.base_tmp = Path(tempfile.mkdtemp(prefix="cms2_test_"))
        self.staging_dir = (
            self.base_tmp
            / "OneDrive"
            / "CRD PROJECT"
            / "AI_OUTPUT"
            / "STAGING_WAIT_REVIEW"
            / "CROSSCHECK_2026-11"
        )

    def tearDown(self) -> None:
        if self.base_tmp.exists():
            shutil.rmtree(self.base_tmp)

    def test_01_write_gate_blocks_protected_directories(self) -> None:
        """Write-Gate must reject 00_MASTER_SOURCE, CRD PROJECT\\2026, S:\\2026, and non-staging paths."""
        forbidden_paths = [
            r"D:\COOP\VIEWREPORT\00_MASTER_SOURCE\OUT",
            r"C:\Users\Admin\OneDrive\CRD PROJECT\2026\CROSSCHECK",
            r"S:\2026\CRD_OUTPUT",
            r"D:\COOP\VIEWREPORT\STAGING_WAIT_REVIEW",
            r"C:\Temp\RandomFolderWithoutStagingMarker",
        ]
        for bad_path in forbidden_paths:
            with self.subTest(bad_path=bad_path):
                with self.assertRaises(PermissionError):
                    validate_write_gate(bad_path)

        # Valid staging path must pass
        valid_path = validate_write_gate(self.staging_dir)
        self.assertTrue("STAGING_WAIT_REVIEW" in str(valid_path))

    def test_02_key_and_thai_name_normalization(self) -> None:
        """Mem_ID must always normalize to a 5-digit string with leading zeros."""
        self.assertEqual(normalize_mem_id(1), "00001")
        self.assertEqual(normalize_mem_id("123"), "00123")
        self.assertEqual(normalize_mem_id("'00045"), "00045")
        self.assertEqual(normalize_mem_id("78.0"), "00078")

        self.assertEqual(
            normalize_thai_name("นางสาวสมมติ   ทดสอบสาม"),
            normalize_thai_name("น.ส. สมมติ ทดสอบสาม"),
        )
        self.assertEqual(
            normalize_thai_name("นายสมมติ ทดสอบหนึ่ง"),
            "สมมติ ทดสอบหนึ่ง",
        )

    def test_03_full_synthetic_end_to_end_all_flags_and_excel_formats(self) -> None:
        """Runs the complete synthetic pipeline and verifies every required flag and worksheet."""
        input_dir = self.staging_dir / "_inputs"
        master_path, sum_path, det_path, intake_path = generate_synthetic_dataset(
            input_dir, report_month="2026-11"
        )

        portal_summary = load_portal_summary_csv(sum_path)
        portal_details = load_portal_details_csv(det_path)
        intake_registry = load_intake_registry(intake_path)
        contracts_by_mem_id, ref_bc_lookup_set = load_master_db_readonly(master_path)

        # Verify guarantor contract LN689999 on Mem_ID 00001 was excluded
        mem_00001_contracts = contracts_by_mem_id.get("00001", [])
        self.assertEqual(len(mem_00001_contracts), 1)
        self.assertEqual(mem_00001_contracts[0]["NewLoanID"], "PM680001")

        results = run_crosscheck_engine(
            portal_summary=portal_summary,
            portal_details=portal_details,
            contracts_by_mem_id=contracts_by_mem_id,
            ref_bc_lookup_set=ref_bc_lookup_set,
            report_month="2026-11",
            intake_registry=intake_registry,
        )

        # 1. Check Category 05 Termination flags
        term_by_mem = {}
        for r in results["termination_rows"]:
            term_by_mem.setdefault(r["mem_id"], []).append(r)
            self.assertEqual(r["termination_rule_note"], TERMINATION_RULE_REMINDER)

        self.assertEqual(term_by_mem["00001"][0]["primary_flag"], "MATCHED")
        self.assertEqual(len(term_by_mem["00002"]), 2)  # 1 row = 1 contract (PM + Ordinary)
        self.assertEqual(term_by_mem["00002"][0]["primary_flag"], "MATCHED")
        self.assertEqual(
            term_by_mem["00004"][0]["primary_flag"],
            "GROUP_CONFLICT_MOVE_TO_PM_OTHER",
        )
        self.assertEqual(
            term_by_mem["00005"][0]["primary_flag"],
            "GROUP_CONFLICT_CHECK_PM_ONLY",
        )
        self.assertEqual(
            term_by_mem["00006"][0]["primary_flag"],
            "NAME_MISMATCH_CHECK_MEM_ID",
        )
        self.assertEqual(
            term_by_mem["00009"][0]["primary_flag"],
            "KEY_NOT_FOUND_OR_CLOSED",
        )

        # 2. Check Category 04 Interest flags
        int_by_mem = {}
        for r in results["interest_rows"]:
            int_by_mem.setdefault(r["mem_id"], []).append(r)

        self.assertEqual(int_by_mem["00003"][0]["primary_flag"], "MATCHED_SINGLE_CONTRACT")
        self.assertEqual(len(int_by_mem["00007"]), 2)  # Multi-contract expanded
        self.assertEqual(int_by_mem["00007"][0]["primary_flag"], "MULTI_CONTRACT_REVIEW")
        self.assertEqual(int_by_mem["00008"][0]["primary_flag"], "RATE_REF_MISMATCH")

        # 3. Check 3-Way Branch Reconciliation across all 10 centers
        branch_flags = {
            r["branch_code"]: r["reconciliation_flag"]
            for r in results["branch_3way_rows"]
        }
        self.assertEqual(len(branch_flags), 10)
        self.assertEqual(branch_flags["PK"], "MATCHED")
        self.assertEqual(branch_flags["SR"], "ZERO_CONFIRMED")
        self.assertEqual(branch_flags["KK"], "MISSING_EMAIL_FILE")
        self.assertEqual(branch_flags["KJP"], "COUNT_MISMATCH")
        self.assertEqual(branch_flags["NST"], "MISSING_PORTAL_FORM")

        # 4. Write outputs and inspect generated Excel & Zero-PII JSON
        xlsx_path, json_path = write_crosscheck_outputs(results, self.staging_dir, "2026-11")
        self.assertTrue(xlsx_path.exists())
        self.assertTrue(json_path.exists())

        wb_out = openpyxl.load_workbook(str(xlsx_path), data_only=False)
        try:
            self.assertEqual(
                wb_out.sheetnames,
                [
                    "01_Branch_3Way_Summary",
                    "02_Focus_05_Termination_Check",
                    "03_Focus_04_Interest_Check",
                    "04_All_Exceptions_Review",
                ],
            )
            ws2 = wb_out["02_Focus_05_Termination_Check"]
            mem_cell = ws2.cell(row=2, column=4)
            self.assertEqual(mem_cell.value, "00001")
            self.assertEqual(mem_cell.number_format, "@")
        finally:
            wb_out.close()

        # Verify Zero-PII JSON contains no member names or 5-digit member IDs
        raw_json_text = json_path.read_text(encoding="utf-8")
        parsed_json = json.loads(raw_json_text)
        self.assertTrue(parsed_json["zeroPiiGuaranteed"])
        self.assertNotIn("สมมติ", raw_json_text)
        self.assertNotIn("00001", raw_json_text)

    def test_04_cli_synthetic_flag_execution(self) -> None:
        """Verifies CLI main(['--synthetic', '--out-dir', ...]) returns exit code 0."""
        cli_out = self.staging_dir / "CLI_RUN"
        exit_code = main([
            "--synthetic",
            "--report-month",
            "2026-11",
            "--out-dir",
            str(cli_out),
        ])
        self.assertEqual(exit_code, 0)
        self.assertTrue((cli_out / "crosscheck_report_2026-11.xlsx").exists())
        self.assertTrue((cli_out / "crosscheck_summary_zero_pii_2026-11.json").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
