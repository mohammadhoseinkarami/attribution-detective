#!/usr/bin/env python3
"""
The Attribution Detective — Synthetic Data Generator (v2 Enhanced Edition)

Models clean baseline marketing & commerce telemetry (impressions, clicks,
sessions, orders, revenue) and applies explicit anomaly injection functions
for each of the 6 cases, paired with realistic red herrings, 3-way conflict
summary cards, two-tier forensic hints, and cross-tab SQL starter queries.
"""

from __future__ import annotations

import json
import random
from datetime import date, timedelta
from pathlib import Path
from typing import Any


ROOT_CAUSES = [
    {
        "id": "duplicate_pixel",
        "label": "Duplicate Conversion Pixel",
        "short": "Purchase event firing twice per unique order without event_id deduplication.",
    },
    {
        "id": "brand_cannibalization",
        "label": "Branded Search Cannibalization",
        "short": "Paid Search bidding on exact brand terms, paying for existing Organic demand.",
    },
    {
        "id": "mobile_checkout_break",
        "label": "Mobile Checkout Funnel Break",
        "short": "Frontend deploy broke checkout completion on a specific mobile viewport/browser.",
    },
    {
        "id": "bot_click_fraud",
        "label": "Bot Traffic / Click Fraud",
        "short": "Low-quality placements generating automated clicks and fake form submissions.",
    },
    {
        "id": "view_through_inflation",
        "label": "View-Through Attribution Inflation",
        "short": "Ad platform claiming credit for organic buyers exposed to unclicked banners.",
    },
    {
        "id": "affiliate_hijacking",
        "label": "Coupon Extension / Affiliate Hijacking",
        "short": "Browser extensions injecting affiliate cookies at checkout to steal last-click credit.",
    },
    {
        "id": "utm_stripping",
        "label": "Redirect UTM Parameter Stripping",
        "short": "Server redirect dropping UTM tags so paid traffic appears as Direct.",
    },
    {
        "id": "seasonal_demand_spike",
        "label": "Organic Seasonality / Viral Surge",
        "short": "Genuine external demand lift across all channels simultaneously.",
    },
    {
        "id": "inventory_stockout",
        "label": "Core SKU Stockout / Pricing Bug",
        "short": "Top-selling products out of stock causing site-wide conversion drop.",
    },
]

EXECUTIVE_CALLS = [
    {
        "id": "pause_budget_audit_gtm",
        "label": "Hold budget increase; audit Tag Manager & deduplicate purchase event_id",
    },
    {
        "id": "exclude_brand_negatives",
        "label": "Add exact-match brand negatives to Paid Search & split Brand vs. Non-Brand KPIs",
    },
    {
        "id": "hotfix_ios_checkout",
        "label": "Ship P0 hotfix to revert mobile checkout CSS; keep current ad spend running",
    },
    {
        "id": "block_audience_placements",
        "label": "Pause Audience Network placements, re-enable bot protection, and optimize for SQLs",
    },
    {
        "id": "reallocate_retargeting_geo",
        "label": "Cut display retargeting budget by 75% and switch to click-through + geo-lift measurement",
    },
    {
        "id": "strip_extension_affiliates",
        "label": "Exclude checkout-triggered coupon extensions from last-click payouts & audit commission rules",
    },
    {
        "id": "double_channel_budget",
        "label": "Approve the budget expansion immediately to capture the reported ROAS momentum",
    },
    {
        "id": "kill_channel_completely",
        "label": "Shut off the entire marketing channel immediately and cancel all active campaigns",
    },
]


def _round2(val: float) -> float:
    return round(val + 1e-12, 2)


# =============================================================================
# CASE 1 (INTRO): THE PHANTOM BOOM — Double-Fired Pixel
# =============================================================================
def build_case_01() -> dict[str, Any]:
    rng = random.Random(101)
    start = date(2026, 10, 8)
    anomaly_start = date(2026, 10, 12)  # 4 pre-days (Oct 8-11), 7 anomaly days (Oct 12-18)

    pre_orders = [29, 31, 30, 30]
    post_orders = [30, 29, 31, 30, 32, 28, 30]  # sum = 210 -> 2x pixel = 420
    all_orders = pre_orders + post_orders

    pre_spend = [1050, 1080, 1060, 1070]
    post_spend = [1070, 1060, 1090, 1070, 1100, 1040, 1070]  # sum = 7500 -> 42000/7500 = 5.60x
    all_spend = pre_spend + post_spend

    ad_rows = []
    web_rows = []
    order_rows = []

    def inject_pixel_duplication(day: date, true_orders: int) -> int:
        return true_orders * 2 if day >= anomaly_start else true_orders

    for i in range(11):
        d = start + timedelta(days=i)
        d_str = d.isoformat()
        is_post = d >= anomaly_start
        true_ord = all_orders[i]
        spend = all_spend[i]
        aov = 100.0
        true_rev = _round2(true_ord * aov)
        clicks = int(round(spend / rng.uniform(0.86, 0.92)))
        sessions = int(round(clicks * 0.94))
        checkout_clicks = true_ord
        thankyou_views = true_ord

        reported_purchases = inject_pixel_duplication(d, true_ord)
        reported_rev = _round2(reported_purchases * aov)
        reported_roas = _round2(reported_rev / spend)
        fires_per_order = _round2(reported_purchases / true_ord)

        ad_rows.append({
            "_id": f"c1_ad_{d_str}",
            "date": d_str,
            "campaign": "Meta_Prospecting_US",
            "spend": spend,
            "clicks": clicks,
            "reported_purchases": reported_purchases,
            "reported_revenue": reported_rev,
            "roas": reported_roas,
        })

        web_rows.append({
            "_id": f"c1_web_{d_str}",
            "date": d_str,
            "sessions": sessions,
            "checkout_clicks": checkout_clicks,
            "thankyou_pageviews": thankyou_views,
            "pixel_purchase_fires": reported_purchases,
            "fires_per_thankyou": fires_per_order,
        })

        order_rows.append({
            "_id": f"c1_ord_{d_str}",
            "date": d_str,
            "utm_source": "meta_ads",
            "unique_orders": true_ord,
            "gross_revenue": true_rev,
            "avg_order_value": aov,
            "settlement_lag_hrs": 2 if not is_post else 2,
        })

    changelog_rows = [
        {
            "_id": "c1_rel_415",
            "deploy_date": "2026-10-08",
            "release_id": "REL-415",
            "team": "Brand",
            "component": "Homepage Hero",
            "change_summary": "Swapped autumn roast hero banner image and added Espresso Bundle badge.",
            "risk_flag": "Low",
        },
        {
            "_id": "c1_rel_416",
            "deploy_date": "2026-10-10",
            "release_id": "REL-416",
            "team": "Lifecycle",
            "component": "Email Footer",
            "change_summary": "Updated support hours in transactional receipt emails.",
            "risk_flag": "Low",
        },
        {
            "_id": "c1_rel_417",
            "deploy_date": "2026-10-11",
            "release_id": "REL-417",
            "team": "Backend",
            "component": "Stripe Webhook",
            "change_summary": "Added idempotency retry logging for warehouse fulfillment sync (0 dropped payments).",
            "risk_flag": "Medium",
        },
        {
            "_id": "c1_rel_418",
            "deploy_date": "2026-10-12",
            "release_id": "REL-418",
            "team": "Growth Eng",
            "component": "GTM / Meta Pixel",
            "change_summary": "Added Meta Purchase trigger on Checkout Submit click; legacy Thank-You page trigger left active without event_id deduplication.",
            "risk_flag": "High",
        },
        {
            "_id": "c1_rel_419",
            "deploy_date": "2026-10-15",
            "release_id": "REL-419",
            "team": "Design",
            "component": "Product Cards",
            "change_summary": "Adjusted roast-level badge padding on collection pages.",
            "risk_flag": "Low",
        },
        {
            "_id": "c1_rel_420",
            "deploy_date": "2026-10-17",
            "release_id": "REL-420",
            "team": "Data",
            "component": "Looker Sync",
            "change_summary": "Scheduled hourly refresh for warehouse inventory table.",
            "risk_flag": "Low",
        },
    ]

    post_dates = [(anomaly_start + timedelta(days=k)).isoformat() for k in range(7)]
    group_a = [f"c1_ad_{d}" for d in post_dates] + [f"c1_web_{d}" for d in post_dates]
    group_b = [f"c1_ord_{d}" for d in post_dates] + ["c1_rel_418"]

    return {
        "id": "case_01",
        "number": 1,
        "difficulty": "Intro",
        "title": "The Phantom Boom",
        "company": "Northwind Roasters",
        "channel_focus": "Paid Social (Meta)",
        "budget_at_stake": 45000,
        "target_time_sec": 240,
        "surface_illusion": "Paid Social conversions doubled overnight after a site update.",
        "conflict_cards": [
            {"source": "Meta Ads Manager", "metric": "420 purchases · 5.60x ROAS", "tone": "warn", "note": "Claims $42,000 rev on Oct 12–18"},
            {"source": "Web Tag Telemetry", "metric": "2.00 pixel fires / order", "tone": "danger", "note": "Started exactly on Oct 12"},
            {"source": "Stripe Ledger (CFO)", "metric": "210 unique orders · $21k", "tone": "ok", "note": "Flat AOV ($100) & 2h lag"},
        ],
        "brief": {
            "channel_name": "#growth-exec",
            "platform": "Slack",
            "timestamp": "Oct 19, 2026 · 09:12 AM",
            "stakes": "$45,000/mo proposed Meta Ads budget increase",
            "messages": [
                {
                    "sender": "Maya Lin",
                    "role": "Head of Growth",
                    "avatar": "ML",
                    "time": "09:12 AM",
                    "text": "Meta Ads just smashed every record! Reported purchases doubled from ~30/day to 60/day (420 purchases this week, 5.6x ROAS!) right after our Oct 12 checkout refresh. I need CFO sign-off by 2 PM to double next month's Meta budget (+$45k).",
                },
                {
                    "sender": "David Chen",
                    "role": "CFO",
                    "avatar": "DC",
                    "time": "09:15 AM",
                    "text": "Hold on. I'm staring at our Stripe ledger for Oct 12–18. Paid Social settled exactly 210 orders ($21,000) — completely flat vs. last week. How can Meta claim 420 purchases when our bank account didn't move?",
                },
                {
                    "sender": "Maya Lin",
                    "role": "Head of Growth",
                    "avatar": "ML",
                    "time": "09:17 AM",
                    "text": "Maybe that Oct 11 Stripe webhook deploy delayed settlements, or our new Espresso Bundle boosted order size? Attribution team — check the logs before we lock budget!",
                },
            ],
        },
        "tabs": [
            {
                "id": "ad_platform",
                "label": "Ad Platform (Meta)",
                "table_name": "ad_platform",
                "description": "Daily Meta Ads Manager spend, clicks, and pixel-attributed purchases.",
                "filter_col": None,
                "chart": {
                    "type": "dual_line",
                    "title": "Meta Reported Purchases vs. True Stripe Orders (Daily)",
                    "x_key": "date",
                    "series": [
                        {"label": "Meta Reported Purchases", "table": "ad_platform", "y_key": "reported_purchases", "color": "var(--chart-1)"},
                        {"label": "Stripe Unique Orders", "table": "backend_orders", "y_key": "unique_orders", "color": "var(--chart-2)"},
                    ],
                    "highlight_x": "2026-10-12",
                    "highlight_label": "Oct 12 Deploy",
                },
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "campaign", "label": "Campaign", "type": "text"},
                    {"key": "spend", "label": "Spend", "type": "currency"},
                    {"key": "clicks", "label": "Clicks", "type": "number"},
                    {"key": "reported_purchases", "label": "Reported Purchases", "type": "number"},
                    {"key": "reported_revenue", "label": "Reported Rev", "type": "currency"},
                    {"key": "roas", "label": "ROAS", "type": "roas"},
                ],
                "rows": ad_rows,
            },
            {
                "id": "web_analytics",
                "label": "Web Analytics",
                "table_name": "web_analytics",
                "description": "On-site checkout clicks, thank-you pageviews, and Meta Pixel purchase event counts.",
                "filter_col": None,
                "chart": {
                    "type": "dual_line",
                    "title": "Pixel Purchase Fires vs. Thank-You Pageviews",
                    "x_key": "date",
                    "series": [
                        {"label": "Pixel Purchase Fires", "table": "web_analytics", "y_key": "pixel_purchase_fires", "color": "var(--chart-1)"},
                        {"label": "Thank-You Pageviews", "table": "web_analytics", "y_key": "thankyou_pageviews", "color": "var(--chart-3)"},
                    ],
                    "highlight_x": "2026-10-12",
                    "highlight_label": "2.0x Ratio",
                },
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "sessions", "label": "Sessions", "type": "number"},
                    {"key": "checkout_clicks", "label": "Checkout Clicks", "type": "number"},
                    {"key": "thankyou_pageviews", "label": "Thank-You Views", "type": "number"},
                    {"key": "pixel_purchase_fires", "label": "Pixel Fires", "type": "number"},
                    {"key": "fires_per_thankyou", "label": "Fires / Order", "type": "roas"},
                ],
                "rows": web_rows,
            },
            {
                "id": "backend_orders",
                "label": "Stripe Orders",
                "table_name": "backend_orders",
                "description": "Deduplicated backend payment ledger reconciled to Stripe settlements.",
                "filter_col": None,
                "chart": {
                    "type": "bar",
                    "title": "Daily Settled Stripe Revenue ($)",
                    "x_key": "date",
                    "y_key": "gross_revenue",
                    "color": "var(--chart-2)",
                },
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "utm_source", "label": "UTM Source", "type": "text"},
                    {"key": "unique_orders", "label": "Unique Orders", "type": "number"},
                    {"key": "gross_revenue", "label": "Gross Revenue", "type": "currency"},
                    {"key": "avg_order_value", "label": "AOV", "type": "currency"},
                    {"key": "settlement_lag_hrs", "label": "Lag (hrs)", "type": "number"},
                ],
                "rows": order_rows,
            },
            {
                "id": "release_changelog",
                "label": "Release Changelog",
                "table_name": "release_changelog",
                "description": "Production site, GTM tag manager, and backend webhook deployments.",
                "filter_col": "team",
                "chart": None,
                "columns": [
                    {"key": "deploy_date", "label": "Deploy Date", "type": "text"},
                    {"key": "release_id", "label": "Release", "type": "code"},
                    {"key": "team", "label": "Team", "type": "text"},
                    {"key": "component", "label": "Component", "type": "text"},
                    {"key": "change_summary", "label": "Change Summary", "type": "text"},
                    {"key": "risk_flag", "label": "Risk", "type": "badge"},
                ],
                "rows": changelog_rows,
            },
        ],
        "sql_starter_queries": [
            {
                "label": "Join Meta Ads vs. Stripe Orders",
                "sql": "SELECT a.date, a.reported_purchases, b.unique_orders, (a.reported_purchases - b.unique_orders) AS phantom_orders, a.roas AS reported_roas\nFROM ad_platform a\nJOIN backend_orders b ON a.date = b.date\nORDER BY a.date;",
            },
            {
                "label": "Pixel Fires vs. Checkout + Thank-You",
                "sql": "SELECT date, checkout_clicks, thankyou_pageviews, pixel_purchase_fires, (checkout_clicks + thankyou_pageviews) AS expected_if_double\nFROM web_analytics\nWHERE date >= '2026-10-12';",
            },
            {
                "label": "Inspect Oct 11–12 Deploys",
                "sql": "SELECT deploy_date, release_id, component, risk_flag, change_summary\nFROM release_changelog\nWHERE deploy_date >= '2026-10-11' AND deploy_date <= '2026-10-12';",
            },
        ],
        "solution": {
            "root_cause": "duplicate_pixel",
            "executive_call": "pause_budget_audit_gtm",
            "evidence_groups": [group_a, group_b],
            "nudge_hint": "Compare Meta's daily reported purchases against Stripe's unique orders starting Oct 12 — notice the exact 2:1 ratio and check what shipped that day.",
            "evidence_hint": "Pin 1 row showing the 2x pixel/ad inflation on or after Oct 12 AND 1 row proving ground truth (Stripe unique orders on/after Oct 12 or Release REL-418).",
            "post_mortem": {
                "claimed_metric_label": "Meta Reported Revenue (Oct 12–18)",
                "claimed_value": 42000,
                "true_metric_label": "Actual Stripe Revenue (Oct 12–18)",
                "true_value": 21000,
                "misattributed_label": "Phantom Duplicate Revenue",
                "misattributed_value": 21000,
                "true_roas": "2.80x true ROAS (vs. 5.60x reported)",
                "breakdown": [
                    "On October 12, Growth Eng shipped REL-418 adding a Meta Purchase trigger on Checkout Submit while leaving the legacy Thank-You page trigger active without a shared event_id.",
                    "Every single completed order fired two purchase events (420 reported vs. 210 settled in Stripe), artificially doubling ROAS from 2.8x to 5.6x overnight—while AOV ($100) and settlement lag (2h) proved Maya's bundle & webhook theories wrong.",
                    "In real companies, duplicate pixels are the #1 cause of fake ROAS surges after Tag Manager migrations—always reconcile ad-platform conversions against deduplicated backend order IDs before scaling spend.",
                ],
            },
        },
    }


# =============================================================================
# CASE 2 (EASY): THE GOOGLE ADS MIRACLE — Branded Search Cannibalization
# =============================================================================
def build_case_02() -> dict[str, Any]:
    weeks = ["2026-W40", "2026-W41", "2026-W42", "2026-W43", "2026-W44"]
    anomaly_weeks = {"2026-W42", "2026-W43", "2026-W44"}

    ad_rows = []
    web_rows = []
    order_rows = []

    def inject_brand_cannibalization(wk: str) -> dict[str, Any]:
        # Clean baseline weekly demand: Non-Brand ($2,600 -> $6,500, 2.50x) + Shopping red herring ($1,000 -> $2,500, 2.50x)
        # Wait: let's keep Paid Search total = $6,500 in W40-W41 and $24,500 in W42-W44 so exact delta is +$18,000!
        if wk not in anomaly_weeks:
            return {
                "campaigns": [
                    {"slug": "nonbrand", "campaign_type": "Non-Brand Search", "spend": 1800, "clicks": 900, "ad_revenue": 4500},
                    {"slug": "shopping", "campaign_type": "Google Shopping (PLA)", "spend": 800, "clicks": 400, "ad_revenue": 2000},
                ],
                "paid_rev": 6500,
                "organic_rev": 31000,
                "other_rev": 12000,
                "brand_orders": 207,
                "seo_brand_rank": "#1",
            }
        # W42+: Agency moves $600 from Non-Brand + adds $120 into Brand Exact [Kova] -> total spend $2,720 (+$120), rev $24,500 (+$18,000, 9.01x ROAS!)
        # Organic drops $31,000 -> $13,500 (-$17,500) on the exact same week while SEO rank stays #1!
        return {
            "campaigns": [
                {"slug": "nonbrand", "campaign_type": "Non-Brand Search", "spend": 1200, "clicks": 600, "ad_revenue": 3000},
                {"slug": "shopping", "campaign_type": "Google Shopping (PLA)", "spend": 800, "clicks": 400, "ad_revenue": 2000},
                {"slug": "brand", "campaign_type": "Brand Exact [Kova]", "spend": 720, "clicks": 2400, "ad_revenue": 19500},
            ],
            "paid_rev": 24500,
            "organic_rev": 13500,
            "other_rev": 12000,
            "brand_orders": 210,
            "seo_brand_rank": "#1",
        }

    for wk in weeks:
        state = inject_brand_cannibalization(wk)
        for camp in state["campaigns"]:
            ad_rows.append({
                "_id": f"c2_ad_{wk}_{camp['slug']}",
                "week": wk,
                "campaign_type": camp["campaign_type"],
                "spend": camp["spend"],
                "clicks": camp["clicks"],
                "cpc": _round2(camp["spend"] / camp["clicks"]),
                "ad_revenue": camp["ad_revenue"],
                "roas": _round2(camp["ad_revenue"] / camp["spend"]),
            })

        total_rev = state["paid_rev"] + state["organic_rev"] + state["other_rev"]
        paid_sessions = sum(c["clicks"] for c in state["campaigns"])
        org_sessions = int(round(state["organic_rev"] / 4.2))
        other_sessions = 2850

        for ch_slug, ch_name, sess, rev in [
            ("paid", "Paid Search", paid_sessions, state["paid_rev"]),
            ("organic", "Organic Search", org_sessions, state["organic_rev"]),
            ("direct", "Direct & Email", other_sessions, state["other_rev"]),
        ]:
            orders_est = round(rev / 150)
            web_rows.append({
                "_id": f"c2_web_{wk}_{ch_slug}",
                "week": wk,
                "channel": ch_name,
                "sessions": sess,
                "conv_rate_pct": _round2((orders_est / sess) * 100),
                "revenue": rev,
                "share_of_total_pct": _round2((rev / total_rev) * 100),
            })

        total_orders = round(total_rev / 150)
        order_rows.append({
            "_id": f"c2_ord_{wk}",
            "week": wk,
            "total_orders": total_orders,
            "total_revenue": total_rev,
            "paid_plus_organic_rev": state["paid_rev"] + state["organic_rev"],
            "brand_query_orders": state["brand_orders"],
            "seo_brand_rank": state["seo_brand_rank"],
        })

    changelog_rows = [
        {
            "_id": "c2_chg_201",
            "date": "2026-09-21",
            "change_id": "CHG-201",
            "actor": "Kova Merch",
            "platform": "Storefront",
            "change_summary": "Added Walnut finish photos to standing desk PDP.",
            "impact_scope": "Sitewide",
        },
        {
            "_id": "c2_chg_202",
            "date": "2026-10-02",
            "change_id": "CHG-202",
            "actor": "Apex Agency",
            "platform": "Google Ads",
            "change_summary": "Paused 4 low-CTR generic desk ad groups; Google Shopping untouched.",
            "impact_scope": "Non-Brand",
        },
        {
            "_id": "c2_chg_203",
            "date": "2026-10-08",
            "change_id": "CHG-203",
            "actor": "SEO Team",
            "platform": "CMS",
            "change_summary": "Refreshed blog meta descriptions; Search Console confirms brand rank held #1 with zero indexing errors.",
            "impact_scope": "Organic",
        },
        {
            "_id": "c2_chg_204",
            "date": "2026-10-12",
            "change_id": "CHG-204",
            "actor": "Apex Agency",
            "platform": "Google Ads",
            "change_summary": "W42 Restructure: Added exact-match keywords [kova], [kova desk], [kova ergonomics] under new Brand Exact campaign.",
            "impact_scope": "Paid Search",
        },
        {
            "_id": "c2_chg_205",
            "date": "2026-10-20",
            "change_id": "CHG-205",
            "actor": "Lifecycle",
            "platform": "Klaviyo",
            "change_summary": "Routine monthly ergonomic newsletter sent to existing list.",
            "impact_scope": "Email",
        },
    ]

    group_a = [f"c2_ad_{w}_brand" for w in anomaly_weeks] + [f"c2_web_{w}_paid" for w in anomaly_weeks]
    group_b = [f"c2_web_{w}_organic" for w in anomaly_weeks] + ["c2_chg_204"] + [f"c2_ord_{w}" for w in anomaly_weeks]

    return {
        "id": "case_02",
        "number": 2,
        "difficulty": "Easy",
        "title": "The Google Ads Miracle",
        "company": "Kova Ergonomics",
        "channel_focus": "Paid vs. Organic Search",
        "budget_at_stake": 32000,
        "target_time_sec": 300,
        "surface_illusion": "Search ROAS jumped from 2.5x to 9.0x with almost zero extra spend.",
        "conflict_cards": [
            {"source": "Google Ads (Agency)", "metric": "9.01x ROAS · +$18k/wk", "tone": "warn", "note": "Brand Exact [Kova] added W42"},
            {"source": "GA4 Organic Search", "metric": "-$17,500/wk drop in W42", "tone": "danger", "note": "Exact mirror image while rank #1"},
            {"source": "Shopify Store Total", "metric": "+$500/wk net total lift", "tone": "ok", "note": "Paid+Organic sum barely moved"},
        ],
        "brief": {
            "channel_name": "Inbox · Q4 Search Review",
            "platform": "Email",
            "timestamp": "Nov 02, 2026 · 10:04 AM",
            "stakes": "$32,000/mo Paid Search expansion + agency bonus",
            "messages": [
                {
                    "sender": "Blake Vance",
                    "role": "Apex Performance Agency",
                    "avatar": "BV",
                    "time": "10:04 AM",
                    "text": "Thrilled to share our W42–W44 results! After restructuring Google Ads, Paid Search ROAS exploded from 2.5x to 9.0x on basically flat spend (+$18,000/wk in attributed revenue). We recommend unlocking $32,000/mo in additional Search budget immediately.",
                },
                {
                    "sender": "Elena Rostova",
                    "role": "VP of Marketing",
                    "avatar": "ER",
                    "time": "10:19 AM",
                    "text": "Before I approve a $32k/mo budget bump, something feels off. Total company revenue barely budged (+$500/wk). Blake suggested SEO broke Organic traffic — can you check if Organic really broke or if Google Ads is stealing our own traffic?",
                },
            ],
        },
        "tabs": [
            {
                "id": "ad_platform",
                "label": "Google Ads",
                "table_name": "ad_platform",
                "description": "Weekly Paid Search campaign spend, clicks, CPC, revenue, and ROAS (filter by campaign!).",
                "filter_col": "campaign_type",
                "chart": {
                    "type": "dual_line",
                    "title": "Weekly Revenue: Paid Search vs. Organic Search ($)",
                    "x_key": "week",
                    "series": [
                        {"label": "Paid Search Revenue", "table": "web_analytics", "filter": {"channel": "Paid Search"}, "y_key": "revenue", "color": "var(--chart-1)"},
                        {"label": "Organic Search Revenue", "table": "web_analytics", "filter": {"channel": "Organic Search"}, "y_key": "revenue", "color": "var(--chart-2)"},
                    ],
                    "highlight_x": "2026-W42",
                    "highlight_label": "W42 Agency Change",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "campaign_type", "label": "Campaign", "type": "text"},
                    {"key": "spend", "label": "Spend", "type": "currency"},
                    {"key": "clicks", "label": "Clicks", "type": "number"},
                    {"key": "cpc", "label": "CPC", "type": "currency"},
                    {"key": "ad_revenue", "label": "Ad Revenue", "type": "currency"},
                    {"key": "roas", "label": "ROAS", "type": "roas"},
                ],
                "rows": ad_rows,
            },
            {
                "id": "web_analytics",
                "label": "Channel Breakdown",
                "table_name": "web_analytics",
                "description": "GA4 revenue and session share across Paid Search, Organic Search, and Direct/Email.",
                "filter_col": "channel",
                "chart": {
                    "type": "dual_line",
                    "title": "Channel Share of Total Revenue (%)",
                    "x_key": "week",
                    "series": [
                        {"label": "Paid Search %", "table": "web_analytics", "filter": {"channel": "Paid Search"}, "y_key": "share_of_total_pct", "color": "var(--chart-1)"},
                        {"label": "Organic Search %", "table": "web_analytics", "filter": {"channel": "Organic Search"}, "y_key": "share_of_total_pct", "color": "var(--chart-2)"},
                    ],
                    "highlight_x": "2026-W42",
                    "highlight_label": "Mirror-Image Shift",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "channel", "label": "Channel", "type": "text"},
                    {"key": "sessions", "label": "Sessions", "type": "number"},
                    {"key": "conv_rate_pct", "label": "Conv Rate", "type": "percent"},
                    {"key": "revenue", "label": "Revenue", "type": "currency"},
                    {"key": "share_of_total_pct", "label": "Rev Share", "type": "percent"},
                ],
                "rows": web_rows,
            },
            {
                "id": "backend_orders",
                "label": "Total Store Orders",
                "table_name": "backend_orders",
                "description": "Company-wide Shopify order totals, combined Search revenue, and Organic brand rank.",
                "filter_col": None,
                "chart": {
                    "type": "bar",
                    "title": "Total Weekly Store Revenue ($)",
                    "x_key": "week",
                    "y_key": "total_revenue",
                    "color": "var(--chart-3)",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "total_orders", "label": "Total Orders", "type": "number"},
                    {"key": "total_revenue", "label": "Total Revenue", "type": "currency"},
                    {"key": "paid_plus_organic_rev", "label": "Paid+Organic Sum", "type": "currency"},
                    {"key": "brand_query_orders", "label": "Brand Query Orders", "type": "number"},
                    {"key": "seo_brand_rank", "label": "SEO Rank", "type": "badge"},
                ],
                "rows": order_rows,
            },
            {
                "id": "release_changelog",
                "label": "Agency Change Log",
                "table_name": "release_changelog",
                "description": "Account edits across Google Ads, CMS, and Storefront.",
                "filter_col": "actor",
                "chart": None,
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "change_id", "label": "ID", "type": "code"},
                    {"key": "actor", "label": "Actor", "type": "text"},
                    {"key": "platform", "label": "Platform", "type": "text"},
                    {"key": "change_summary", "label": "Change Summary", "type": "text"},
                    {"key": "impact_scope", "label": "Scope", "type": "badge"},
                ],
                "rows": changelog_rows,
            },
        ],
        "sql_starter_queries": [
            {
                "label": "Paid vs. Organic Revenue Side-by-Side",
                "sql": "SELECT p.week, p.revenue AS paid_rev, o.revenue AS organic_rev, (p.revenue + o.revenue) AS combined_search\nFROM web_analytics p\nJOIN web_analytics o ON p.week = o.week\nWHERE p.channel = 'Paid Search' AND o.channel = 'Organic Search'\nORDER BY p.week;",
            },
            {
                "label": "Compare Campaign ROAS & CPC in W42+",
                "sql": "SELECT week, campaign_type, spend, cpc, ad_revenue, roas\nFROM ad_platform\nWHERE week >= '2026-W41'\nORDER BY week, roas DESC;",
            },
            {
                "label": "Check Agency & SEO Changes",
                "sql": "SELECT date, change_id, actor, platform, change_summary\nFROM release_changelog\nORDER BY date;",
            },
        ],
        "solution": {
            "root_cause": "brand_cannibalization",
            "executive_call": "exclude_brand_negatives",
            "evidence_groups": [group_a, group_b],
            "nudge_hint": "Look at W42: a brand-new $0.30 CPC campaign appeared in Google Ads on the exact week Organic Search fell by $17,500—while SEO rank stayed #1.",
            "evidence_hint": "Pin 1 row showing the W42+ Brand Exact Paid Search surge AND 1 row proving Organic cannibalization (Organic Search drop in W42+, flat Total Store Revenue, or CHG-204).",
            "post_mortem": {
                "claimed_metric_label": "Agency Claimed Weekly Lift",
                "claimed_value": 18000,
                "true_metric_label": "True Net Incremental Weekly Lift",
                "true_value": 500,
                "misattributed_label": "Cannibalized Organic Revenue / Wk",
                "misattributed_value": 17500,
                "true_roas": "0.69x incremental ROAS on Brand spend (Non-Brand stayed flat at 2.50x)",
                "breakdown": [
                    "In W42, Apex Agency quietly added exact-match brand keywords ([kova], [kova desk]) at $0.30 CPC where Kova already ranked #1 organically—while Non-Brand Search and Shopping stayed flat at 2.50x ROAS.",
                    "Paid Search revenue surged +$18,000/wk while Organic Search fell -$17,500/wk on the exact same week—yielding just $500/wk in real net lift while paying $720/wk for clicks Kova used to get free.",
                    "Agencies love blending Brand and Non-Brand Search because cheap branded clicks mask flat prospecting performance; always isolate Brand keywords and track combined Paid + Organic revenue.",
                ],
            },
        },
    }


# =============================================================================
# CASE 3 (MEDIUM): THE SILENT MOBILE CRASH — Technical Funnel Break
# =============================================================================
def build_case_03() -> dict[str, Any]:
    start = date(2026, 11, 1)
    deploy_day = date(2026, 11, 3)  # Tuesday, Nov 3, 2026

    ad_rows = []
    web_rows = []
    order_rows = []

    def inject_mobile_checkout_bug(day: date, segment: str) -> dict[str, Any]:
        is_post = day >= deploy_day
        if segment == "Desktop (Chrome/Safari)":
            sessions = 1100 if not is_post else 1250
            atc = 10.4
            chk = 5.8
            cvr = 3.2
            js_err = 0.1
        elif segment == "Android (Chrome)":
            sessions = 800 if not is_post else 920
            atc = 9.8
            chk = 5.2
            cvr = 2.4
            js_err = 0.2
        else:  # iOS (Safari)
            sessions = 1800 if not is_post else 2050
            atc = 11.4
            chk = 6.2
            cvr = 3.1 if not is_post else 0.1
            js_err = 0.1  # Brilliant red herring: ZERO JS error spike because CSS overlapped the button!

        orders = max(1, int(round(sessions * (cvr / 100.0))))
        aov = 75.0
        rev = _round2(orders * aov)
        checkout_starts = int(round(sessions * (chk / 100.0)))
        abandoned = max(0, checkout_starts - orders)
        return {
            "sessions": sessions,
            "atc_pct": atc,
            "chk_pct": chk,
            "cvr_pct": cvr,
            "js_err_pct": js_err,
            "orders": orders,
            "revenue": rev,
            "abandoned": abandoned,
        }

    for i in range(5):
        d = start + timedelta(days=i)
        d_str = d.isoformat()
        is_post = d >= deploy_day
        for dev, base_imp in [("Mobile", 165000), ("Desktop", 70000)]:
            ctr = 1.60 if not is_post else 2.00  # +25%
            cpc = 1.10 if not is_post else 0.90  # -18.2%
            clicks = int(round(base_imp * (ctr / 100.0)))
            spend = _round2(clicks * cpc)
            ad_rows.append({
                "_id": f"c3_ad_{d_str}_{dev.lower()}",
                "date": d_str,
                "device": dev,
                "impressions": base_imp,
                "ctr_pct": ctr,
                "cpc": cpc,
                "clicks": clicks,
                "spend": spend,
            })

        for seg_slug, seg_name in [
            ("desktop", "Desktop (Chrome/Safari)"),
            ("android", "Android (Chrome)"),
            ("ios", "iOS (Safari)"),
        ]:
            st = inject_mobile_checkout_bug(d, seg_name)
            web_rows.append({
                "_id": f"c3_web_{d_str}_{seg_slug}",
                "date": d_str,
                "device_browser": seg_name,
                "sessions": st["sessions"],
                "add_to_cart_pct": st["atc_pct"],
                "checkout_start_pct": st["chk_pct"],
                "purchase_conv_pct": st["cvr_pct"],
            })
            order_rows.append({
                "_id": f"c3_ord_{d_str}_{seg_slug}",
                "date": d_str,
                "device_browser": seg_name,
                "orders": st["orders"],
                "revenue": st["revenue"],
                "abandoned_checkouts": st["abandoned"],
                "js_error_pct": st["js_err_pct"],
            })

    changelog_rows = [
        {
            "_id": "c3_rel_889",
            "deploy_date": "2026-11-01",
            "release_id": "REL-889",
            "team": "Payments",
            "component": "Stripe SDK",
            "change_summary": "Rotated webhook signing secret; zero payment API errors observed.",
            "status": "Verified",
        },
        {
            "_id": "c3_rel_890",
            "deploy_date": "2026-11-02",
            "release_id": "REL-890",
            "team": "Creative Ops",
            "component": "Ad Creative",
            "change_summary": "Pre-loaded Winter Hydration video creatives for Nov 3 launch across Mobile & Desktop.",
            "status": "Verified",
        },
        {
            "_id": "c3_rel_892",
            "deploy_date": "2026-11-03",
            "release_id": "REL-892",
            "team": "Web Frontend",
            "component": "Checkout CSS",
            "change_summary": "Deployed sticky bottom Holiday Promo banner (z-index: 9999) on viewports < 430px; untested on iOS Safari safe-area.",
            "status": "Unverified",
        },
        {
            "_id": "c3_rel_893",
            "deploy_date": "2026-11-04",
            "release_id": "REL-893",
            "team": "Fulfillment",
            "component": "Shipping Calc",
            "change_summary": "Updated USPS Ground holiday delivery estimate badge text.",
            "status": "Verified",
        },
        {
            "_id": "c3_rel_894",
            "deploy_date": "2026-11-05",
            "release_id": "REL-894",
            "team": "Data",
            "component": "GA4 Events",
            "change_summary": "Added scroll_75 custom event on blog articles.",
            "status": "Verified",
        },
    ]

    post_dates = ["2026-11-03", "2026-11-04", "2026-11-05"]
    group_a = [f"c3_web_{d}_ios" for d in post_dates] + [f"c3_ord_{d}_ios" for d in post_dates]
    group_b = ["c3_rel_892"] + [f"c3_web_{d}_desktop" for d in post_dates] + [f"c3_ord_{d}_desktop" for d in post_dates]

    return {
        "id": "case_03",
        "number": 3,
        "difficulty": "Medium",
        "title": "The Silent Mobile Crash",
        "company": "Luma Skincare",
        "channel_focus": "Cross-Device Conversion Funnel",
        "budget_at_stake": 60000,
        "target_time_sec": 360,
        "surface_illusion": "CTR rose 25% and CPC dropped 18%, yet total revenue fell 35%.",
        "conflict_cards": [
            {"source": "Paid Media Ads", "metric": "+25% CTR · -18% CPC", "tone": "ok", "note": "Both Mobile & Desktop improved"},
            {"source": "iOS Safari Funnel", "metric": "6.2% Start → 0.1% Buy", "tone": "danger", "note": "Desktop (3.2%) & Android (2.4%) normal"},
            {"source": "Monitoring Alerts", "metric": "0.1% JS errors (Silent!)", "tone": "warn", "note": "No crash logs — inspect CSS deploys"},
        ],
        "brief": {
            "channel_name": "#revenue-alert",
            "platform": "Slack",
            "timestamp": "Nov 06, 2026 · 08:40 AM",
            "stakes": "$60,000/mo ad spend cut & creative teardown",
            "messages": [
                {
                    "sender": "Marcus Vance",
                    "role": "CMO",
                    "avatar": "MV",
                    "time": "08:40 AM",
                    "text": "Our daily revenue crashed ~35% right after Tuesday's new ad launch (Nov 3)! Yet Meta/TikTok dashboards look amazing — CTR jumped 25% and CPC dropped 18%. Engineering says Sentry shows zero JS errors, so these new ads must be clickbait. I'm killing the campaign ($60k/mo) at noon.",
                },
                {
                    "sender": "Priya Nair",
                    "role": "Analytics Lead",
                    "avatar": "PN",
                    "time": "08:44 AM",
                    "text": "Wait! Before you blame the ad creative, check whether conversion fell across every device or silently broke between Checkout Start and Purchase on one browser.",
                },
            ],
        },
        "tabs": [
            {
                "id": "ad_platform",
                "label": "Ad Platform",
                "table_name": "ad_platform",
                "description": "Daily paid media CTR, CPC, clicks, and spend split by Mobile vs. Desktop.",
                "filter_col": "device",
                "chart": {
                    "type": "dual_line",
                    "title": "Purchase Conversion Rate by Device (%)",
                    "x_key": "date",
                    "series": [
                        {"label": "Desktop (Chrome/Safari)", "table": "web_analytics", "filter": {"device_browser": "Desktop (Chrome/Safari)"}, "y_key": "purchase_conv_pct", "color": "var(--chart-2)"},
                        {"label": "Android (Chrome)", "table": "web_analytics", "filter": {"device_browser": "Android (Chrome)"}, "y_key": "purchase_conv_pct", "color": "var(--chart-3)"},
                        {"label": "iOS (Safari)", "table": "web_analytics", "filter": {"device_browser": "iOS (Safari)"}, "y_key": "purchase_conv_pct", "color": "var(--chart-1)"},
                    ],
                    "highlight_x": "2026-11-03",
                    "highlight_label": "Tue Nov 3 Deploy",
                },
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "device", "label": "Device", "type": "text"},
                    {"key": "impressions", "label": "Impressions", "type": "number"},
                    {"key": "ctr_pct", "label": "CTR", "type": "percent"},
                    {"key": "cpc", "label": "CPC", "type": "currency"},
                    {"key": "clicks", "label": "Clicks", "type": "number"},
                    {"key": "spend", "label": "Spend", "type": "currency"},
                ],
                "rows": ad_rows,
            },
            {
                "id": "web_analytics",
                "label": "Funnel by Device",
                "table_name": "web_analytics",
                "description": "Step-by-step e-commerce funnel rates by device and browser (Nov 1–5).",
                "filter_col": "device_browser",
                "chart": {
                    "type": "dual_line",
                    "title": "iOS Safari: Checkout Start % vs. Purchase Conv %",
                    "x_key": "date",
                    "series": [
                        {"label": "iOS Checkout Start %", "table": "web_analytics", "filter": {"device_browser": "iOS (Safari)"}, "y_key": "checkout_start_pct", "color": "var(--chart-4)"},
                        {"label": "iOS Purchase Conv %", "table": "web_analytics", "filter": {"device_browser": "iOS (Safari)"}, "y_key": "purchase_conv_pct", "color": "var(--chart-1)"},
                    ],
                    "highlight_x": "2026-11-03",
                    "highlight_label": "Funnel Cliff",
                },
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "device_browser", "label": "Device / Browser", "type": "text"},
                    {"key": "sessions", "label": "Sessions", "type": "number"},
                    {"key": "add_to_cart_pct", "label": "Add to Cart", "type": "percent"},
                    {"key": "checkout_start_pct", "label": "Checkout Start", "type": "percent"},
                    {"key": "purchase_conv_pct", "label": "Purchase Conv", "type": "percent"},
                ],
                "rows": web_rows,
            },
            {
                "id": "backend_orders",
                "label": "Orders by Device",
                "table_name": "backend_orders",
                "description": "Backend completed orders, abandoned checkouts, and frontend JS error rate.",
                "filter_col": "device_browser",
                "chart": {
                    "type": "dual_line",
                    "title": "Daily Revenue: Desktop vs. iOS Safari ($)",
                    "x_key": "date",
                    "series": [
                        {"label": "Desktop Revenue", "table": "backend_orders", "filter": {"device_browser": "Desktop (Chrome/Safari)"}, "y_key": "revenue", "color": "var(--chart-2)"},
                        {"label": "iOS Safari Revenue", "table": "backend_orders", "filter": {"device_browser": "iOS (Safari)"}, "y_key": "revenue", "color": "var(--chart-1)"},
                    ],
                    "highlight_x": "2026-11-03",
                    "highlight_label": "iOS Collapse",
                },
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "device_browser", "label": "Device / Browser", "type": "text"},
                    {"key": "orders", "label": "Orders", "type": "number"},
                    {"key": "revenue", "label": "Revenue", "type": "currency"},
                    {"key": "abandoned_checkouts", "label": "Abandoned", "type": "number"},
                    {"key": "js_error_pct", "label": "JS Errors", "type": "percent"},
                ],
                "rows": order_rows,
            },
            {
                "id": "release_changelog",
                "label": "Release Changelog",
                "table_name": "release_changelog",
                "description": "Engineering deploys across frontend CSS, payments, and analytics.",
                "filter_col": "team",
                "chart": None,
                "columns": [
                    {"key": "deploy_date", "label": "Deploy Date", "type": "text"},
                    {"key": "release_id", "label": "Release", "type": "code"},
                    {"key": "team", "label": "Team", "type": "text"},
                    {"key": "component", "label": "Component", "type": "text"},
                    {"key": "change_summary", "label": "Change Summary", "type": "text"},
                    {"key": "status", "label": "QA Status", "type": "badge"},
                ],
                "rows": changelog_rows,
            },
        ],
        "sql_starter_queries": [
            {
                "label": "Conversion Rate by Device Before vs. After Nov 3",
                "sql": "SELECT device_browser, date, sessions, checkout_start_pct, purchase_conv_pct\nFROM web_analytics\nWHERE date >= '2026-11-02'\nORDER BY device_browser, date;",
            },
            {
                "label": "Abandoned Checkouts vs. Orders on iOS Safari",
                "sql": "SELECT date, orders, revenue, abandoned_checkouts, js_error_pct\nFROM backend_orders\nWHERE device_browser = 'iOS (Safari)'\nORDER BY date;",
            },
            {
                "label": "Find Unverified Releases on Nov 3",
                "sql": "SELECT deploy_date, release_id, component, status, change_summary\nFROM release_changelog\nWHERE status != 'Verified';",
            },
        ],
        "solution": {
            "root_cause": "mobile_checkout_break",
            "executive_call": "hotfix_ios_checkout",
            "evidence_groups": [group_a, group_b],
            "nudge_hint": "Compare Desktop & Android conversion against iOS Safari on Nov 3 — iOS shoppers still reach Checkout Start (6.2%) normally, then vanish right before Purchase.",
            "evidence_hint": "Pin 1 row showing iOS Safari's checkout crash (0.1% conv or collapsed orders on Nov 3–5) AND 1 row proving it's a frontend deploy (REL-892) or healthy Desktop control.",
            "post_mortem": {
                "claimed_metric_label": "Daily Revenue Before Nov 3",
                "claimed_value": 8250,
                "true_metric_label": "Daily Revenue After CSS Bug",
                "true_value": 4800,
                "misattributed_label": "Revenue Lost to Hidden Button (3 days)",
                "misattributed_value": 13950,
                "true_roas": "New ad creative actually boosted Desktop/Android orders +14%",
                "breakdown": [
                    "The new ad creative was actually working brilliantly—Desktop conversion held steady at 3.2% and Android held at 2.4% with +14% higher order volume.",
                    "On Tuesday Nov 3, REL-892 shipped a sticky holiday promo banner (z-index: 9999) that overlapped the fixed 'Pay Now' button on iOS Safari viewports, collapsing iOS conversion from 3.1% to 0.1% with zero JS exceptions.",
                    "Never blame ad traffic quality for a sudden conversion crash before segmenting the funnel by device, browser, and recent CSS/UI releases—visual blockers never trigger backend or JS error alerts.",
                ],
            },
        },
    }


# =============================================================================
# CASE 4 (MEDIUM): CHEAP LEADS, EMPTY PIPELINE — Bot Traffic / Click Fraud
# =============================================================================
def build_case_04() -> dict[str, Any]:
    weeks = ["2026-W45", "2026-W46", "2026-W47", "2026-W48"]
    ad_rows = []
    web_rows = []
    crm_rows = []

    def inject_bot_display_traffic(wk: str) -> list[dict[str, Any]]:
        rows = [
            {
                "slug": "search",
                "placement": "Search_Core",
                "spend": 6000,
                "clicks": 1500,
                "ctr_pct": 4.1,
                "leads": 133,
                "time_sec": 142,
                "form_sec": 48.0,
                "bounce_pct": 32.0,
                "scroll_pct": 68.0,
                "valid_email_pct": 86.5,
                "sqls": 24,
            },
            {
                "slug": "linkedin",
                "placement": "LinkedIn_Feed",
                "spend": 5000,
                "clicks": 920,
                "ctr_pct": 0.9,
                "leads": 96,
                "time_sec": 118,
                "form_sec": 54.0,
                "bounce_pct": 38.0,
                "scroll_pct": 61.0,
                "valid_email_pct": 91.7,
                "sqls": 21,
            },
        ]
        if wk in {"2026-W47", "2026-W48"}:
            rows.append({
                "slug": "audience_net",
                "placement": "Display_Audience_Net",
                "spend": 4000,
                "clicks": 6200,
                "ctr_pct": 6.8,
                "leads": 440,
                "time_sec": 2,
                "form_sec": 0.4,  # Inhuman 400ms automated form fill!
                "bounce_pct": 98.4,
                "scroll_pct": 4.0,
                "valid_email_pct": 6.4,
                "sqls": 1,
            })
        return rows

    for wk in weeks:
        for item in inject_bot_display_traffic(wk):
            cpl = _round2(item["spend"] / item["leads"])
            sql_rate = _round2((item["sqls"] / item["leads"]) * 100)
            pipeline_val = item["sqls"] * 8000
            rid = f"{wk}_{item['slug']}"
            ad_rows.append({
                "_id": f"c4_ad_{rid}",
                "week": wk,
                "placement": item["placement"],
                "spend": item["spend"],
                "clicks": item["clicks"],
                "ctr_pct": item["ctr_pct"],
                "form_leads": item["leads"],
                "cpl": cpl,
            })
            web_rows.append({
                "_id": f"c4_web_{rid}",
                "week": wk,
                "placement": item["placement"],
                "sessions": int(round(item["clicks"] * 0.92)),
                "avg_time_sec": item["time_sec"],
                "form_fill_sec": item["form_sec"],
                "bounce_rate_pct": item["bounce_pct"],
                "scroll_depth_pct": item["scroll_pct"],
            })
            crm_rows.append({
                "_id": f"c4_crm_{rid}",
                "week": wk,
                "placement": item["placement"],
                "raw_leads": item["leads"],
                "valid_email_pct": item["valid_email_pct"],
                "sql_count": item["sqls"],
                "sql_rate_pct": sql_rate,
                "pipeline_value": pipeline_val,
            })

    changelog_rows = [
        {
            "_id": "c4_ops_308",
            "date": "2026-11-04",
            "event_id": "OPS-308",
            "team": "RevOps",
            "system": "Salesforce",
            "change_summary": "Added industry enrichment field to MQL routing queue.",
            "severity": "Low",
        },
        {
            "_id": "c4_ops_309",
            "date": "2026-11-10",
            "event_id": "OPS-309",
            "team": "Demand Gen",
            "system": "LinkedIn Ads",
            "change_summary": "Refreshed whitepaper cover image on Enterprise Security campaign (CPL stable at $52).",
            "severity": "Low",
        },
        {
            "_id": "c4_ops_311",
            "date": "2026-11-16",
            "event_id": "OPS-311",
            "team": "Demand Gen",
            "system": "Ad Ops / LP-04",
            "change_summary": "W47 Expansion: Opted into third-party Mobile App & Display Audience Network; disabled reCAPTCHA on LP-04 to reduce form friction.",
            "severity": "High",
        },
        {
            "_id": "c4_ops_312",
            "date": "2026-11-22",
            "event_id": "OPS-312",
            "team": "Sales Ops",
            "system": "Outreach",
            "change_summary": "Flagged 412 hard-bounced disposable email domains in W47 dialer queue.",
            "severity": "Medium",
        },
    ]

    group_a = ["c4_web_2026-W47_audience_net", "c4_web_2026-W48_audience_net", "c4_ad_2026-W47_audience_net", "c4_ad_2026-W48_audience_net"]
    group_b = ["c4_crm_2026-W47_audience_net", "c4_crm_2026-W48_audience_net", "c4_ops_311", "c4_ops_312"]

    return {
        "id": "case_04",
        "number": 4,
        "difficulty": "Medium",
        "title": "Cheap Leads, Empty Pipeline",
        "company": "Stratos B2B Cloud",
        "channel_focus": "Display Lead Gen vs. CRM Pipeline",
        "budget_at_stake": 50000,
        "target_time_sec": 360,
        "surface_illusion": "Cost Per Lead dropped 60% after expanding to Display placements.",
        "conflict_cards": [
            {"source": "Ad Platform CPL", "metric": "$9.09 CPL · 440 leads/wk", "tone": "warn", "note": "Blended CPL fell 60% in W47"},
            {"source": "Landing Page Telemetry", "metric": "2s dwell · 0.4s form fill", "tone": "danger", "note": "4% scroll depth · 98.4% bounce"},
            {"source": "Salesforce CRM", "metric": "0.2% SQL rate · $4k/SQL", "tone": "danger", "note": "Only 6.4% valid work emails"},
        ],
        "brief": {
            "channel_name": "#demand-gen",
            "platform": "Slack",
            "timestamp": "Nov 30, 2026 · 11:20 AM",
            "stakes": "$50,000/mo shift into Display Audience Network",
            "messages": [
                {
                    "sender": "Jordan Park",
                    "role": "Demand Gen Manager",
                    "avatar": "JP",
                    "time": "11:20 AM",
                    "text": "Massive breakthrough! Expanding into Display Audience Network in W47 cut our blended Cost Per Lead by 60% ($48 → $22) and nearly tripled weekly lead volume! LinkedIn CPL looks expensive at $52 — let's move $50k/mo into Display for Q1.",
                },
                {
                    "sender": "Sam Morales",
                    "role": "VP of Sales",
                    "avatar": "SM",
                    "time": "11:23 AM",
                    "text": "My SDR team is drowning in garbage. Nobody answers, emails bounce immediately, and qualified pipeline didn't grow a dollar. Are we buying real enterprise buyers or automated spam?",
                },
            ],
        },
        "tabs": [
            {
                "id": "ad_platform",
                "label": "Ad Platform (CPL)",
                "table_name": "ad_platform",
                "description": "Weekly lead generation spend, clicks, form leads, and CPL by placement.",
                "filter_col": "placement",
                "chart": {
                    "type": "bar",
                    "title": "W48 Form Leads by Placement",
                    "x_key": "placement",
                    "y_key": "form_leads",
                    "filter": {"week": "2026-W48"},
                    "color": "var(--chart-1)",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "placement", "label": "Placement", "type": "text"},
                    {"key": "spend", "label": "Spend", "type": "currency"},
                    {"key": "clicks", "label": "Clicks", "type": "number"},
                    {"key": "ctr_pct", "label": "CTR", "type": "percent"},
                    {"key": "form_leads", "label": "Form Leads", "type": "number"},
                    {"key": "cpl", "label": "CPL", "type": "currency"},
                ],
                "rows": ad_rows,
            },
            {
                "id": "web_analytics",
                "label": "Landing Page Quality",
                "table_name": "web_analytics",
                "description": "Session engagement metrics (dwell time, median form fill speed, bounce, scroll) by placement.",
                "filter_col": "placement",
                "chart": {
                    "type": "bar",
                    "title": "W48 Avg Time on Page (Seconds) by Placement",
                    "x_key": "placement",
                    "y_key": "avg_time_sec",
                    "filter": {"week": "2026-W48"},
                    "color": "var(--chart-4)",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "placement", "label": "Placement", "type": "text"},
                    {"key": "sessions", "label": "Sessions", "type": "number"},
                    {"key": "avg_time_sec", "label": "Avg Time (s)", "type": "number"},
                    {"key": "form_fill_sec", "label": "Form Fill (s)", "type": "number"},
                    {"key": "bounce_rate_pct", "label": "Bounce Rate", "type": "percent"},
                    {"key": "scroll_depth_pct", "label": "Scroll Depth", "type": "percent"},
                ],
                "rows": web_rows,
            },
            {
                "id": "backend_orders",
                "label": "CRM Pipeline (SQLs)",
                "table_name": "backend_orders",
                "description": "Salesforce lead verification, Sales Qualified Leads (SQLs), and pipeline dollars.",
                "filter_col": "placement",
                "chart": {
                    "type": "bar",
                    "title": "W48 SQL Conversion Rate (%) by Placement",
                    "x_key": "placement",
                    "y_key": "sql_rate_pct",
                    "filter": {"week": "2026-W48"},
                    "color": "var(--chart-2)",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "placement", "label": "Placement", "type": "text"},
                    {"key": "raw_leads", "label": "Raw Leads", "type": "number"},
                    {"key": "valid_email_pct", "label": "Valid Work Email", "type": "percent"},
                    {"key": "sql_count", "label": "SQLs", "type": "number"},
                    {"key": "sql_rate_pct", "label": "SQL Rate", "type": "percent"},
                    {"key": "pipeline_value", "label": "Pipeline $", "type": "currency"},
                ],
                "rows": crm_rows,
            },
            {
                "id": "release_changelog",
                "label": "Ad Ops Log",
                "table_name": "release_changelog",
                "description": "Campaign targeting, form protection, and RevOps system alerts.",
                "filter_col": "team",
                "chart": None,
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "event_id", "label": "Event ID", "type": "code"},
                    {"key": "team", "label": "Team", "type": "text"},
                    {"key": "system", "label": "System", "type": "text"},
                    {"key": "change_summary", "label": "Change Summary", "type": "text"},
                    {"key": "severity", "label": "Severity", "type": "badge"},
                ],
                "rows": changelog_rows,
            },
        ],
        "sql_starter_queries": [
            {
                "label": "True Cost per SQL by Placement",
                "sql": "SELECT a.placement, SUM(a.spend) AS total_spend, SUM(a.form_leads) AS leads, SUM(c.sql_count) AS sqls, ROUND(SUM(a.spend) / SUM(c.sql_count), 2) AS cost_per_sql\nFROM ad_platform a\nJOIN backend_orders c ON a.week = c.week AND a.placement = c.placement\nGROUP BY a.placement\nORDER BY cost_per_sql DESC;",
            },
            {
                "label": "Compare Form Fill Speed vs. Valid Emails",
                "sql": "SELECT w.week, w.placement, w.avg_time_sec, w.form_fill_sec, c.valid_email_pct, c.sql_rate_pct\nFROM web_analytics w\nJOIN backend_orders c ON w.week = c.week AND w.placement = c.placement\nWHERE w.week >= '2026-W47';",
            },
        ],
        "solution": {
            "root_cause": "bot_click_fraud",
            "executive_call": "block_audience_placements",
            "evidence_groups": [group_a, group_b],
            "nudge_hint": "Check how fast Display_Audience_Net visitors fill out a 6-field B2B form (0.4 seconds!) and how many turn into qualified SQLs vs. LinkedIn.",
            "evidence_hint": "Pin 1 row showing Display_Audience_Net's inhuman engagement (2s dwell / 0.4s form fill) or cheap CPL AND 1 row showing CRM collapse (0.2% SQL rate / 6.4% valid emails) or OPS-311.",
            "post_mortem": {
                "claimed_metric_label": "Display Cost Per Raw Lead",
                "claimed_value": 9,
                "true_metric_label": "Display Cost Per Qualified SQL",
                "true_value": 4000,
                "misattributed_label": "Junk Bot Leads Generated (2 wks)",
                "misattributed_value": 878,
                "true_roas": "$4,000/SQL vs. $238/SQL on LinkedIn & $250/SQL on Search (16x worse)",
                "breakdown": [
                    "In W47, Demand Gen turned on third-party Display Audience Network inventory while removing reCAPTCHA on LP-04, opening the floodgates to headless click-farm bots.",
                    "Display generated 880 form fills in two weeks at $9 CPL, yet visitors averaged 2 seconds on page, 0.4-second form submissions, 6.4% valid work emails, and just 2 SQLs ($4,000/SQL vs. $238/SQL on LinkedIn).",
                    "Ad algorithms optimize ruthlessly for the cheapest conversion event you feed them—if you optimize for unverified form fills without offline CRM conversion feedback, algorithms actively hunt for bot farms.",
                ],
            },
        },
    }


# =============================================================================
# CASE 5 (HARD): THE RETARGETING MIRAGE — View-Through Attribution Inflation
# =============================================================================
def build_case_05() -> dict[str, Any]:
    weeks = ["2026-W45", "2026-W46", "2026-W47", "2026-W48"]
    ad_rows = []
    for wk in weeks:
        ad_rows.append({
            "_id": f"c5_ad_{wk}_vta",
            "week": wk,
            "attribution_type": "View-Through (1-Day)",
            "impressions": 420000,
            "clicks": 0,
            "attributed_orders": 190,
            "attributed_revenue": 38000,
            "share_of_retargeting_pct": 95.0,
        })
        ad_rows.append({
            "_id": f"c5_ad_{wk}_cta",
            "week": wk,
            "attribution_type": "Click-Through (7-Day)",
            "impressions": 420000,
            "clicks": 840,
            "attributed_orders": 10,
            "attributed_revenue": 2000,
            "share_of_retargeting_pct": 5.0,
        })

    geo_rows = [
        {"_id": "c5_geo_w45_ctrl", "week": "2026-W45", "region_group": "Control (CA, NY, IL)", "retargeting_status": "Active", "ad_spend": 3200, "sessions": 48000, "orders": 300, "revenue": 60000, "rev_per_1k_sessions": 1250.0},
        {"_id": "c5_geo_w45_test", "week": "2026-W45", "region_group": "Holdout (TX, OH)", "retargeting_status": "Active", "ad_spend": 1800, "sessions": 32000, "orders": 200, "revenue": 40000, "rev_per_1k_sessions": 1250.0},
        {"_id": "c5_geo_w46_ctrl", "week": "2026-W46", "region_group": "Control (CA, NY, IL)", "retargeting_status": "Active", "ad_spend": 3200, "sessions": 48400, "orders": 303, "revenue": 60600, "rev_per_1k_sessions": 1252.07},
        {"_id": "c5_geo_w46_test", "week": "2026-W46", "region_group": "Holdout (TX, OH)", "retargeting_status": "Active", "ad_spend": 1800, "sessions": 31800, "orders": 199, "revenue": 39800, "rev_per_1k_sessions": 1251.57},
        {"_id": "c5_geo_w47_ctrl", "week": "2026-W47", "region_group": "Control (CA, NY, IL)", "retargeting_status": "Active", "ad_spend": 3200, "sessions": 49000, "orders": 307, "revenue": 61400, "rev_per_1k_sessions": 1253.06},
        {"_id": "c5_geo_w47_test", "week": "2026-W47", "region_group": "Holdout (TX, OH)", "retargeting_status": "PAUSED", "ad_spend": 0, "sessions": 32200, "orders": 201, "revenue": 40200, "rev_per_1k_sessions": 1248.45},
        {"_id": "c5_geo_w48_ctrl", "week": "2026-W48", "region_group": "Control (CA, NY, IL)", "retargeting_status": "Active", "ad_spend": 3200, "sessions": 48600, "orders": 304, "revenue": 60800, "rev_per_1k_sessions": 1251.03},
        {"_id": "c5_geo_w48_test", "week": "2026-W48", "region_group": "Holdout (TX, OH)", "retargeting_status": "PAUSED", "ad_spend": 0, "sessions": 32400, "orders": 203, "revenue": 40600, "rev_per_1k_sessions": 1253.09},
    ]

    cohort_rows = [
        {
            "_id": "c5_coh_vta",
            "cohort": "Display View-Through Claimed",
            "monthly_orders": 760,
            "gross_revenue": 152000,
            "direct_or_email_entry_pct": 94.2,
            "clicked_display_ad_pct": 0.0,
            "avg_banners_served_24h": 14.3,
        },
        {
            "_id": "c5_coh_cta",
            "cohort": "Display Click-Through Claimed",
            "monthly_orders": 40,
            "gross_revenue": 8000,
            "direct_or_email_entry_pct": 12.5,
            "clicked_display_ad_pct": 100.0,
            "avg_banners_served_24h": 6.1,
        },
        {
            "_id": "c5_coh_org",
            "cohort": "Unclaimed Organic / Direct / Email",
            "monthly_orders": 720,
            "gross_revenue": 144000,
            "direct_or_email_entry_pct": 96.8,
            "clicked_display_ad_pct": 0.0,
            "avg_banners_served_24h": 0.4,
        },
        {
            "_id": "c5_coh_paid",
            "cohort": "Paid Search & Paid Social",
            "monthly_orders": 480,
            "gross_revenue": 96000,
            "direct_or_email_entry_pct": 4.1,
            "clicked_display_ad_pct": 0.0,
            "avg_banners_served_24h": 1.2,
        },
    ]

    changelog_rows = [
        {
            "_id": "c5_cfg_507",
            "date": "2026-10-18",
            "config_id": "CFG-507",
            "owner": "Brand Team",
            "platform": "Display DSP",
            "change_summary": "Uploaded Fall Cookware 300x250 banner assets.",
            "flag": "Low",
        },
        {
            "_id": "c5_cfg_508",
            "date": "2026-10-25",
            "config_id": "CFG-508",
            "owner": "Lifecycle",
            "platform": "Klaviyo",
            "change_summary": "Increased cart-abandonment email cadence to 2 reminders (boosted returning email buyers).",
            "flag": "Low",
        },
        {
            "_id": "c5_cfg_509",
            "date": "2026-11-01",
            "config_id": "CFG-509",
            "owner": "DSP Vendor Rep",
            "platform": "Display DSP",
            "change_summary": "Enabled 1-Day View-Through attribution by default and expanded retargeting audience to all recent checkout-page visitors & email clickers.",
            "flag": "High",
        },
        {
            "_id": "c5_cfg_510",
            "date": "2026-11-16",
            "config_id": "CFG-510",
            "owner": "Analytics",
            "platform": "Geo-Test",
            "change_summary": "Launched 2-week Geo-Holdout test (W47–W48): paused 100% of Display Retargeting spend in Texas & Ohio.",
            "flag": "Medium",
        },
    ]

    group_a = [f"c5_ad_{w}_vta" for w in weeks] + ["c5_cfg_509"]
    group_b = ["c5_geo_w47_test", "c5_geo_w48_test", "c5_coh_vta"]

    return {
        "id": "case_05",
        "number": 5,
        "difficulty": "Hard",
        "title": "The Retargeting Mirage",
        "company": "Vela Home Goods",
        "channel_focus": "Display Retargeting & Incrementality",
        "budget_at_stake": 85000,
        "target_time_sec": 420,
        "surface_illusion": "Display retargeting claims credit for 40% of monthly revenue at 8.0x ROAS.",
        "conflict_cards": [
            {"source": "Display DSP QBR", "metric": "$160k/mo (40% of store)", "tone": "warn", "note": "95% from 1-day view-through (0 clicks)"},
            {"source": "TX/OH Geo-Holdout", "metric": "$1,251/1k sess at $0 spend", "tone": "danger", "note": "Zero revenue drop when paused W47–48"},
            {"source": "Buyer Journeys", "metric": "94.2% entered Direct/Email", "tone": "ok", "note": "Served 14.3 unclicked banners/24h"},
        ],
        "brief": {
            "channel_name": "Exec Memo · Q1 DSP Renewal",
            "platform": "Email",
            "timestamp": "Dec 01, 2026 · 02:15 PM",
            "stakes": "$85,000/mo Display Retargeting contract renewal",
            "messages": [
                {
                    "sender": "Rachel Sterling",
                    "role": "Display DSP Account Director",
                    "avatar": "RS",
                    "time": "02:15 PM",
                    "text": "Our QBR numbers speak for themselves: Display Retargeting drove $160,000 this month — 40% of Vela's entire store revenue at an 8.0x ROAS! Signing the $85,000/mo Q1 expansion locks in priority inventory.",
                },
                {
                    "sender": "Devon Brooks",
                    "role": "Head of Finance",
                    "avatar": "DB",
                    "time": "02:28 PM",
                    "text": "Hold on. We ran a 2-week Geo-Holdout test in Texas & Ohio where we shut off Display completely. Funny how those numbers didn't make it into the vendor's deck. Audit the attribution split and holdout before I sign.",
                },
            ],
        },
        "tabs": [
            {
                "id": "ad_platform",
                "label": "DSP Attribution",
                "table_name": "ad_platform",
                "description": "Weekly Display Retargeting credit split by View-Through (1-Day) vs. Click-Through (7-Day).",
                "filter_col": "attribution_type",
                "chart": {
                    "type": "bar",
                    "title": "W48 Attributed Revenue: View-Through vs. Click-Through ($)",
                    "x_key": "attribution_type",
                    "y_key": "attributed_revenue",
                    "filter": {"week": "2026-W48"},
                    "color": "var(--chart-1)",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "attribution_type", "label": "Attribution Type", "type": "text"},
                    {"key": "impressions", "label": "Impressions", "type": "number"},
                    {"key": "clicks", "label": "Clicks", "type": "number"},
                    {"key": "attributed_orders", "label": "Orders", "type": "number"},
                    {"key": "attributed_revenue", "label": "Attributed Rev", "type": "currency"},
                    {"key": "share_of_retargeting_pct", "label": "Share %", "type": "percent"},
                ],
                "rows": ad_rows,
            },
            {
                "id": "web_analytics",
                "label": "Geo-Holdout Test",
                "table_name": "web_analytics",
                "description": "2-week incrementality test: TX & OH paused Display completely in W47–W48.",
                "filter_col": "region_group",
                "chart": {
                    "type": "dual_line",
                    "title": "Revenue per 1k Sessions: Active Control vs. Paused Holdout ($)",
                    "x_key": "week",
                    "series": [
                        {"label": "Control (CA, NY, IL) — Active", "table": "web_analytics", "filter": {"region_group": "Control (CA, NY, IL)"}, "y_key": "rev_per_1k_sessions", "color": "var(--chart-2)"},
                        {"label": "Holdout (TX, OH) — Paused W47-48", "table": "web_analytics", "filter": {"region_group": "Holdout (TX, OH)"}, "y_key": "rev_per_1k_sessions", "color": "var(--chart-1)"},
                    ],
                    "highlight_x": "2026-W47",
                    "highlight_label": "TX & OH Paused",
                },
                "columns": [
                    {"key": "week", "label": "Week", "type": "text"},
                    {"key": "region_group", "label": "Region Group", "type": "text"},
                    {"key": "retargeting_status", "label": "Retargeting", "type": "badge"},
                    {"key": "ad_spend", "label": "Ad Spend", "type": "currency"},
                    {"key": "orders", "label": "Orders", "type": "number"},
                    {"key": "revenue", "label": "Revenue", "type": "currency"},
                    {"key": "rev_per_1k_sessions", "label": "Rev / 1k Sess", "type": "currency"},
                ],
                "rows": geo_rows,
            },
            {
                "id": "backend_orders",
                "label": "Buyer Journeys",
                "table_name": "backend_orders",
                "description": "Monthly order breakdown showing how buyers actually entered the site vs. banners served.",
                "filter_col": None,
                "chart": {
                    "type": "bar",
                    "title": "Monthly Revenue by Buyer Cohort ($)",
                    "x_key": "cohort",
                    "y_key": "gross_revenue",
                    "color": "var(--chart-3)",
                },
                "columns": [
                    {"key": "cohort", "label": "Buyer Cohort", "type": "text"},
                    {"key": "monthly_orders", "label": "Orders", "type": "number"},
                    {"key": "gross_revenue", "label": "Revenue", "type": "currency"},
                    {"key": "direct_or_email_entry_pct", "label": "Direct/Email Entry", "type": "percent"},
                    {"key": "clicked_display_ad_pct", "label": "Clicked Banner", "type": "percent"},
                    {"key": "avg_banners_served_24h", "label": "Banners/24h", "type": "number"},
                ],
                "rows": cohort_rows,
            },
            {
                "id": "release_changelog",
                "label": "Config & Audit Log",
                "table_name": "release_changelog",
                "description": "DSP attribution settings and experiment launch records.",
                "filter_col": "owner",
                "chart": None,
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "config_id", "label": "ID", "type": "code"},
                    {"key": "owner", "label": "Owner", "type": "text"},
                    {"key": "platform", "label": "Platform", "type": "text"},
                    {"key": "change_summary", "label": "Change Summary", "type": "text"},
                    {"key": "flag", "label": "Risk", "type": "badge"},
                ],
                "rows": changelog_rows,
            },
        ],
        "sql_starter_queries": [
            {
                "label": "Monthly Revenue by Attribution Type",
                "sql": "SELECT attribution_type, SUM(clicks) AS total_clicks, SUM(attributed_orders) AS total_orders, SUM(attributed_revenue) AS total_rev\nFROM ad_platform\nGROUP BY attribution_type;",
            },
            {
                "label": "Geo-Holdout Rev/1k Sessions (Active vs. Paused)",
                "sql": "SELECT region_group, retargeting_status, SUM(ad_spend) AS spend, ROUND(AVG(rev_per_1k_sessions), 2) AS avg_rev_per_1k\nFROM web_analytics\nGROUP BY region_group, retargeting_status\nORDER BY region_group, retargeting_status;",
            },
        ],
        "solution": {
            "root_cause": "view_through_inflation",
            "executive_call": "reallocate_retargeting_geo",
            "evidence_groups": [group_a, group_b],
            "nudge_hint": "95% of Display's claimed orders had ZERO ad clicks. Check what happened to Revenue per 1k Sessions in TX & OH when retargeting spend dropped to $0 in W47–W48.",
            "evidence_hint": "Pin 1 row showing 95% View-Through attribution (or CFG-509) AND 1 row proving zero incremental lift (TX & OH Paused holdout in W47–W48 or the 0% clicked Display View-Through cohort).",
            "post_mortem": {
                "claimed_metric_label": "DSP Claimed Monthly Revenue",
                "claimed_value": 160000,
                "true_metric_label": "Estimated True Incremental Revenue",
                "true_value": 4800,
                "misattributed_label": "Misattributed Organic/Email Buyers",
                "misattributed_value": 155200,
                "true_roas": "0.24x true incremental ROAS (vs. 8.0x claimed)",
                "breakdown": [
                    "95% of Display's claimed revenue ($152k/mo) came from 1-day view-through conversions where 0% of buyers ever clicked a banner—the DSP simply flooded high-intent cart & email visitors with 14 cheap impressions/day.",
                    "The 2-week Geo-Holdout test in Texas & Ohio delivered the smoking gun: pausing retargeting completely ($0 spend) produced zero drop in revenue per 1,000 sessions ($1,250.8 vs $1,252.0 in Control).",
                    "View-through retargeting is the classic 'umbrella salesman taking credit for the rain'—always validate retargeting channels with geo-holdout or PSA lift tests before renewing big programmatic budgets.",
                ],
            },
        },
    }


# =============================================================================
# CASE 6 (BOSS): THE AFFILIATE HEIST — Coupon Extension Hijacking
# =============================================================================
def build_case_06() -> dict[str, Any]:
    partner_rows = [
        {
            "_id": "c6_ad_savemax",
            "partner_name": "SaveMax Coupon Toolbar",
            "partner_type": "Browser Extension",
            "monthly_clicks": 1920,
            "attributed_orders": 820,
            "attributed_revenue": 98400,
            "commission_owed": 78720,
            "avg_click_to_buy_sec": 14,
        },
        {
            "_id": "c6_ad_dealsnap",
            "partner_name": "DealSnap Extension",
            "partner_type": "Browser Extension",
            "monthly_clicks": 610,
            "attributed_orders": 236,
            "attributed_revenue": 28320,
            "commission_owed": 22656,
            "avg_click_to_buy_sec": 17,
        },
        {
            "_id": "c6_ad_trail",
            "partner_name": "TrailReview Magazine",
            "partner_type": "Content / Review",
            "monthly_clicks": 4850,
            "attributed_orders": 78,
            "attributed_revenue": 9360,
            "commission_owed": 4680,
            "avg_click_to_buy_sec": 2640,
        },
        {
            "_id": "c6_ad_alpine",
            "partner_name": "AlpineGearBlog",
            "partner_type": "Content / Review",
            "monthly_clicks": 2910,
            "attributed_orders": 44,
            "attributed_revenue": 5280,
            "commission_owed": 2640,
            "avg_click_to_buy_sec": 1980,
        },
        {
            "_id": "c6_ad_outdoor",
            "partner_name": "OutdoorLab YouTube",
            "partner_type": "Creator / Video",
            "monthly_clicks": 1840,
            "attributed_orders": 22,
            "attributed_revenue": 2640,
            "commission_owed": 1320,
            "avg_click_to_buy_sec": 3420,
        },
    ]

    session_rows = [
        {"_id": "c6_ses_901", "session_id": "SES-84901", "customer_type": "Returning", "entry_channel": "Paid Search", "final_touch_source": "SaveMax Coupon Toolbar", "trigger_page": "/checkout#promo", "sec_before_buy": 13, "order_value": 120},
        {"_id": "c6_ses_902", "session_id": "SES-84902", "customer_type": "Returning", "entry_channel": "Email (VIP Promo)", "final_touch_source": "SaveMax Coupon Toolbar", "trigger_page": "/checkout#promo", "sec_before_buy": 15, "order_value": 145},
        {"_id": "c6_ses_903", "session_id": "SES-84903", "customer_type": "New", "entry_channel": "Affiliate: TrailReview", "final_touch_source": "TrailReview Magazine", "trigger_page": "/jackets/apex-shell", "sec_before_buy": 2510, "order_value": 180},
        {"_id": "c6_ses_904", "session_id": "SES-84904", "customer_type": "Returning", "entry_channel": "Paid Search", "final_touch_source": "DealSnap Extension", "trigger_page": "/checkout#promo", "sec_before_buy": 16, "order_value": 110},
        {"_id": "c6_ses_905", "session_id": "SES-84905", "customer_type": "Returning", "entry_channel": "Email (VIP Promo)", "final_touch_source": "SaveMax Coupon Toolbar", "trigger_page": "/checkout#promo", "sec_before_buy": 12, "order_value": 95},
        {"_id": "c6_ses_906", "session_id": "SES-84906", "customer_type": "Returning", "entry_channel": "Direct / Bookmark", "final_touch_source": "SaveMax Coupon Toolbar", "trigger_page": "/checkout#promo", "sec_before_buy": 14, "order_value": 130},
        {"_id": "c6_ses_907", "session_id": "SES-84907", "customer_type": "New", "entry_channel": "Affiliate: AlpineGearBlog", "final_touch_source": "AlpineGearBlog", "trigger_page": "/boots/ridge-gtx", "sec_before_buy": 1890, "order_value": 160},
        {"_id": "c6_ses_908", "session_id": "SES-84908", "customer_type": "Returning", "entry_channel": "Paid Search", "final_touch_source": "SaveMax Coupon Toolbar", "trigger_page": "/checkout#promo", "sec_before_buy": 15, "order_value": 115},
        {"_id": "c6_ses_909", "session_id": "SES-84909", "customer_type": "Returning", "entry_channel": "Email (VIP Promo)", "final_touch_source": "DealSnap Extension", "trigger_page": "/checkout#promo", "sec_before_buy": 18, "order_value": 125},
        {"_id": "c6_ses_910", "session_id": "SES-84910", "customer_type": "Returning", "entry_channel": "Paid Search", "final_touch_source": "SaveMax Coupon Toolbar", "trigger_page": "/checkout#promo", "sec_before_buy": 14, "order_value": 140},
    ]

    channel_rows = [
        {
            "_id": "c6_ord_ext",
            "channel": "Affiliate (Coupon Extensions)",
            "q3_orders": 240,
            "q4_orders": 1056,
            "returning_cust_pct": 88.4,
            "promo_box_opened_pct": 99.2,
            "last_click_revenue": 126720,
        },
        {
            "_id": "c6_ord_content",
            "channel": "Affiliate (Content & Creators)",
            "q3_orders": 160,
            "q4_orders": 144,
            "returning_cust_pct": 21.5,
            "promo_box_opened_pct": 18.0,
            "last_click_revenue": 17280,
        },
        {
            "_id": "c6_ord_search",
            "channel": "Paid Search",
            "q3_orders": 1180,
            "q4_orders": 790,
            "returning_cust_pct": 34.0,
            "promo_box_opened_pct": 14.2,
            "last_click_revenue": 94800,
        },
        {
            "_id": "c6_ord_email",
            "channel": "Email (VIP & Retention)",
            "q3_orders": 960,
            "q4_orders": 610,
            "returning_cust_pct": 91.0,
            "promo_box_opened_pct": 12.8,
            "last_click_revenue": 73200,
        },
        {
            "_id": "c6_ord_organic",
            "channel": "Organic & Direct",
            "q3_orders": 890,
            "q4_orders": 840,
            "returning_cust_pct": 62.0,
            "promo_box_opened_pct": 16.5,
            "last_click_revenue": 100800,
        },
    ]

    changelog_rows = [
        {
            "_id": "c6_aud_899",
            "date": "2026-10-05",
            "audit_id": "AUD-899",
            "team": "Merch",
            "component": "Q4 Promo Calendar",
            "change_summary": "Enabled site-wide 'Have a Promo Code?' input box expanded by default on /checkout.",
            "risk_flag": "Medium",
        },
        {
            "_id": "c6_aud_900",
            "date": "2026-10-14",
            "audit_id": "AUD-900",
            "team": "Performance",
            "component": "Google Ads",
            "change_summary": "Increased Q4 Paid Search winter jacket bids by +30%.",
            "risk_flag": "Low",
        },
        {
            "_id": "c6_aud_901",
            "date": "2026-10-20",
            "audit_id": "AUD-901",
            "team": "Partnerships",
            "component": "Affiliate Tracking Tag",
            "change_summary": "Migrated affiliate network pixel to unrestricted Last-Click Override; browser extensions firing background click redirects on /checkout now overwrite Paid Search & Email cookies.",
            "risk_flag": "High",
        },
        {
            "_id": "c6_aud_902",
            "date": "2026-11-12",
            "audit_id": "AUD-902",
            "team": "Retention",
            "component": "VIP Email",
            "change_summary": "Sent Q4 Early Access promo code PEAK20 to 85,000 returning customers.",
            "risk_flag": "Low",
        },
    ]

    hijacked_sessions = [
        "c6_ses_901", "c6_ses_902", "c6_ses_904", "c6_ses_905",
        "c6_ses_906", "c6_ses_908", "c6_ses_909", "c6_ses_910",
    ]
    group_a = ["c6_ad_savemax", "c6_ad_dealsnap", "c6_ord_ext"]
    group_b = hijacked_sessions + ["c6_aud_901"]

    return {
        "id": "case_06",
        "number": 6,
        "difficulty": "Boss",
        "title": "The Affiliate Heist",
        "company": "PeakGear Outdoors",
        "channel_focus": "Multi-Touch Clickstream & Affiliates",
        "budget_at_stake": 110000,
        "target_time_sec": 480,
        "surface_illusion": "Affiliate channel revenue tripled in Q4, blowing past every target.",
        "conflict_cards": [
            {"source": "Affiliate Network", "metric": "$144k Q4 rev (3.0x lift)", "tone": "warn", "note": "88% from 2 coupon extensions (14–17s)"},
            {"source": "Clickstream Paths", "metric": "Override at /checkout#promo", "tone": "danger", "note": "Entry was Paid Search / VIP Email"},
            {"source": "Paid Search & Email", "metric": "-35% last-click orders", "tone": "danger", "note": "Despite +30% bids & PEAK20 email"},
        ],
        "brief": {
            "channel_name": "#q4-war-room",
            "platform": "Slack",
            "timestamp": "Dec 04, 2026 · 04:05 PM",
            "stakes": "$110,000 Q4 affiliate commission payout + VIP tier",
            "messages": [
                {
                    "sender": "Chloe Bennett",
                    "role": "Partnerships Lead",
                    "avatar": "CB",
                    "time": "04:05 PM",
                    "text": "Affiliates are carrying Q4! Channel revenue tripled from $48k to $144k/mo — SaveMax Coupon Toolbar alone brought in $98,400! Finance just needs our final OK to wire $110k in Q4 commissions and upgrade them to our VIP payout tier.",
                },
                {
                    "sender": "Omar Haddad",
                    "role": "Head of Performance",
                    "avatar": "OH",
                    "time": "04:08 PM",
                    "text": "Hold that wire transfer! Paid Search (+30% bids) and VIP Email (PEAK20) drove record high-intent traffic this month, yet our last-click revenue mysteriously collapsed by ~35%. Someone is poaching our buyers at the finish line.",
                },
            ],
        },
        "tabs": [
            {
                "id": "ad_platform",
                "label": "Affiliate Partners",
                "table_name": "ad_platform",
                "description": "Q4 affiliate partner orders, commissions owed, and average seconds from click to purchase.",
                "filter_col": "partner_type",
                "chart": {
                    "type": "bar",
                    "title": "Attributed Q4 Revenue by Affiliate Partner ($)",
                    "x_key": "partner_name",
                    "y_key": "attributed_revenue",
                    "color": "var(--chart-1)",
                },
                "columns": [
                    {"key": "partner_name", "label": "Partner", "type": "text"},
                    {"key": "partner_type", "label": "Type", "type": "badge"},
                    {"key": "monthly_clicks", "label": "Clicks", "type": "number"},
                    {"key": "attributed_orders", "label": "Orders", "type": "number"},
                    {"key": "attributed_revenue", "label": "Revenue", "type": "currency"},
                    {"key": "commission_owed", "label": "Commission", "type": "currency"},
                    {"key": "avg_click_to_buy_sec", "label": "Click→Buy (s)", "type": "number"},
                ],
                "rows": partner_rows,
            },
            {
                "id": "web_analytics",
                "label": "Session Paths",
                "table_name": "web_analytics",
                "description": "Raw multi-touch session journeys comparing entry channel vs. final-touch override.",
                "filter_col": "entry_channel",
                "chart": {
                    "type": "bar",
                    "title": "Seconds Between Affiliate Click & Purchase (Sample Sessions)",
                    "x_key": "session_id",
                    "y_key": "sec_before_buy",
                    "color": "var(--chart-4)",
                },
                "columns": [
                    {"key": "session_id", "label": "Session", "type": "code"},
                    {"key": "customer_type", "label": "Customer", "type": "text"},
                    {"key": "entry_channel", "label": "Entry Channel", "type": "text"},
                    {"key": "final_touch_source", "label": "Final-Touch Source", "type": "text"},
                    {"key": "trigger_page", "label": "Trigger Page", "type": "code"},
                    {"key": "sec_before_buy", "label": "Sec Before Buy", "type": "number"},
                    {"key": "order_value", "label": "Order $", "type": "currency"},
                ],
                "rows": session_rows,
            },
            {
                "id": "backend_orders",
                "label": "Channel Mix (Q3 vs Q4)",
                "table_name": "backend_orders",
                "description": "Last-click order shift, returning customer %, and promo-code box interaction rate.",
                "filter_col": None,
                "chart": {
                    "type": "bar",
                    "title": "Promo-Box Opened Rate (%) by Attributed Channel",
                    "x_key": "channel",
                    "y_key": "promo_box_opened_pct",
                    "color": "var(--chart-2)",
                },
                "columns": [
                    {"key": "channel", "label": "Channel", "type": "text"},
                    {"key": "q3_orders", "label": "Q3 Orders", "type": "number"},
                    {"key": "q4_orders", "label": "Q4 Orders", "type": "number"},
                    {"key": "returning_cust_pct", "label": "Returning %", "type": "percent"},
                    {"key": "promo_box_opened_pct", "label": "Promo Box %", "type": "percent"},
                    {"key": "last_click_revenue", "label": "Q4 Last-Click $", "type": "currency"},
                ],
                "rows": channel_rows,
            },
            {
                "id": "release_changelog",
                "label": "Checkout Audit Log",
                "table_name": "release_changelog",
                "description": "Recent promo UX, attribution tag, and Q4 campaign changes.",
                "filter_col": "team",
                "chart": None,
                "columns": [
                    {"key": "date", "label": "Date", "type": "text"},
                    {"key": "audit_id", "label": "Audit ID", "type": "code"},
                    {"key": "team", "label": "Team", "type": "text"},
                    {"key": "component", "label": "Component", "type": "text"},
                    {"key": "change_summary", "label": "Change Summary", "type": "text"},
                    {"key": "risk_flag", "label": "Risk", "type": "badge"},
                ],
                "rows": changelog_rows,
            },
        ],
        "sql_starter_queries": [
            {
                "label": "Partners with Short Click-to-Buy Times",
                "sql": "SELECT partner_name, partner_type, attributed_orders, attributed_revenue, commission_owed, avg_click_to_buy_sec\nFROM ad_platform\nORDER BY avg_click_to_buy_sec ASC;",
            },
            {
                "label": "Hijacked Sessions at /checkout#promo",
                "sql": "SELECT entry_channel, final_touch_source, COUNT(*) AS sessions, ROUND(AVG(sec_before_buy), 1) AS avg_sec\nFROM web_analytics\nWHERE trigger_page = '/checkout#promo'\nGROUP BY entry_channel, final_touch_source;",
            },
        ],
        "solution": {
            "root_cause": "affiliate_hijacking",
            "executive_call": "strip_extension_affiliates",
            "evidence_groups": [group_a, group_b],
            "nudge_hint": "Compare SaveMax/DealSnap's 14–17 second click-to-buy time against real review blogs (33–57 minutes), then trace where those sessions entered and what triggered at /checkout#promo.",
            "evidence_hint": "Pin 1 row showing coupon extension anomaly (SaveMax/DealSnap 14–17s click-to-buy or 88.4% returning / 99.2% promo box) AND 1 row proving checkout cookie override (a /checkout#promo hijacked session or AUD-901).",
            "post_mortem": {
                "claimed_metric_label": "Affiliate Claimed Q4 Revenue",
                "claimed_value": 144000,
                "true_metric_label": "True Content & Creator Affiliate Rev",
                "true_value": 17280,
                "misattributed_label": "Last-Click Hijacked Revenue (88%)",
                "misattributed_value": 126720,
                "true_roas": "Saved $101,376+ in fraudulent extension commissions",
                "breakdown": [
                    "After AUD-901 enabled unrestricted last-click override, browser coupon extensions (SaveMax & DealSnap) auto-fired affiliate cookies the moment shoppers opened the /checkout#promo box—just 14–17 seconds before buying.",
                    "88% of 'affiliate' revenue ($126,720) came from returning customers who started on Paid Search or VIP Email and were already paying; legitimate review blogs averaged 33–57 minutes from click to purchase.",
                    "In e-commerce, unchecked coupon extensions act as a hidden tax on your best customers—always enforce 'stand-down' rules that block affiliate overrides once a user reaches checkout.",
                ],
            },
        },
    }


def generate_all(output_dir: Path) -> dict[str, Any]:
    cases = [
        build_case_01(),
        build_case_02(),
        build_case_03(),
        build_case_04(),
        build_case_05(),
        build_case_06(),
    ]
    bundle = {
        "schema_version": "2.0.0",
        "generated_by": "generate_data.py",
        "root_causes": ROOT_CAUSES,
        "executive_calls": EXECUTIVE_CALLS,
        "cases": cases,
    }

    output_dir.mkdir(parents=True, exist_ok=True)
    for c in cases:
        case_path = output_dir / f"{c['id']}.json"
        case_path.write_text(json.dumps(c, indent=2) + "\n", encoding="utf-8")

    bundle_path = output_dir / "all_cases.json"
    bundle_path.write_text(json.dumps(bundle, indent=2) + "\n", encoding="utf-8")
    return bundle


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent / "data"
    result = generate_all(base)
    print(f"Generated {len(result['cases'])} enhanced cases in {base}")
    for c in result["cases"]:
        tab_counts = ", ".join(f"{t['id']}:{len(t['rows'])}" for t in c["tabs"])
        print(f"  Case {c['number']} ({c['difficulty']}): {c['title']} [{tab_counts}]")
