/**
 * The Attribution Detective — Google Sheets Signup & Score Webhook
 *
 * Setup (takes ~60 seconds):
 * 1. Open your "The Attribution Detective — Player Signups" Google Sheet.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any existing code in Code.gs and paste this entire file.
 * 4. Click Save, then Deploy -> New deployment -> Select type: Web app.
 * 5. Set:
 *      - Description: "Attribution Detective Signups"
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Click Deploy, authorize once, and copy the Web app URL:
 *      https://script.google.com/macros/s/.../exec
 * 7. Paste that URL into src/config.js (WEBHOOK_URL) and commit/push to GitHub Pages.
 */

const SHEET_NAME = "Signups";
const HEADERS = [
  "Timestamp",
  "Email",
  "Player Name",
  "Role / Company",
  "Entry Type",
  "Cases Solved",
  "Total Score",
  "Budget Protected ($)",
  "Session ID",
];

function sanitizeText(value) {
  const str = String(value == null ? "" : value).trim().slice(0, 200);
  // Prevent spreadsheet formula injection from public submissions
  if (/^[=+\-@]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function getOrInitSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: true,
      service: "The Attribution Detective — Signup Webhook",
      sheet: SHEET_NAME,
    })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    let payload = {};
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    const sheet = getOrInitSheet();
    const timestamp = payload.timestamp || new Date().toISOString();
    const email = sanitizeText(payload.email || "");
    const name = sanitizeText(payload.name || "");
    const role = sanitizeText(payload.role || "");
    const entryType = email ? "Email Sign-In" : sanitizeText(payload.entryType || "Guest");
    const casesSolved = Math.max(0, Math.min(6, Number(payload.casesSolved) || 0));
    const totalScore = Math.max(0, Math.min(600, Number(payload.totalScore) || 0));
    const budgetSaved = Math.max(0, Number(payload.budgetSaved) || 0);
    const sessionId = sanitizeText(payload.sessionId || Utilities.getUuid());

    // Check if this sessionId already exists so case-completion updates modify the same row
    const lastRow = sheet.getLastRow();
    let existingRowIdx = -1;
    if (lastRow > 1 && sessionId) {
      const sessionCol = sheet.getRange(2, 9, lastRow - 1, 1).getValues();
      for (let i = 0; i < sessionCol.length; i++) {
        if (String(sessionCol[i][0]).trim() === sessionId) {
          existingRowIdx = i + 2;
          break;
        }
      }
    }

    if (existingRowIdx > 0) {
      const existing = sheet.getRange(existingRowIdx, 1, 1, 9).getValues()[0];
      const mergedEmail = email || existing[1];
      const mergedName = name || existing[2];
      const mergedRole = role || existing[3];
      const mergedEntry = mergedEmail ? "Email Sign-In" : (existing[4] || entryType);
      const mergedSolved = Math.max(Number(existing[5]) || 0, casesSolved);
      const mergedScore = Math.max(Number(existing[6]) || 0, totalScore);
      const mergedBudget = Math.max(Number(existing[7]) || 0, budgetSaved);

      sheet
        .getRange(existingRowIdx, 1, 1, 9)
        .setValues([[
          existing[0] || timestamp,
          mergedEmail,
          mergedName,
          mergedRole,
          mergedEntry,
          mergedSolved,
          mergedScore,
          mergedBudget,
          sessionId,
        ]]);
    } else {
      sheet.appendRow([
        timestamp,
        email,
        name,
        role,
        entryType,
        casesSolved,
        totalScore,
        budgetSaved,
        sessionId,
      ]);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, sessionId: sessionId })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
