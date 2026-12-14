#!/usr/bin/env python3
"""
Builds two self-contained HTML bundles from data/all_cases.json and src/*.js:
1. dist/attribution_detective.html — Host-themed standalone bundle (no :root overrides)
2. dist/public_index.html — Public standalone single-file bundle (with light/dark :root tokens
   and public Tailwind v4 CDN + fallback) ready for GitHub Pages or any static web host.
"""

from __future__ import annotations

import json
from pathlib import Path

PUBLIC_THEME_STYLE = """  <style>
    :root {
      --background: #f8f9fa; --content: #ffffff; --card: #ffffff; --sidebar: #f1f3f5;
      --border: #dfe3e8; --card-border: #dfe3e8; --foreground: #141923; --muted-foreground: #586374;
      --placeholder: #8a94a6; --code-foreground: #1e293b; --primary: #1d4ed8; --primary-foreground: #ffffff;
      --secondary: #eef1f6; --secondary-foreground: #1f2937; --link: #1d4ed8; --success: #15803d;
      --warning: #b45309; --error: #b91c1c; --chart-1: #d9462f; --chart-2: #0f766e;
      --chart-3: #2563eb; --chart-4: #d97706;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --background: #0f131a; --content: #161b24; --card: #161b24; --sidebar: #11161f;
        --border: #2a3342; --card-border: #2a3342; --foreground: #f1f5f9; --muted-foreground: #94a3b8;
        --placeholder: #64748b; --code-foreground: #e2e8f0; --primary: #3b82f6; --primary-foreground: #ffffff;
        --secondary: #1f2735; --secondary-foreground: #e2e8f0; --link: #60a5fa; --success: #22c55e;
        --warning: #f59e0b; --error: #f87171; --chart-1: #f97316; --chart-2: #14b8a6;
        --chart-3: #60a5fa; --chart-4: #eab308;
      }
    }
  </style>"""


def build() -> tuple[Path, Path]:
    root = Path(__file__).resolve().parent.parent
    bundle_json = json.dumps(
        json.loads((root / "data" / "all_cases.json").read_text(encoding="utf-8")),
        separators=(",", ":"),
    ).replace("</", "<\\/")
    config_js = (root / "src" / "config.js").read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    sql_js = (root / "src" / "sql-engine.js").read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    office_js = (root / "src" / "office3d.js").read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    app_js = (root / "src" / "app.js").read_text(encoding="utf-8").replace("</script>", "<\\/script>")

    host_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>The Attribution Detective — 3D Marketing Department Edition</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='6' fill='%231d4ed8'/><text x='16' y='22' text-anchor='middle' font-size='18' font-family='monospace' fill='white'>A</text></svg>" />
  <meta name="description" content="Walk through a 3D digital marketing office, help 6 colleagues behind their computers, and solve attribution mysteries in Dashboard Mode or SQL Analyst Mode." />
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased m-0 p-0">
  <div id="app-root"></div>
  <script>{config_js}</script>
  <script>window.__ATTRIBUTION_CASES__ = {bundle_json};</script>
  <script>{sql_js}</script>
  <script>{office_js}</script>
  <script>{app_js}</script>
  <script>window.initAttributionDetective(window.__ATTRIBUTION_CASES__);</script>
</body>
</html>
"""

    public_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>The Attribution Detective — 3D Marketing Department Edition</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='6' fill='%231d4ed8'/><text x='16' y='22' text-anchor='middle' font-size='18' font-family='monospace' fill='white'>A</text></svg>" />
  <meta name="description" content="Walk through a 3D digital marketing office, help 6 colleagues behind their computers, and solve attribution mysteries in Dashboard Mode or SQL Analyst Mode." />
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4" onerror="var s=document.createElement('script');s.src='https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js';document.head.appendChild(s);"></script>
{PUBLIC_THEME_STYLE}
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased m-0 p-0">
  <div id="app-root"></div>
  <script>{config_js}</script>
  <script>window.__ATTRIBUTION_CASES__ = {bundle_json};</script>
  <script>{sql_js}</script>
  <script>{office_js}</script>
  <script>{app_js}</script>
  <script>window.initAttributionDetective(window.__ATTRIBUTION_CASES__);</script>
</body>
</html>
"""

    dist_dir = root / "dist"
    dist_dir.mkdir(parents=True, exist_ok=True)
    host_out = dist_dir / "attribution_detective.html"
    public_out = dist_dir / "public_index.html"
    host_out.write_text(host_html, encoding="utf-8")
    public_out.write_text(public_html, encoding="utf-8")
    print(f"Built {host_out} ({len(host_html):,} bytes)")
    print(f"Built {public_out} ({len(public_html):,} bytes)")
    return host_out, public_out


if __name__ == "__main__":
    build()
