#!/usr/bin/env python3
"""
Mathematical consistency auditor for The Attribution Detective datasets.
Verifies every single cross-tab invariant, ratio, sum, and smoking-gun pin ID.
"""

from __future__ import annotations

import json
from pathlib import Path


def assert_close(a: float, b: float, tol: float = 0.05, msg: str = "") -> None:
    if abs(a - b) > tol:
        raise AssertionError(f"{msg}: expected {b}, got {a} (diff={abs(a - b)})")


def audit_bundle(bundle_path: Path) -> None:
    bundle = json.loads(bundle_path.read_text(encoding="utf-8"))
    root_ids = {r["id"] for r in bundle["root_causes"]}
    exec_ids = {e["id"] for e in bundle["executive_calls"]}

    assert len(bundle["cases"]) == 6, "Expected exactly 6 cases"

    for case in bundle["cases"]:
        cid = case["id"]
        sol = case["solution"]
        assert sol["root_cause"] in root_ids, f"{cid}: invalid root_cause"
        assert sol["executive_call"] in exec_ids, f"{cid}: invalid executive_call"

        all_row_ids = set()
        tables = {}
        for tab in case["tabs"]:
            tables[tab["table_name"]] = tab["rows"]
            assert 4 <= len(tab["rows"]) <= 20, f"{cid}.{tab['id']}: row count {len(tab['rows'])} out of game-friendly range"
            assert 5 <= len(tab["columns"]) <= 7, f"{cid}.{tab['id']}: column count {len(tab['columns'])} out of 5-7 range"
            for r in tab["rows"]:
                assert "_id" in r, f"{cid}.{tab['id']}: missing _id"
                assert r["_id"] not in all_row_ids, f"{cid}: duplicate _id {r['_id']}"
                all_row_ids.add(r["_id"])

        for gi, grp in enumerate(sol["evidence_groups"]):
            assert len(grp) >= 1, f"{cid}: empty evidence group {gi}"
            for rid in grp:
                assert rid in all_row_ids, f"{cid}: evidence _id {rid} not found in tabs"

    # Case-specific cross-tab mathematical assertions
    c1 = bundle["cases"][0]
    c1_tabs = {t["table_name"]: t["rows"] for t in c1["tabs"]}
    ad_post = [r for r in c1_tabs["ad_platform"] if r["date"] >= "2026-10-12"]
    ord_post = [r for r in c1_tabs["backend_orders"] if r["date"] >= "2026-10-12"]
    web_post = [r for r in c1_tabs["web_analytics"] if r["date"] >= "2026-10-12"]
    assert sum(r["reported_purchases"] for r in ad_post) == 420
    assert sum(r["unique_orders"] for r in ord_post) == 210
    assert sum(r["reported_revenue"] for r in ad_post) == 42000
    assert sum(r["gross_revenue"] for r in ord_post) == 21000
    assert_close(sum(r["reported_revenue"] for r in ad_post) / sum(r["spend"] for r in ad_post), 5.60, 0.01, "C1 ROAS")
    for a, w, o in zip(ad_post, web_post, ord_post):
        assert a["reported_purchases"] == w["pixel_purchase_fires"] == o["unique_orders"] * 2
        assert w["checkout_clicks"] + w["thankyou_pageviews"] == w["pixel_purchase_fires"]

    # Case 2 assertions
    c2 = bundle["cases"][1]
    c2_tabs = {t["table_name"]: t["rows"] for t in c2["tabs"]}
    w41_paid = next(r for r in c2_tabs["web_analytics"] if r["week"] == "2026-W41" and r["channel"] == "Paid Search")
    w42_paid = next(r for r in c2_tabs["web_analytics"] if r["week"] == "2026-W42" and r["channel"] == "Paid Search")
    w41_org = next(r for r in c2_tabs["web_analytics"] if r["week"] == "2026-W41" and r["channel"] == "Organic Search")
    w42_org = next(r for r in c2_tabs["web_analytics"] if r["week"] == "2026-W42" and r["channel"] == "Organic Search")
    assert w42_paid["revenue"] - w41_paid["revenue"] == 18000
    assert w42_org["revenue"] - w41_org["revenue"] == -17500
    w42_ad_spend = sum(r["spend"] for r in c2_tabs["ad_platform"] if r["week"] == "2026-W42")
    w42_ad_rev = sum(r["ad_revenue"] for r in c2_tabs["ad_platform"] if r["week"] == "2026-W42")
    assert w42_ad_rev == w42_paid["revenue"]
    assert_close(w42_ad_rev / w42_ad_spend, 9.01, 0.02, "C2 W42 ROAS")

    # Case 3 assertions
    c3 = bundle["cases"][2]
    c3_tabs = {t["table_name"]: t["rows"] for t in c3["tabs"]}
    ios_pre = [r for r in c3_tabs["web_analytics"] if r["device_browser"] == "iOS (Safari)" and r["date"] < "2026-11-03"]
    ios_post = [r for r in c3_tabs["web_analytics"] if r["device_browser"] == "iOS (Safari)" and r["date"] >= "2026-11-03"]
    desk_post = [r for r in c3_tabs["web_analytics"] if r["device_browser"] == "Desktop (Chrome/Safari)" and r["date"] >= "2026-11-03"]
    assert all(r["purchase_conv_pct"] == 3.1 for r in ios_pre)
    assert all(r["purchase_conv_pct"] == 0.1 for r in ios_post)
    assert all(r["purchase_conv_pct"] == 3.2 for r in desk_post)

    # Case 4 assertions
    c4 = bundle["cases"][3]
    c4_tabs = {t["table_name"]: t["rows"] for t in c4["tabs"]}
    disp_crm = [r for r in c4_tabs["backend_orders"] if r["placement"] == "Display_Audience_Net"]
    disp_web = [r for r in c4_tabs["web_analytics"] if r["placement"] == "Display_Audience_Net"]
    assert len(disp_crm) == 2 and all(r["sql_rate_pct"] < 0.3 for r in disp_crm)
    assert all(r["avg_time_sec"] == 2 for r in disp_web)

    # Case 5 assertions
    c5 = bundle["cases"][4]
    c5_tabs = {t["table_name"]: t["rows"] for t in c5["tabs"]}
    vta_rev = sum(r["attributed_revenue"] for r in c5_tabs["ad_platform"] if "View-Through" in r["attribution_type"])
    cta_rev = sum(r["attributed_revenue"] for r in c5_tabs["ad_platform"] if "Click-Through" in r["attribution_type"])
    assert vta_rev == 152000 and cta_rev == 8000
    assert_close(vta_rev / (vta_rev + cta_rev), 0.95, 0.001, "C5 VTA share")
    # Reconcile total monthly cohort revenue = $400,000
    assert sum(r["gross_revenue"] for r in c5_tabs["backend_orders"]) == 400000

    # Case 6 assertions
    c6 = bundle["cases"][5]
    c6_tabs = {t["table_name"]: t["rows"] for t in c6["tabs"]}
    ext_rev = sum(r["attributed_revenue"] for r in c6_tabs["ad_platform"] if r["partner_type"] == "Browser Extension")
    tot_aff_rev = sum(r["attributed_revenue"] for r in c6_tabs["ad_platform"])
    assert tot_aff_rev == 144000
    assert ext_rev == 126720
    assert_close(ext_rev / tot_aff_rev, 0.88, 0.001, "C6 Extension share")
    ord_ext = next(r for r in c6_tabs["backend_orders"] if "Coupon Extensions" in r["channel"])
    assert ord_ext["last_click_revenue"] == ext_rev

    print("ALL 6 CASES PASSED CROSS-TAB MATHEMATICAL CONSISTENCY AUDIT!")


if __name__ == "__main__":
    audit_bundle(Path(__file__).resolve().parent.parent / "data" / "all_cases.json")
