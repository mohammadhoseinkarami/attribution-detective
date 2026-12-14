/**
 * The Attribution Detective — Core Interactive Game UI + 3D Office Integration (v2)
 * Combines the 3D Digital Marketing Department floor (walk to 6 colleagues,
 * 1st-Person & 3D Overview camera toggle) with the upgraded Case Workstation
 * (3-Source Conflict Triage Cards, Interactive Area/Bar SVG Charts with live
 * hover readout, SQL Analyst Mode, 2-Tier Forensic Hints, and Post-Mortem).
 */

(function (globalScope) {
  "use strict";

  const STORAGE_KEY = "attribution_detective_progress_v1";
  const PLAYER_KEY = "attribution_detective_player_v1";

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCell(value, type) {
    if (value === null || value === undefined || value === "") return "—";
    if (type === "currency") {
      const n = Number(value);
      if (Number.isNaN(n)) return escapeHtml(value);
      const frac = Math.abs(n) < 100 && !Number.isInteger(n) ? 2 : 0;
      return "$" + n.toLocaleString("en-US", { minimumFractionDigits: frac, maximumFractionDigits: frac });
    }
    if (type === "percent") {
      const n = Number(value);
      return Number.isNaN(n) ? escapeHtml(value) : n.toFixed(1) + "%";
    }
    if (type === "roas") {
      const n = Number(value);
      return Number.isNaN(n) ? escapeHtml(value) : n.toFixed(2) + "x";
    }
    if (type === "number") {
      const n = Number(value);
      return Number.isNaN(n) ? escapeHtml(value) : Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(1);
    }
    return escapeHtml(value);
  }

  function formatCurrencyCompact(n) {
    return "$" + Math.round(Number(n) || 0).toLocaleString("en-US");
  }

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { solved: {} };
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? { solved: parsed.solved || {} } : { solved: {} };
    } catch {
      return { solved: {} };
    }
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {}
  }

  function generateSessionId() {
    return "ad_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function loadPlayer() {
    try {
      const raw = localStorage.getItem(PLAYER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            sessionId: parsed.sessionId || generateSessionId(),
            email: parsed.email || "",
            name: parsed.name || "",
            role: parsed.role || "",
            entryType: parsed.entryType || (parsed.email ? "Email Sign-In" : "Guest"),
            checkedIn: Boolean(parsed.checkedIn),
            createdAt: parsed.createdAt || new Date().toISOString(),
          };
        }
      }
    } catch {}
    return {
      sessionId: generateSessionId(),
      email: "",
      name: "",
      role: "",
      entryType: "Guest",
      checkedIn: false,
      createdAt: new Date().toISOString(),
    };
  }

  function savePlayer(player) {
    try {
      localStorage.setItem(PLAYER_KEY, JSON.stringify(player));
    } catch {}
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
  }

  function createGame(dataset) {
    const initialPlayer = loadPlayer();
    const state = {
      view: "office", // 'office' | 'case'
      cameraMode: "first_person",
      caseIdx: 0,
      mode: "dashboard",
      activeTabId: dataset.cases[0].tabs[0].id,
      briefExpanded: true,
      filterVal: "ALL",
      searchQuery: "",
      sortCol: null,
      sortDir: "asc",
      pinnedIds: [],
      selectedRootCause: "",
      selectedExecCall: "",
      attempts: 0,
      hintLevel: 0, // 0 = none, 1 = analytical nudge, 2 = exact smoking-gun guide
      usedAnalystMode: false,
      feedback: null,
      sqlText: dataset.cases[0].sql_starter_queries[0]?.sql || "",
      sqlResult: null,
      sqlError: null,
      sqlElapsedMs: null,
      elapsedSec: 0,
      showPostMortem: false,
      progress: loadProgress(),
      player: initialPlayer,
      showCheckIn: !initialPlayer.checkedIn,
      checkInError: "",
      syncStatus: "",
    };

    let timerHandle = null;
    let officeController = null;
    let officeMountEl = null;

    function totalScoreSum() {
      return Object.values(state.progress.solved).reduce((acc, s) => acc + (s.score || 0), 0);
    }

    function syncPlayerToSheet(reason) {
      const cfg = globalScope.ATTRIBUTION_CONFIG || {};
      const p = state.player;
      const isGuest = !p.email;
      if (isGuest && cfg.logGuestSessions === false) return;
      if (reason === "progress" && cfg.logCaseProgress === false) return;

      const payload = {
        timestamp: p.createdAt || new Date().toISOString(),
        email: p.email || "",
        name: p.name || "",
        role: p.role || "",
        entryType: p.email ? "Email Sign-In" : "Guest",
        casesSolved: Object.keys(state.progress.solved).length,
        totalScore: totalScoreSum(),
        budgetSaved: totalBudgetSaved(),
        sessionId: p.sessionId,
      };

      try {
        localStorage.setItem("attribution_detective_last_sync_v1", JSON.stringify(payload));
      } catch {}

      const url = String(cfg.webhookUrl || "").trim();
      if (!url || !/^https?:\/\//i.test(url)) return;

      // text/plain + no-cors avoids CORS preflight rejection on Google Apps Script Web Apps
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }

    function currentCase() {
      return dataset.cases[state.caseIdx];
    }

    function currentTab() {
      const c = currentCase();
      return c.tabs.find((t) => t.id === state.activeTabId) || c.tabs[0];
    }

    function getCaseTables(c) {
      const map = {};
      for (const t of c.tabs) map[t.table_name] = t.rows;
      return map;
    }

    function lookupRowMeta(c, rowId) {
      for (const tab of c.tabs) {
        const row = tab.rows.find((r) => r._id === rowId);
        if (row) return { tab, row };
      }
      return null;
    }

    function summarizeRow(tab, row) {
      return tab.columns.slice(0, 4).map((col) => formatCell(row[col.key], col.type)).join(" · ");
    }

    function totalBudgetSaved() {
      return Object.values(state.progress.solved).reduce((acc, s) => acc + (s.budgetSaved || 0), 0);
    }

    function resetTimer() {
      if (timerHandle) clearInterval(timerHandle);
      state.elapsedSec = 0;
      timerHandle = setInterval(() => {
        if (state.view === "case" && !state.showPostMortem) {
          state.elapsedSec += 1;
          const el = document.getElementById("case-timer-readout");
          if (el) el.textContent = formatTimer(state.elapsedSec);
        }
      }, 1000);
    }

    function openCase(idx) {
      state.view = "case";
      state.caseIdx = idx;
      const c = currentCase();
      state.activeTabId = c.tabs[0].id;
      state.briefExpanded = true;
      state.filterVal = "ALL";
      state.searchQuery = "";
      state.sortCol = null;
      state.sortDir = "asc";
      state.pinnedIds = [];
      state.selectedRootCause = "";
      state.selectedExecCall = "";
      state.attempts = 0;
      state.hintLevel = 0;
      state.usedAnalystMode = state.mode === "analyst";
      state.feedback = null;
      state.sqlText = c.sql_starter_queries[0]?.sql || `SELECT * FROM ${c.tabs[0].table_name};`;
      state.sqlResult = null;
      state.sqlError = null;
      state.sqlElapsedMs = null;
      state.showPostMortem = false;
      if (officeController) officeController.setPaused(true);
      resetTimer();
      render();
    }

    function returnToOffice(walkToIdx = null) {
      state.view = "office";
      render();
      if (officeController) {
        officeController.setPaused(false);
        if (walkToIdx !== null && walkToIdx !== undefined) {
          officeController.walkToColleague(walkToIdx, false);
        }
      }
    }

    function togglePin(rowId) {
      if (!rowId) return;
      const existing = state.pinnedIds.indexOf(rowId);
      if (existing >= 0) {
        state.pinnedIds.splice(existing, 1);
      } else {
        if (state.pinnedIds.length >= 2) state.pinnedIds.shift();
        state.pinnedIds.push(rowId);
      }
      state.feedback = null;
      renderCaseShell();
    }

    function evaluateEvidencePins(c, pinnedIds) {
      if (pinnedIds.length < 2) return false;
      const [gA, gB] = c.solution.evidence_groups;
      const setA = new Set(gA);
      const setB = new Set(gB);
      return (setA.has(pinnedIds[0]) && setB.has(pinnedIds[1])) || (setA.has(pinnedIds[1]) && setB.has(pinnedIds[0]));
    }

    function submitDiagnosis() {
      const c = currentCase();
      state.attempts += 1;
      const causeOk = state.selectedRootCause === c.solution.root_cause;
      const evidenceOk = evaluateEvidencePins(c, state.pinnedIds);
      const callOk = state.selectedExecCall === c.solution.executive_call;

      if (causeOk && evidenceOk && callOk) {
        const accuracyScore = Math.max(55, 100 - (state.attempts - 1) * 15 - state.hintLevel * 5);
        const speedBonus = state.elapsedSec <= c.target_time_sec ? 15 : 5;
        const sqlBonus = state.usedAnalystMode ? 10 : 0;
        const totalScore = Math.min(100, Math.round(accuracyScore * 0.85 + speedBonus + sqlBonus));
        const stars = state.attempts === 1 && state.hintLevel === 0 ? 3 : state.attempts <= 2 ? 2 : 1;

        const prev = state.progress.solved[c.id];
        state.progress.solved[c.id] = {
          stars: Math.max(stars, prev?.stars || 0),
          score: Math.max(totalScore, prev?.score || 0),
          budgetSaved: c.budget_at_stake,
          timeSec: state.elapsedSec,
          attempts: state.attempts,
          hintsUsed: state.hintLevel,
          usedSql: state.usedAnalystMode,
        };
        saveProgress(state.progress);
        syncPlayerToSheet("progress");
        state.feedback = null;
        state.showPostMortem = true;
        renderOfficeHeader();
        renderCaseShell();
        return;
      }

      const missing = [];
      if (!causeOk) missing.push("Root Cause");
      if (!evidenceOk) missing.push("Smoking Gun Evidence (2 conflicting rows)");
      if (!callOk) missing.push("Executive Call");

      let detail = `Lock rejected — verify: ${missing.join(", ")}.`;
      if (causeOk && callOk && !evidenceOk) {
        detail = "Your Root Cause and Executive Call are spot-on, but your 2 pinned rows don't form a complete cross-tab contradiction yet.";
      } else if (causeOk && evidenceOk && !callOk) {
        detail = "Your diagnosis and smoking-gun evidence are airtight — now pick the proportional Executive Call (avoid overreacting or approving bad spend).";
      } else if (!causeOk && evidenceOk) {
        detail = "You pinned the right smoking-gun evidence! Look closely at what mechanism explains those two rows.";
      }

      state.feedback = { locks: { cause: causeOk, evidence: evidenceOk, call: callOk }, message: detail };
      renderCaseShell();
    }

    function executeSQL() {
      const c = currentCase();
      const t0 = performance.now();
      try {
        state.sqlResult = globalScope.AttributionSQL.runSQL(state.sqlText, getCaseTables(c));
        state.sqlError = null;
        state.sqlElapsedMs = Math.max(0.1, performance.now() - t0).toFixed(1);
        state.usedAnalystMode = true;
      } catch (err) {
        state.sqlResult = null;
        state.sqlError = err.message || String(err);
        state.sqlElapsedMs = null;
      }
      renderCaseShell();
    }

    function renderBadge(val) {
      const s = String(val || "");
      const low = s.toLowerCase();
      let cls = "bg-[var(--secondary)] text-[var(--secondary-foreground)] border-[var(--border)]";
      if (low === "high" || low === "paused" || low === "unverified" || low.includes("extension")) {
        cls = "bg-[var(--error)]/15 text-[var(--error)] border-[var(--error)]/30";
      } else if (low === "medium") {
        cls = "bg-[var(--warning)]/15 text-[var(--warning)] border-[var(--warning)]/30";
      } else if (low === "active" || low === "verified" || low === "low" || low === "#1") {
        cls = "bg-[var(--success)]/15 text-[var(--success)] border-[var(--success)]/30";
      }
      return `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${cls}">${escapeHtml(s)}</span>`;
    }

    function renderConflictCards(c) {
      if (!c.conflict_cards || !c.conflict_cards.length) return "";
      const cards = c.conflict_cards.map((card) => {
        const dotCls =
          card.tone === "danger"
            ? "bg-[var(--error)]"
            : card.tone === "warn"
            ? "bg-[var(--warning)]"
            : "bg-[var(--success)]";
        const valCls =
          card.tone === "danger"
            ? "text-[var(--error)]"
            : card.tone === "warn"
            ? "text-[var(--warning)]"
            : "text-[var(--success)]";
        return `
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5">
            <div class="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
              <span class="inline-block w-2 h-2 rounded-full ${dotCls}"></span>
              <span class="font-medium">${escapeHtml(card.source)}</span>
            </div>
            <div class="text-xs sm:text-sm font-mono font-bold mt-0.5 ${valCls}">${escapeHtml(card.metric)}</div>
            <div class="text-xs text-[var(--muted-foreground)] mt-0.5">${escapeHtml(card.note)}</div>
          </div>
        `;
      }).join("");
      return `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[var(--border)]">${cards}</div>`;
    }

    function renderChart(c, tab) {
      if (!tab.chart) return "";
      const cfg = tab.chart;
      const tables = getCaseTables(c);
      const width = 680;
      const height = 228;
      const pad = { top: 28, right: 22, bottom: 38, left: 58 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;

      if (cfg.type === "dual_line") {
        const seriesData = cfg.series.map((s) => {
          let rows = tables[s.table] || [];
          if (s.filter) rows = rows.filter((r) => Object.entries(s.filter).every(([k, v]) => r[k] === v));
          return { ...s, points: rows.map((r) => ({ x: String(r[cfg.x_key]), y: Number(r[s.y_key]) || 0 })) };
        });
        const xLabels = seriesData[0]?.points.map((p) => p.x) || [];
        if (!xLabels.length) return "";
        const allY = seriesData.flatMap((s) => s.points.map((p) => p.y));
        const rawMax = Math.max(...allY, 1) * 1.12;
        const mag = Math.pow(10, Math.floor(Math.log10(rawMax)));
        const niceStep = rawMax / mag <= 2 ? mag * 0.5 : rawMax / mag <= 5 ? mag : mag * 2;
        const maxY = Math.ceil(rawMax / niceStep) * niceStep;
        const minY = Math.min(0, ...allY);
        const rangeY = maxY - minY || 1;
        const xPos = (idx) => pad.left + (xLabels.length === 1 ? plotW / 2 : (idx / (xLabels.length - 1)) * plotW);
        const yPos = (val) => pad.top + plotH - ((val - minY) / rangeY) * plotH;

        const gridLines = [0, 0.25, 0.5, 0.75, 1].map((f) => {
          const val = minY + rangeY * f;
          const y = yPos(val);
          const lbl = val >= 1000 ? `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k` : Number.isInteger(val) ? String(val) : val.toFixed(1);
          return `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 3"/><text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="var(--muted-foreground)" font-size="12" font-family="ui-monospace,monospace">${lbl}</text>`;
        }).join("");

        let hiSvg = "";
        if (cfg.highlight_x) {
          const hiIdx = xLabels.indexOf(cfg.highlight_x);
          if (hiIdx >= 0) {
            const hx = xPos(hiIdx);
            const bandW = width - pad.right - hx;
            hiSvg = `
              <rect x="${hx}" y="${pad.top}" width="${Math.max(0, bandW)}" height="${plotH}" fill="var(--warning)" opacity="0.06"/>
              <line x1="${hx}" y1="${pad.top}" x2="${hx}" y2="${pad.top + plotH}" stroke="var(--warning)" stroke-width="1.6" stroke-dasharray="4 3"/>
              <text x="${Math.min(hx + 6, width - 120)}" y="${pad.top + 14}" fill="var(--warning)" font-size="12" font-weight="700">${escapeHtml(cfg.highlight_label || cfg.highlight_x)}</text>
            `;
          }
        }

        const defsSvg = seriesData.map((s, si) => `
          <linearGradient id="areaGrad_${si}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${s.color}" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="${s.color}" stop-opacity="0.01"/>
          </linearGradient>
        `).join("");

        const baseY = yPos(minY);
        const linesSvg = seriesData.map((s, si) => {
          const ptsArr = s.points.map((p, idx) => `${xPos(idx).toFixed(1)},${yPos(p.y).toFixed(1)}`);
          const areaPts = `${xPos(0).toFixed(1)},${baseY.toFixed(1)} ${ptsArr.join(" ")} ${xPos(s.points.length - 1).toFixed(1)},${baseY.toFixed(1)}`;
          const dots = s.points.map((p, idx) => {
            const tip = `${s.label} (${p.x}): ${p.y.toLocaleString("en-US")}`;
            return `<circle cx="${xPos(idx).toFixed(1)}" cy="${yPos(p.y).toFixed(1)}" r="5" fill="${s.color}" stroke="var(--card)" stroke-width="2" class="cursor-pointer" data-chart-tip="${escapeHtml(tip)}"><title>${escapeHtml(tip)}</title></circle>`;
          }).join("");
          return `
            <polygon points="${areaPts}" fill="url(#areaGrad_${si})"/>
            <polyline fill="none" stroke="${s.color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="${ptsArr.join(" ")}"/>
            ${dots}
          `;
        }).join("");

        const xStep = xLabels.length > 8 ? 2 : 1;
        const xTicksSvg = xLabels.map((lbl, idx) => (idx % xStep !== 0 && idx !== xLabels.length - 1) ? "" : `<text x="${xPos(idx)}" y="${height - 10}" text-anchor="middle" fill="var(--muted-foreground)" font-size="12" font-family="ui-monospace,monospace">${escapeHtml(lbl.startsWith("2026-") ? lbl.slice(5) : lbl)}</text>`).join("");
        const legendHtml = seriesData.map((s) => `<span class="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]"><span class="inline-block w-2.5 h-2.5 rounded-full" style="background:${s.color}"></span>${escapeHtml(s.label)}</span>`).join("");

        return `
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5 mb-4">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div class="text-xs font-semibold tracking-tight text-[var(--foreground)]">${escapeHtml(cfg.title)}</div>
              <div class="flex flex-wrap items-center gap-3">
                <span id="chart-hover-readout" class="text-xs font-mono text-[var(--primary)]">Hover points to inspect</span>
                ${legendHtml}
              </div>
            </div>
            <div class="w-full overflow-x-auto">
              <svg viewBox="0 0 ${width} ${height}" class="w-full min-w-[460px] h-auto block" role="img" aria-label="${escapeHtml(cfg.title)}">
                <defs>${defsSvg}</defs>
                ${gridLines}
                ${hiSvg}
                ${linesSvg}
                ${xTicksSvg}
              </svg>
            </div>
          </div>
        `;
      }

      if (cfg.type === "bar") {
        let rows = tab.rows;
        if (cfg.filter) rows = rows.filter((r) => Object.entries(cfg.filter).every(([k, v]) => r[k] === v));
        if (!rows.length) return "";
        const vals = rows.map((r) => Number(r[cfg.y_key]) || 0);
        const maxY = Math.max(...vals, 1) * 1.16;
        const barSlot = plotW / rows.length;
        const barW = Math.min(52, Math.max(18, barSlot * 0.56));

        const gridLines = [0, 0.5, 1].map((f) => {
          const val = maxY * f;
          const y = pad.top + plotH - f * plotH;
          const lbl = val >= 1000 ? `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k` : Math.round(val).toString();
          return `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 3"/><text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" fill="var(--muted-foreground)" font-size="12" font-family="ui-monospace,monospace">${lbl}</text>`;
        }).join("");

        const barsSvg = rows.map((r, idx) => {
          const val = Number(r[cfg.y_key]) || 0;
          const h = Math.max(2, (val / maxY) * plotH);
          const x = pad.left + idx * barSlot + (barSlot - barW) / 2;
          const y = pad.top + plotH - h;
          const rawLbl = String(r[cfg.x_key] || "");
          let shortLbl = rawLbl.startsWith("2026-") ? rawLbl.slice(5) : rawLbl;
          if (shortLbl.length > 15) {
            shortLbl = shortLbl.replace(/^Affiliate \((.+)\)$/, (_, inner) => `Aff: ${inner.slice(0, 9)}`).replace(/^Display /, "Disp. ").replace(/^Unclaimed /, "");
            if (shortLbl.length > 15) shortLbl = shortLbl.slice(0, 14) + "…";
          }
          const valLbl = val >= 1000 ? `${(val / 1000).toFixed(1)}k` : Number.isInteger(val) ? String(val) : val.toFixed(1);
          const tip = `${rawLbl}: ${val.toLocaleString("en-US")}`;
          return `
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${cfg.color || 'var(--chart-1)'}" opacity="0.92" class="cursor-pointer transition-opacity hover:opacity-100" data-chart-tip="${escapeHtml(tip)}">
              <title>${escapeHtml(tip)}</title>
            </rect>
            <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="var(--foreground)" font-size="12" font-family="ui-monospace,monospace">${valLbl}</text>
            <text x="${(x + barW / 2).toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="var(--muted-foreground)" font-size="12">${escapeHtml(shortLbl)}</text>
          `;
        }).join("");

        return `
          <div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3.5 mb-4">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div class="text-xs font-semibold tracking-tight text-[var(--foreground)]">${escapeHtml(cfg.title)}</div>
              <span id="chart-hover-readout" class="text-xs font-mono text-[var(--primary)]">Hover bars to inspect</span>
            </div>
            <div class="w-full overflow-x-auto">
              <svg viewBox="0 0 ${width} ${height}" class="w-full min-w-[460px] h-auto block" role="img" aria-label="${escapeHtml(cfg.title)}">
                ${gridLines}
                ${barsSvg}
              </svg>
            </div>
          </div>
        `;
      }
      return "";
    }

    function renderDashboardView(c) {
      const tab = currentTab();
      const filterValues = tab.filter_col ? Array.from(new Set(tab.rows.map((r) => String(r[tab.filter_col])))) : [];
      let rows = [...tab.rows];
      if (tab.filter_col && state.filterVal !== "ALL") rows = rows.filter((r) => String(r[tab.filter_col]) === state.filterVal);
      if (state.searchQuery.trim()) {
        const q = state.searchQuery.trim().toLowerCase();
        rows = rows.filter((r) => tab.columns.some((col) => String(r[col.key] ?? "").toLowerCase().includes(q)));
      }
      if (state.sortCol) {
        const dir = state.sortDir === "asc" ? 1 : -1;
        rows.sort((a, b) => (typeof a[state.sortCol] === "number" && typeof b[state.sortCol] === "number")
          ? (a[state.sortCol] - b[state.sortCol]) * dir
          : String(a[state.sortCol] ?? "").localeCompare(String(b[state.sortCol] ?? "")) * dir);
      }

      const tabsNav = c.tabs.map((t) => {
        const isActive = t.id === tab.id;
        const pinCount = t.rows.filter((r) => state.pinnedIds.includes(r._id)).length;
        return `<button data-action="select-tab" data-tab-id="${escapeHtml(t.id)}" class="px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${isActive ? "border-[var(--primary)] text-[var(--foreground)]" : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}"><span>${escapeHtml(t.label)}</span>${pinCount > 0 ? `<span class="px-1.5 rounded-full text-xs font-mono bg-[var(--primary)] text-[var(--primary-foreground)]">${pinCount}</span>` : ""}</button>`;
      }).join("");

      const filterControl = filterValues.length > 0
        ? `<label class="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]"><span>Filter:</span><select id="tab-filter-select" class="text-xs rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] px-2 py-1"><option value="ALL" ${state.filterVal === "ALL" ? "selected" : ""}>All (${tab.rows.length})</option>${filterValues.map((v) => `<option value="${escapeHtml(v)}" ${state.filterVal === v ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}</select></label>`
        : "";

      const headersHtml = tab.columns.map((col) => {
        const arrow = state.sortCol === col.key ? (state.sortDir === "asc" ? " ▲" : " ▼") : "";
        const align = ["currency", "number", "percent", "roas"].includes(col.type) ? "text-right" : "text-left";
        return `<th class="px-2.5 py-2 text-xs font-semibold text-[var(--muted-foreground)] whitespace-nowrap cursor-pointer select-none hover:text-[var(--foreground)] ${align}" data-action="sort-col" data-col="${escapeHtml(col.key)}">${escapeHtml(col.label)}${arrow}</th>`;
      }).join("");

      const rowsHtml = rows.map((row) => {
        const isPinned = state.pinnedIds.includes(row._id);
        const cells = tab.columns.map((col) => {
          const val = row[col.key];
          const isNum = ["currency", "number", "percent", "roas"].includes(col.type);
          if (col.type === "badge") return `<td class="px-2.5 py-2 text-xs whitespace-nowrap">${renderBadge(val)}</td>`;
          if (col.type === "code") return `<td class="px-2.5 py-2 text-xs font-mono whitespace-nowrap text-[var(--foreground)]">${escapeHtml(val)}</td>`;
          return `<td class="px-2.5 py-2 text-xs ${isNum ? "text-right font-mono tabular-nums whitespace-nowrap" : "text-left"} text-[var(--foreground)]">${formatCell(val, col.type)}</td>`;
        }).join("");
        return `<tr class="border-t border-[var(--border)] transition-colors ${isPinned ? "bg-[var(--primary)]/10" : "hover:bg-[var(--secondary)]/50"}"><td class="px-2 py-2 whitespace-nowrap"><button data-action="toggle-pin" data-row-id="${escapeHtml(row._id)}" class="px-2 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${isPinned ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]" : "bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:text-[var(--foreground)]"}">${isPinned ? "Pinned ✓" : "Pin"}</button></td>${cells}</tr>`;
      }).join("");

      return `<div><div class="flex items-center overflow-x-auto border-b border-[var(--border)] mb-3 gap-1">${tabsNav}</div><div class="flex flex-wrap items-center justify-between gap-2 mb-3"><p class="text-xs text-[var(--muted-foreground)]">${escapeHtml(tab.description)}</p><div class="flex flex-wrap items-center gap-2">${filterControl}<input id="tab-search-input" type="text" value="${escapeHtml(state.searchQuery)}" placeholder="Search rows…" class="text-xs rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] placeholder:text-[var(--placeholder)] px-2.5 py-1 w-36"/></div></div>${renderChart(c, tab)}<div class="rounded-lg border border-[var(--border)] bg-[var(--card)] overflow-hidden"><div class="overflow-x-auto"><table class="w-full border-collapse"><thead class="bg-[var(--secondary)]/60"><tr><th class="px-2 py-2 text-left text-xs font-semibold text-[var(--muted-foreground)] w-20">Evidence</th>${headersHtml}</tr></thead><tbody>${rowsHtml || `<tr><td colspan="${tab.columns.length + 1}" class="px-4 py-6 text-center text-xs text-[var(--muted-foreground)]">No rows match the current filter.</td></tr>`}</tbody></table></div></div><p class="mt-2 text-xs text-[var(--muted-foreground)]">Tip: Click <strong>Pin</strong> on 2 anomalous rows across conflicting tabs to lock your Smoking Gun evidence.</p></div>`;
    }

    function renderAnalystView(c) {
      const schemaHtml = c.tabs.map((t) => `<button data-action="sql-preview-table" data-table="${escapeHtml(t.table_name)}" class="text-left p-2.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:border-[var(--primary)] transition-colors cursor-pointer"><div class="flex items-center justify-between gap-2"><span class="text-xs font-mono font-semibold text-[var(--primary)]">${escapeHtml(t.table_name)}</span><span class="text-xs font-mono text-[var(--muted-foreground)]">${t.rows.length} rows</span></div><div class="text-xs font-mono text-[var(--muted-foreground)] mt-1 truncate">${escapeHtml(t.columns.map((col) => col.key).join(", "))}</div></button>`).join("");
      const startersHtml = c.sql_starter_queries.map((q, idx) => `<button data-action="load-starter-sql" data-idx="${idx}" class="px-2.5 py-1 rounded text-xs border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--primary)] transition-colors cursor-pointer">${escapeHtml(q.label)}</button>`).join("");

      let outputHtml = `<div class="rounded-lg border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--muted-foreground)]">Click <strong>Run Query</strong> (or press <kbd class="px-1.5 py-0.5 rounded border border-[var(--border)] font-mono">Ctrl+Enter</kbd>) to execute SQL across this case's live tables.</div>`;
      if (state.sqlError) {
        outputHtml = `<div class="rounded-lg border border-[var(--error)]/40 bg-[var(--error)]/10 p-3 text-xs font-mono text-[var(--error)]">SQL Error: ${escapeHtml(state.sqlError)}</div>`;
      } else if (state.sqlResult) {
        const { columns, rows, sourceIds } = state.sqlResult;
        const canPin = sourceIds.some((ids) => ids && ids.length > 0);
        const thead = columns.map((col) => `<th class="px-2.5 py-2 text-left text-xs font-mono font-semibold text-[var(--muted-foreground)] whitespace-nowrap">${escapeHtml(col)}</th>`).join("");
        const tbody = rows.map((r, rIdx) => {
          const sids = sourceIds[rIdx] || [];
          const pinBtns = canPin ? `<td class="px-2 py-2 whitespace-nowrap"><div class="flex items-center gap-1">${sids.map((entry, i) => {
            const sid = typeof entry === "string" ? entry : entry.id;
            const alias = typeof entry === "string" ? null : entry.alias;
            const isPinned = state.pinnedIds.includes(sid);
            const lbl = sids.length > 1 ? (isPinned ? `${alias || i + 1} ✓` : `Pin ${alias || i + 1}`) : (isPinned ? "Pinned ✓" : "Pin");
            return `<button data-action="toggle-pin" data-row-id="${escapeHtml(sid)}" class="px-2 py-0.5 rounded text-xs font-medium border cursor-pointer ${isPinned ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]" : "bg-[var(--background)] text-[var(--muted-foreground)] border-[var(--border)] hover:text-[var(--foreground)]"}">${escapeHtml(lbl)}</button>`;
          }).join("")}</div></td>` : "";
          const cells = columns.map((col) => `<td class="px-2.5 py-2 text-xs font-mono tabular-nums ${typeof r[col] === "number" ? "text-right" : "text-left"} text-[var(--foreground)] whitespace-nowrap">${r[col] == null ? "NULL" : escapeHtml(r[col])}</td>`).join("");
          return `<tr class="border-t border-[var(--border)] hover:bg-[var(--secondary)]/40">${pinBtns}${cells}</tr>`;
        }).join("");
        outputHtml = `<div class="rounded-lg border border-[var(--border)] bg-[var(--card)] overflow-hidden"><div class="px-3 py-2 bg-[var(--secondary)]/60 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]"><span><strong>${rows.length}</strong> row${rows.length === 1 ? "" : "s"} returned in ${state.sqlElapsedMs} ms</span><span>${canPin ? "Pin underlying source rows directly from your SQL output" : "Aggregated query (run a non-grouped SELECT/JOIN to pin individual rows)"}</span></div><div class="overflow-x-auto"><table class="w-full border-collapse"><thead class="bg-[var(--secondary)]/40"><tr>${canPin ? `<th class="px-2 py-2 text-left text-xs font-semibold text-[var(--muted-foreground)]">Evidence</th>` : ""}${thead}</tr></thead><tbody>${tbody || `<tr><td colspan="${columns.length + 1}" class="px-4 py-6 text-center text-xs text-[var(--muted-foreground)]">Query returned 0 rows.</td></tr>`}</tbody></table></div></div>`;
      }

      return `<div class="space-y-3"><div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${schemaHtml}</div><div class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3"><div class="flex flex-wrap items-center justify-between gap-2 mb-2"><span class="text-xs font-semibold text-[var(--foreground)]">SQL Workbench (In-Browser Engine)</span><div class="flex flex-wrap items-center gap-1.5"><span class="text-xs text-[var(--muted-foreground)]">Starter queries:</span>${startersHtml}</div></div><textarea id="sql-editor" rows="5" spellcheck="false" class="w-full rounded border border-[var(--border)] bg-[var(--background)] text-[var(--code-foreground)] font-mono text-xs p-2.5 focus:outline-none focus:border-[var(--primary)]">${escapeHtml(state.sqlText)}</textarea><div class="flex flex-wrap items-center justify-between gap-2 mt-2"><span class="text-xs text-[var(--muted-foreground)]">Supports JOIN, LEFT JOIN, WHERE, GROUP BY, HAVING, CASE WHEN, SUM/AVG/COUNT/ROUND, ORDER BY, LIMIT.</span><button id="run-sql-btn" data-action="run-sql" class="px-3.5 py-1.5 rounded text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer">Run Query (Ctrl+Enter)</button></div></div>${outputHtml}</div>`;
    }

    function renderDeductionPanel(c) {
      const pinnedCards = [0, 1].map((slot) => {
        const rid = state.pinnedIds[slot];
        if (!rid) return `<div class="rounded border border-dashed border-[var(--border)] p-2.5 text-xs text-[var(--muted-foreground)]">Smoking Gun #${slot + 1} — Click <strong>Pin</strong> on a table row</div>`;
        const meta = lookupRowMeta(c, rid);
        return `<div class="rounded border border-[var(--primary)]/40 bg-[var(--primary)]/10 p-2.5 text-xs flex items-start justify-between gap-2"><div class="min-w-0"><div class="font-semibold text-[var(--primary)]">${escapeHtml(meta?.tab.label || "Evidence")}</div><div class="text-[var(--foreground)] font-mono truncate mt-0.5">${meta ? summarizeRow(meta.tab, meta.row) : escapeHtml(rid)}</div></div><button data-action="toggle-pin" data-row-id="${escapeHtml(rid)}" class="text-xs text-[var(--muted-foreground)] hover:text-[var(--error)] px-1 cursor-pointer" title="Unpin">✕</button></div>`;
      }).join("");

      let feedbackHtml = "";
      if (state.feedback) {
        const { locks, message } = state.feedback;
        const badge = (ok, lbl) => `<span class="px-2 py-0.5 rounded text-xs font-medium border ${ok ? "bg-[var(--success)]/15 text-[var(--success)] border-[var(--success)]/30" : "bg-[var(--error)]/15 text-[var(--error)] border-[var(--error)]/30"}">${ok ? "✓" : "✕"} ${lbl}</span>`;
        feedbackHtml = `<div class="rounded-lg border border-[var(--warning)]/40 bg-[var(--warning)]/10 p-3 space-y-2"><div class="flex flex-wrap gap-1.5">${badge(locks.cause, "Root Cause")}${badge(locks.evidence, "Smoking Gun")}${badge(locks.call, "Executive Call")}</div><p class="text-xs text-[var(--foreground)] leading-relaxed">${escapeHtml(message)}</p></div>`;
      }

      // 2-tier optional Forensic Hint drawer
      let hintHtml = "";
      if (state.hintLevel === 0) {
        hintHtml = `<div class="flex items-center justify-between pt-1"><span class="text-xs text-[var(--muted-foreground)]">Stuck on a contradiction?</span><button data-action="next-hint" class="text-xs underline text-[var(--link)] hover:opacity-80 cursor-pointer">Forensic Nudge (Tier 1)</button></div>`;
      } else if (state.hintLevel === 1) {
        hintHtml = `
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <strong class="text-[var(--primary)]">Analytical Nudge (1/2)</strong>
              <button data-action="next-hint" class="underline text-[var(--link)] hover:opacity-80 cursor-pointer">Reveal Smoking Gun Guide</button>
            </div>
            <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${escapeHtml(c.solution.nudge_hint || c.solution.evidence_hint)}</p>
          </div>
        `;
      } else {
        hintHtml = `
          <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 space-y-1.5">
            <strong class="text-xs text-[var(--primary)]">Smoking Gun Guide (2/2)</strong>
            <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">${escapeHtml(c.solution.evidence_hint)}</p>
          </div>
        `;
      }

      const canSubmit = state.selectedRootCause && state.pinnedIds.length === 2 && state.selectedExecCall;
      return `
        <aside class="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 space-y-4 lg:sticky lg:top-4">
          <div class="border-b border-[var(--border)] pb-2.5 flex items-center justify-between">
            <div>
              <h2 class="text-sm font-semibold text-[var(--foreground)]">3-Part Deduction Lock</h2>
              <p class="text-xs text-[var(--muted-foreground)]">Reconcile the contradiction before sign-off</p>
            </div>
            <span class="text-xs font-mono text-[var(--muted-foreground)]">Att: ${state.attempts}</span>
          </div>

          <div class="space-y-1.5">
            <label for="root-cause-select" class="block text-xs font-semibold text-[var(--foreground)]">1. Root Cause Mechanism</label>
            <select id="root-cause-select" class="w-full text-xs rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] p-2">
              <option value="">Select diagnosed failure mode…</option>
              ${dataset.root_causes.map((rc) => `<option value="${escapeHtml(rc.id)}" ${state.selectedRootCause === rc.id ? "selected" : ""}>${escapeHtml(rc.label)}</option>`).join("")}
            </select>
            ${state.selectedRootCause ? `<p class="text-xs text-[var(--muted-foreground)]">${escapeHtml(dataset.root_causes.find((r) => r.id === state.selectedRootCause)?.short || "")}</p>` : ""}
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--foreground)]">2. Smoking Gun Evidence</span>
              <span class="text-xs font-mono text-[var(--muted-foreground)]">${state.pinnedIds.length}/2 pinned</span>
            </div>
            <div class="space-y-2">${pinnedCards}</div>
          </div>

          <div class="space-y-1.5">
            <label for="exec-call-select" class="block text-xs font-semibold text-[var(--foreground)]">3. Immediate Executive Call</label>
            <select id="exec-call-select" class="w-full text-xs rounded border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] p-2">
              <option value="">Choose immediate business action…</option>
              ${dataset.executive_calls.map((ec) => `<option value="${escapeHtml(ec.id)}" ${state.selectedExecCall === ec.id ? "selected" : ""}>${escapeHtml(ec.label)}</option>`).join("")}
            </select>
          </div>

          ${feedbackHtml}

          <button id="submit-diagnosis-btn" data-action="submit-diagnosis" ${canSubmit ? "" : "disabled"} class="w-full py-2.5 px-4 rounded-md text-xs font-semibold transition-all ${canSubmit ? "bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer" : "bg-[var(--secondary)] text-[var(--muted-foreground)] cursor-not-allowed opacity-70"}">
            ${canSubmit ? "Submit 3-Part Diagnosis" : "Complete All 3 Locks to Submit"}
          </button>

          ${hintHtml}
        </aside>
      `;
    }

    function renderPostMortem(c) {
      const pm = c.solution.post_mortem;
      const rec = state.progress.solved[c.id] || { stars: 3, score: 100, budgetSaved: c.budget_at_stake, timeSec: state.elapsedSec, attempts: state.attempts, hintsUsed: 0, usedSql: false };
      const starStr = "★".repeat(rec.stars) + "☆".repeat(3 - rec.stars);
      const maxBar = Math.max(pm.claimed_value, pm.true_value, pm.misattributed_value, 1);
      const barRow = (label, val, color, isCount) => `<div class="space-y-1"><div class="flex justify-between text-xs"><span class="text-[var(--muted-foreground)]">${escapeHtml(label)}</span><span class="font-mono font-semibold text-[var(--foreground)]">${isCount ? val.toLocaleString("en-US") : formatCurrencyCompact(val)}</span></div><div class="h-2.5 w-full rounded bg-[var(--secondary)] overflow-hidden"><div class="h-full rounded" style="width:${Math.max(4, Math.min(100, Math.round((val / maxBar) * 100)))}%;background:${color}"></div></div></div>`;

      const nextIdx = state.caseIdx + 1;
      const hasNext = nextIdx < dataset.cases.length;
      const nextColleague = hasNext && globalScope.Office3D ? globalScope.Office3D.COLLEAGUE_PROFILES[nextIdx] : null;
      const badges = [];
      if (rec.attempts === 1 && !rec.hintsUsed) badges.push("Master Detective");
      if (rec.usedSql) badges.push("SQL Investigator");

      return `
        <section class="rounded-xl border-2 border-[var(--success)]/50 bg-[var(--card)] p-5 space-y-5">
          <div class="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <div class="flex flex-wrap items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-[var(--success)]">
                <span class="px-2 py-0.5 rounded border border-[var(--success)]/40 bg-[var(--success)]/15">CASE ${c.number} CLOSED</span>
                <span>${starStr}</span>
                ${badges.map((b) => `<span class="px-2 py-0.5 rounded bg-[var(--primary)]/15 text-[var(--primary)] border border-[var(--primary)]/30 normal-case font-sans">${b}</span>`).join("")}
              </div>
              <h2 class="text-lg font-bold text-[var(--foreground)] mt-1.5">${escapeHtml(c.title)} — Forensic Post-Mortem</h2>
              <p class="text-xs text-[var(--muted-foreground)] mt-0.5">Verified Root Cause: <strong class="text-[var(--foreground)]">${escapeHtml(dataset.root_causes.find((r) => r.id === c.solution.root_cause)?.label || "")}</strong></p>
            </div>
            <div class="flex flex-wrap gap-2">
              <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-right"><div class="text-xs text-[var(--muted-foreground)]">Budget Saved</div><div class="text-sm font-mono font-bold text-[var(--success)]">${formatCurrencyCompact(c.budget_at_stake)}</div></div>
              <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-right"><div class="text-xs text-[var(--muted-foreground)]">Impact Score</div><div class="text-sm font-mono font-bold text-[var(--foreground)]">${rec.score}/100</div></div>
              <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-right"><div class="text-xs text-[var(--muted-foreground)]">Time / Att</div><div class="text-sm font-mono font-bold text-[var(--foreground)]">${formatTimer(rec.timeSec)} · ${rec.attempts}x</div></div>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 space-y-3">
              <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Underlying Math Reconciliation</div>
              ${barRow(pm.claimed_metric_label, pm.claimed_value, "var(--chart-1)", false)}
              ${barRow(pm.true_metric_label, pm.true_value, "var(--chart-2)", false)}
              ${barRow(pm.misattributed_label, pm.misattributed_value, "var(--warning)", pm.misattributed_label.toLowerCase().includes("leads"))}
              <div class="pt-2 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)]">Bottom Line: <strong class="text-[var(--foreground)] font-mono">${escapeHtml(pm.true_roas)}</strong></div>
            </div>
            <div class="rounded-lg border border-[var(--border)] bg-[var(--background)] p-4 space-y-2.5">
              <div class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Why This Trap Happens in Real Companies</div>
              ${pm.breakdown.map((line, idx) => `<p class="text-xs text-[var(--foreground)] leading-relaxed"><span class="font-mono font-semibold text-[var(--primary)] mr-1">${idx + 1}.</span>${escapeHtml(line)}</p>`).join("")}
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div class="flex flex-wrap items-center gap-2">
              <button data-action="return-office" class="px-3.5 py-2 rounded text-xs font-semibold border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)] cursor-pointer">← Back to 3D Office</button>
              <button data-action="review-evidence" class="px-3.5 py-2 rounded text-xs font-medium border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">Re-inspect Evidence</button>
            </div>
            ${
              hasNext
                ? `<button data-action="walk-next-colleague" data-case-idx="${nextIdx}" class="px-4 py-2 rounded text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 cursor-pointer">
                    Walk to ${escapeHtml(nextColleague ? nextColleague.name : `Colleague #${nextIdx + 1}`)} (Case #${nextIdx + 1}) →
                  </button>`
                : `<div class="text-xs font-semibold text-[var(--success)]">All 6 Colleagues Helped! Total Budget Protected: ${formatCurrencyCompact(totalBudgetSaved())}</div>`
            }
          </div>
        </section>
      `;
    }

    function renderOfficeHeader() {
      const headerEl = document.getElementById("office-header-bar");
      if (!headerEl) return;
      const solvedCount = Object.keys(state.progress.solved).length;
      const profiles = globalScope.Office3D ? globalScope.Office3D.COLLEAGUE_PROFILES : [];

      const colleagueBtns = dataset.cases.map((item, idx) => {
        const isSolved = Boolean(state.progress.solved[item.id]);
        const colName = profiles[idx] ? profiles[idx].name.split(" ")[0] : `Desk ${item.number}`;
        return `
          <button
            data-office-action="walk-to"
            data-case-idx="${idx}"
            title="Walk to ${escapeHtml(profiles[idx]?.name || item.title)} — Case #${item.number}: ${escapeHtml(item.title)}"
            class="px-2.5 py-1.5 rounded-md text-xs font-medium text-left border transition-colors flex items-center justify-between gap-1.5 min-w-0 bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:border-[var(--primary)] cursor-pointer"
          >
            <span class="truncate"><span class="font-mono font-semibold mr-1">#${item.number}</span>${escapeHtml(colName)} <span class="text-[var(--muted-foreground)] font-mono">$${Math.round(item.budget_at_stake / 1000)}k</span></span>
            <span class="text-xs shrink-0 ${isSolved ? "text-[var(--success)] font-bold" : "text-[var(--warning)] font-bold"}">${isSolved ? "✓" : "!"}</span>
          </button>
        `;
      }).join("");

      const badgeLabel = state.player.email
        ? state.player.name || state.player.email.split("@")[0]
        : "Guest · Sign In";

      headerEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-base sm:text-lg font-bold tracking-tight text-[var(--foreground)]">The Attribution Detective · 3D Marketing Floor</h1>
            <p class="text-xs text-[var(--muted-foreground)]">Walk to any of your 6 colleagues waving behind their dual-monitor workstations, then open their case to reconcile the data.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button data-office-action="open-checkin" class="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--background)] text-xs font-medium text-[var(--foreground)] hover:border-[var(--primary)] cursor-pointer flex items-center gap-1.5" title="${state.player.email ? escapeHtml(state.player.email) + " — Click to edit badge" : "Click to enter your email & save score"}">
              <span class="inline-block w-2 h-2 rounded-full ${state.player.email ? "bg-[var(--success)]" : "bg-[var(--warning)]"}"></span>
              <span class="max-w-[130px] truncate">${escapeHtml(badgeLabel)}</span>
            </button>
            <div class="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--background)] text-xs font-mono">
              <span class="text-[var(--muted-foreground)]">Helped:</span> <strong class="text-[var(--foreground)]">${solvedCount}/6</strong>
            </div>
            <div class="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--background)] text-xs font-mono">
              <span class="text-[var(--muted-foreground)]">Budget Saved:</span> <strong class="text-[var(--success)]">${formatCurrencyCompact(totalBudgetSaved())}</strong>
            </div>
            <div class="inline-flex rounded-md border border-[var(--border)] bg-[var(--background)] p-0.5">
              <button data-office-action="cam-fp" class="px-2 py-0.5 rounded text-xs font-medium cursor-pointer transition-colors ${state.cameraMode === "first_person" ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}">1st Person</button>
              <button data-office-action="cam-overview" class="px-2 py-0.5 rounded text-xs font-medium cursor-pointer transition-colors ${state.cameraMode === "overview" ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}">3D Overview</button>
            </div>
            <button data-office-action="look-back" class="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer" title="Turn around to view the rear Lobby Entrance Door">
              Rear Door
            </button>
            <button data-office-action="reset-view" class="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--background)] text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">
              Reset
            </button>
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 pt-2 border-t border-[var(--border)]">
          ${colleagueBtns}
        </div>
      `;

      headerEl.querySelectorAll("[data-office-action='walk-to']").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (officeController) officeController.walkToColleague(Number(btn.dataset.caseIdx), false);
        });
      });
      const checkInBtn = headerEl.querySelector("[data-office-action='open-checkin']");
      if (checkInBtn) checkInBtn.addEventListener("click", () => { state.showCheckIn = true; state.checkInError = ""; renderCheckInModal(); });
      const fpBtn = headerEl.querySelector("[data-office-action='cam-fp']");
      if (fpBtn) fpBtn.addEventListener("click", () => officeController && officeController.setCameraMode("first_person"));
      const ovBtn = headerEl.querySelector("[data-office-action='cam-overview']");
      if (ovBtn) ovBtn.addEventListener("click", () => officeController && officeController.setCameraMode("overview"));
      const backBtn = headerEl.querySelector("[data-office-action='look-back']");
      if (backBtn) backBtn.addEventListener("click", () => officeController && officeController.lookBackWall());
      const resetBtn = headerEl.querySelector("[data-office-action='reset-view']");
      if (resetBtn) resetBtn.addEventListener("click", () => officeController && officeController.resetView());
    }

    function renderCaseShell() {
      const container = document.getElementById("case-modal-container");
      if (!container) return;
      if (state.view !== "case") {
        container.classList.add("hidden");
        return;
      }
      container.classList.remove("hidden");

      const c = currentCase();
      const solvedCount = Object.keys(state.progress.solved).length;
      const profile = globalScope.Office3D?.COLLEAGUE_PROFILES[state.caseIdx];

      const briefMessages = c.brief.messages.map((m) => `
        <div class="flex items-start gap-2.5">
          <div class="w-7 h-7 rounded-md bg-[var(--secondary)] border border-[var(--border)] flex items-center justify-center text-xs font-mono font-bold text-[var(--foreground)] shrink-0">${escapeHtml(m.avatar)}</div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline gap-2">
              <span class="text-xs font-semibold text-[var(--foreground)]">${escapeHtml(m.sender)}</span>
              <span class="text-xs text-[var(--muted-foreground)]">${escapeHtml(m.role)}</span>
              <span class="text-xs font-mono text-[var(--muted-foreground)]">${escapeHtml(m.time)}</span>
            </div>
            <p class="text-xs text-[var(--foreground)] leading-relaxed mt-0.5">${escapeHtml(m.text)}</p>
          </div>
        </div>
      `).join("");

      container.innerHTML = `
        <div class="max-w-7xl mx-auto px-3 sm:px-5 py-4 space-y-4">
          <header class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-3">
                <button id="return-to-office-btn" data-action="return-office" class="px-3 py-1.5 rounded-md text-xs font-semibold border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:border-[var(--primary)] transition-colors cursor-pointer">
                  ← Return to 3D Office
                </button>
                <div>
                  <h2 class="text-sm sm:text-base font-bold tracking-tight text-[var(--foreground)]">
                    ${escapeHtml(profile ? `${profile.name}'s Workstation` : `Case #${c.number}`)} — #${c.number} ${escapeHtml(c.title)}
                  </h2>
                  <p class="text-xs text-[var(--muted-foreground)]">${escapeHtml(c.company)} · ${escapeHtml(c.difficulty)} · ${escapeHtml(c.brief.stakes)}</p>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <div class="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--background)] text-xs font-mono">
                  <span class="text-[var(--muted-foreground)]">Solved:</span> <strong class="text-[var(--foreground)]">${solvedCount}/6</strong>
                </div>
                <div class="px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--background)] text-xs font-mono">
                  <span class="text-[var(--muted-foreground)]">Timer:</span> <strong id="case-timer-readout" class="text-[var(--foreground)]">${formatTimer(state.elapsedSec)}</strong>
                </div>
                <div class="inline-flex rounded-md border border-[var(--border)] bg-[var(--background)] p-0.5">
                  <button data-action="set-mode" data-mode="dashboard" class="px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${state.mode === "dashboard" ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}">Dashboard Mode</button>
                  <button data-action="set-mode" data-mode="analyst" class="px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${state.mode === "analyst" ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}">SQL Analyst Mode</button>
                </div>
              </div>
            </div>
          </header>

          <section class="rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
            <button data-action="toggle-brief" class="w-full px-4 py-2.5 bg-[var(--secondary)]/50 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-[var(--secondary)]/80 transition-colors cursor-pointer">
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="font-mono font-bold text-[var(--primary)]">CASE #${c.number} · ${escapeHtml(c.company)}</span>
                <span class="text-[var(--muted-foreground)]">|</span>
                <span class="font-semibold text-[var(--foreground)]">${escapeHtml(c.brief.platform)} ${escapeHtml(c.brief.channel_name)}</span>
                <span class="text-[var(--muted-foreground)]">· ${escapeHtml(c.brief.timestamp)}</span>
              </div>
              <div class="flex items-center gap-2 text-xs">
                <span class="font-mono font-semibold text-[var(--warning)]">At Stake: ${escapeHtml(c.brief.stakes)}</span>
                <span class="text-[var(--muted-foreground)]">${state.briefExpanded ? "▲ Hide Brief" : "▼ Show Brief"}</span>
              </div>
            </button>
            ${
              state.briefExpanded
                ? `<div class="p-4 space-y-3 border-t border-[var(--border)]">${briefMessages}${renderConflictCards(c)}</div>`
                : ""
            }
          </section>

          ${
            state.showPostMortem
              ? renderPostMortem(c)
              : `<main class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"><div class="lg:col-span-8 min-w-0">${state.mode === "dashboard" ? renderDashboardView(c) : renderAnalystView(c)}</div><div class="lg:col-span-4 min-w-0">${renderDeductionPanel(c)}</div></main>`
          }
        </div>
      `;

      bindCaseEvents(container);
    }

    function bindCaseEvents(container) {
      container.querySelectorAll("[data-action]").forEach((el) => {
        el.addEventListener("click", () => {
          const action = el.dataset.action;
          if (action === "return-office") returnToOffice(null);
          else if (action === "walk-next-colleague") returnToOffice(Number(el.dataset.caseIdx));
          else if (action === "set-mode") {
            state.mode = el.dataset.mode;
            if (state.mode === "analyst") state.usedAnalystMode = true;
            renderCaseShell();
          } else if (action === "toggle-brief") {
            state.briefExpanded = !state.briefExpanded;
            renderCaseShell();
          } else if (action === "select-tab") {
            state.activeTabId = el.dataset.tabId;
            state.filterVal = "ALL";
            state.searchQuery = "";
            state.sortCol = null;
            renderCaseShell();
          } else if (action === "sort-col") {
            const col = el.dataset.col;
            if (state.sortCol === col) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
            else { state.sortCol = col; state.sortDir = "asc"; }
            renderCaseShell();
          } else if (action === "toggle-pin") togglePin(el.dataset.rowId);
          else if (action === "submit-diagnosis") submitDiagnosis();
          else if (action === "next-hint") {
            state.hintLevel = Math.min(2, state.hintLevel + 1);
            renderCaseShell();
          } else if (action === "review-evidence") {
            state.showPostMortem = false;
            renderCaseShell();
          } else if (action === "run-sql") {
            const editor = document.getElementById("sql-editor");
            if (editor) state.sqlText = editor.value;
            executeSQL();
          } else if (action === "load-starter-sql") {
            const q = currentCase().sql_starter_queries[Number(el.dataset.idx)];
            if (q) { state.sqlText = q.sql; executeSQL(); }
          } else if (action === "sql-preview-table") {
            state.sqlText = `SELECT * FROM ${el.dataset.table};`;
            executeSQL();
          }
        });
      });

      // Live SVG hover tooltip readout
      const readoutEl = document.getElementById("chart-hover-readout");
      if (readoutEl) {
        container.querySelectorAll("[data-chart-tip]").forEach((node) => {
          node.addEventListener("mouseenter", () => { readoutEl.textContent = node.dataset.chartTip; });
          node.addEventListener("mouseleave", () => { readoutEl.textContent = "Hover points to inspect"; });
        });
      }

      const fs = document.getElementById("tab-filter-select");
      if (fs) fs.addEventListener("change", (e) => { state.filterVal = e.target.value; renderCaseShell(); });

      const si = document.getElementById("tab-search-input");
      if (si) si.addEventListener("input", (e) => {
        state.searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderCaseShell();
        const nextEl = document.getElementById("tab-search-input");
        if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
      });

      const rc = document.getElementById("root-cause-select");
      if (rc) rc.addEventListener("change", (e) => { state.selectedRootCause = e.target.value; state.feedback = null; renderCaseShell(); });

      const ec = document.getElementById("exec-call-select");
      if (ec) ec.addEventListener("change", (e) => { state.selectedExecCall = e.target.value; state.feedback = null; renderCaseShell(); });

      const ed = document.getElementById("sql-editor");
      if (ed) {
        ed.addEventListener("input", (e) => { state.sqlText = e.target.value; });
        ed.addEventListener("keydown", (e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            state.sqlText = e.target.value;
            executeSQL();
          }
        });
      }
    }

    function renderCheckInModal() {
      const rootEl = document.getElementById("checkin-modal-root");
      if (!rootEl) return;
      if (!state.showCheckIn) {
        rootEl.innerHTML = "";
        return;
      }

      const alreadySignedIn = Boolean(state.player.checkedIn && state.player.email);
      rootEl.innerHTML = `
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="checkin-title">
          <div class="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl overflow-hidden">
            <div class="h-1.5 w-full bg-[var(--primary)]"></div>
            <div class="p-5 sm:p-6 space-y-4">
              <div class="space-y-1.5">
                <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[11px] font-mono font-semibold text-[var(--primary)]">
                  <span>●</span>
                  <span>FLOOR 4 · MARKETING DEPARTMENT · SUITE 402</span>
                </div>
                <h2 id="checkin-title" class="text-lg sm:text-xl font-bold tracking-tight text-[var(--foreground)]">
                  ${alreadySignedIn ? "Investigator Badge" : "Welcome to The Attribution Detective"}
                </h2>
                <p class="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  Six colleagues behind their workstations have conflicting dashboards and $382k/mo on the line. Leave your email to log your investigator score, or skip straight into the 3D office.
                </p>
              </div>

              <form id="checkin-form" class="space-y-3" novalidate>
                <div>
                  <label for="checkin-email" class="block text-xs font-medium text-[var(--foreground)] mb-1">
                    Email <span class="text-[var(--muted-foreground)] font-normal">(optional)</span>
                  </label>
                  <input
                    id="checkin-email"
                    name="email"
                    type="email"
                    autocomplete="email"
                    value="${escapeHtml(state.player.email)}"
                    placeholder="you@company.com"
                    class="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--placeholder)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label for="checkin-name" class="block text-xs font-medium text-[var(--foreground)] mb-1">
                      Name <span class="text-[var(--muted-foreground)] font-normal">(optional)</span>
                    </label>
                    <input
                      id="checkin-name"
                      name="name"
                      type="text"
                      autocomplete="name"
                      value="${escapeHtml(state.player.name)}"
                      placeholder="Alex"
                      class="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--placeholder)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                  <div>
                    <label for="checkin-role" class="block text-xs font-medium text-[var(--foreground)] mb-1">
                      Role / Company <span class="text-[var(--muted-foreground)] font-normal">(optional)</span>
                    </label>
                    <input
                      id="checkin-role"
                      name="role"
                      type="text"
                      value="${escapeHtml(state.player.role)}"
                      placeholder="Growth Marketer"
                      class="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--placeholder)] focus:outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                </div>

                ${
                  state.checkInError
                    ? `<p class="text-xs text-[var(--error)] font-medium">${escapeHtml(state.checkInError)}</p>`
                    : ""
                }

                <div class="pt-1 flex flex-col sm:flex-row gap-2">
                  <button
                    type="submit"
                    id="checkin-submit-btn"
                    class="flex-1 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    ${alreadySignedIn ? "Save Badge & Return" : "Check In & Enter 3D Office →"}
                  </button>
                  <button
                    type="button"
                    id="checkin-skip-btn"
                    class="px-4 py-2.5 rounded-lg text-xs font-medium border border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)] transition-colors cursor-pointer"
                  >
                    ${state.player.checkedIn ? "Cancel" : "Skip & Play as Guest"}
                  </button>
                </div>
              </form>

              <p class="text-[11px] text-[var(--muted-foreground)] text-center pt-1 border-t border-[var(--border)]">
                Optional check-in · Used only to track your attribution score & share new cases.
              </p>
            </div>
          </div>
        </div>
      `;

      const form = document.getElementById("checkin-form");
      const emailInput = document.getElementById("checkin-email");
      const nameInput = document.getElementById("checkin-name");
      const roleInput = document.getElementById("checkin-role");
      const skipBtn = document.getElementById("checkin-skip-btn");

      if (emailInput) {
        setTimeout(() => { try { emailInput.focus(); } catch {} }, 20);
      }

      if (form) {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const email = (emailInput?.value || "").trim();
          const name = (nameInput?.value || "").trim();
          const role = (roleInput?.value || "").trim();

          if (!email) {
            state.checkInError = "Enter an email to check in, or click \"Skip & Play as Guest\" below.";
            renderCheckInModal();
            return;
          }
          if (!isValidEmail(email)) {
            state.checkInError = "Please enter a valid email address (e.g. name@company.com).";
            renderCheckInModal();
            return;
          }

          state.player = {
            ...state.player,
            email,
            name,
            role,
            entryType: "Email Sign-In",
            checkedIn: true,
            createdAt: state.player.createdAt || new Date().toISOString(),
          };
          savePlayer(state.player);
          syncPlayerToSheet("checkin");
          state.showCheckIn = false;
          state.checkInError = "";
          renderOfficeHeader();
          renderCheckInModal();
        });
      }

      if (skipBtn) {
        skipBtn.addEventListener("click", () => {
          const wasCheckedIn = state.player.checkedIn;
          if (!wasCheckedIn) {
            state.player = {
              ...state.player,
              entryType: "Guest",
              checkedIn: true,
              createdAt: state.player.createdAt || new Date().toISOString(),
            };
            savePlayer(state.player);
            syncPlayerToSheet("guest");
          }
          state.showCheckIn = false;
          state.checkInError = "";
          renderOfficeHeader();
          renderCheckInModal();
        });
      }
    }

    function mountRootOnce() {
      const root = document.getElementById("app-root");
      if (!root) return;
      root.innerHTML = `
        <div id="office-view-container" class="max-w-7xl mx-auto px-3 sm:px-5 py-4 space-y-3">
          <header id="office-header-bar" class="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 space-y-3"></header>
          <div class="relative rounded-xl border border-[var(--border)] bg-[var(--card)] overflow-hidden select-none" style="height: min(70vh, 590px); min-height: 440px;">
            <canvas id="office-3d-canvas" class="block w-full h-full cursor-grab active:cursor-grabbing"></canvas>
            <div id="office-proximity-overlay" class="pointer-events-none absolute inset-x-3 bottom-14 z-10"></div>
            <div class="absolute left-3 bottom-3 z-10 flex flex-wrap items-center gap-2 text-xs">
              <div class="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] shadow text-[var(--muted-foreground)]">
                <strong class="text-[var(--foreground)] font-mono">WASD / Arrows</strong> Walk ·
                <strong class="text-[var(--foreground)] font-mono">Drag</strong> Look ·
                <strong class="text-[var(--foreground)] font-mono">Click Floor/Desk</strong> Walk ·
                <strong class="text-[var(--foreground)] font-mono">E</strong> Open Monitor
              </div>
              <div class="inline-flex items-center gap-1 bg-[var(--card)] shadow border border-[var(--border)] rounded-lg p-1">
                <button data-nav-key="ArrowLeft" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)] font-mono text-xs cursor-pointer" title="Turn Left">◀</button>
                <button data-nav-key="KeyW" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)] font-mono text-xs cursor-pointer" title="Walk Forward">▲</button>
                <button data-nav-key="KeyS" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)] font-mono text-xs cursor-pointer" title="Walk Back">▼</button>
                <button data-nav-key="ArrowRight" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--foreground)] font-mono text-xs cursor-pointer" title="Turn Right">▶</button>
              </div>
            </div>
          </div>
        </div>
        <div id="case-modal-container" class="hidden"></div>
        <div id="checkin-modal-root"></div>
      `;

      officeMountEl = document.getElementById("office-view-container");
      const canvas = document.getElementById("office-3d-canvas");
      const overlayEl = document.getElementById("office-proximity-overlay");

      if (globalScope.Office3D && canvas) {
        officeController = globalScope.Office3D.createOffice3D({
          canvas,
          overlayEl,
          dataset,
          getProgress: () => state.progress,
          onOpenCase: (caseIdx) => openCase(caseIdx),
          onCameraModeChange: (mode) => {
            state.cameraMode = mode;
            renderOfficeHeader();
          },
        });
      }

      root.querySelectorAll("[data-nav-key]").forEach((btn) => {
        const code = btn.dataset.navKey;
        const down = (e) => {
          e.preventDefault();
          window.dispatchEvent(new KeyboardEvent("keydown", { code }));
        };
        const up = () => window.dispatchEvent(new KeyboardEvent("keyup", { code }));
        btn.addEventListener("pointerdown", down);
        btn.addEventListener("pointerup", up);
        btn.addEventListener("pointerleave", up);
      });

      window.addEventListener("keydown", (e) => {
        if (!state.showCheckIn) return;
        const tag = e.target && e.target.tagName;
        if (tag && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) return;
        if (["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
          e.stopImmediatePropagation();
        }
      }, true);
    }

    function render() {
      if (officeMountEl) {
        if (state.view === "office") officeMountEl.classList.remove("hidden");
        else officeMountEl.classList.add("hidden");
      }
      renderOfficeHeader();
      renderCaseShell();
      renderCheckInModal();
    }

    mountRootOnce();
    resetTimer();
    render();
    window.addEventListener("themechange", () => render());
  }

  globalScope.initAttributionDetective = createGame;
})(window);
