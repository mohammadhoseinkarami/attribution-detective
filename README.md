# The Attribution Detective — 3D Marketing Department Edition

An interactive 3D marketing data deduction game where you walk through a Digital Marketing Department, visit 6 colleagues behind their workstations, and reconcile conflicting **Ad Platform**, **Web Analytics**, **Stripe / CRM**, and **Release Changelog** data in either **Dashboard Mode** or **SQL Analyst Mode**.

## 1. Connect Email Capture to Your Google Sheet (~60 seconds)

Your private spreadsheet is already created:
- **Sheet:** `The Attribution Detective — Player Signups` (`https://docs.google.com/spreadsheets/d/10lS7cDvnzDqm9fM7Sm-xawSAujs5YxTuMbNUL3Oe5-8/edit`)
- **Tabs:** `Signups` (Timestamp, Email, Player Name, Role / Company, Entry Type, Cases Solved, Total Score, Budget Protected, Session ID) and `Summary` (live KPI formulas).

To activate live email + score logging from GitHub Pages:

1. Open your Google Sheet and click **Extensions → Apps Script**.
2. Delete any placeholder code in `Code.gs` and paste the entire contents of [`apps_script/Code.gs`](./apps_script/Code.gs).
3. Click **Save**, then **Deploy → New deployment → Select type: Web app**.
4. Set:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(players can submit signups without ever seeing your spreadsheet)*
5. Click **Deploy**, approve permissions once, and copy the resulting Web app URL (`https://script.google.com/macros/s/.../exec`).
6. Open [`src/config.js`](./src/config.js) and paste that URL into `webhookUrl`:
   ```js
   window.ATTRIBUTION_CONFIG = {
     webhookUrl: "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec",
     logGuestSessions: true,
     logCaseProgress: true,
   };
   ```

## 2. Publish Free on GitHub Pages

1. Push this directory (`attribution-detective/`) to a public GitHub repository (e.g., `attribution-detective`).
2. On GitHub, go to **Settings → Pages**.
3. Under **Build and deployment**, select:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` and folder `/ (root)`
4. Click **Save**. Within ~1 minute your live shareable link will be:
   ```
   https://mohammadhoseinkarami.github.io/attribution-detective/
   ```

## Local Development & Rebuilding Data

```bash
# Regenerate all 6 mathematically consistent cases & audit cross-tab totals
python3 generator/generate_data.py
python3 generator/verify_data.py

# Rebuild standalone HTML bundles (dist/attribution_detective.html & dist/public_index.html)
python3 scripts/build_standalone.py

# Run locally
python3 -m http.server 8000
```
