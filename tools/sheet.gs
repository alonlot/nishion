// Google Apps Script for the answers sheet (paste into Extensions → Apps Script).
// Setup steps: tools/SHEET.md.
//
// The game POSTs every answer that wasn't on the list. One row per question +
// answer; the same answer again only bumps "כמה פעמים".
// You decide in the sheet:
//   רמה (1-5)     → counts as a new answer at that level
//   כתיב של       → counts as another spelling of that existing answer
//   לא נחשב       → tick it to mark it as seen and rejected
// The game GETs the approved rows when it loads, so they count right away.

const TAB = 'תשובות';
const HEAD = ['שאלה', 'תשובה (איך תיכתב במשחק)', 'כמה פעמים', 'פעם אחרונה', 'קרוב ל', 'רמה (1-5)', 'כתיב של', 'לא נחשב', 'qid', 'norm'];
const COL = { q: 1, text: 2, count: 3, last: 4, near: 5, level: 6, altOf: 7, no: 8, qid: 9, norm: 10 };
const MAX_ROWS = 5000;

// ---------- pure helpers (tested in tests/sheet.test.js) ----------

function cut(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }

// Text that starts like a formula would run as one in the sheet; the ' keeps it plain.
function plain(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }

// A miss as the game sends it, cleaned up; null if it isn't one.
function cleanMiss(body) {
  if (!body || typeof body !== 'object') return null;
  const m = {
    qid: cut(body.qid, 40), q: cut(body.q, 300), text: cut(body.text, 80),
    norm: cut(body.norm, 80), near: cut(body.suggested, 80),
    answers: (Array.isArray(body.answers) ? body.answers : []).slice(0, 40).map((a) => cut(a, 80)).filter(Boolean),
  };
  if (!/^q[0-9a-z]{2,30}$/.test(m.qid) || !m.text || !m.norm) return null;
  return m;
}

// Row index (0-based, among data rows) with this qid + norm, or -1.
function findRow(keys, qid, norm) {
  for (let i = 0; i < keys.length; i++) if (String(keys[i][0]) === qid && String(keys[i][1]) === norm) return i;
  return -1;
}

// Data rows → the answers the game should accept.
function rowsToExtras(rows) {
  const out = [];
  for (const r of rows) {
    const qid = String(r[COL.qid - 1] || ''), text = cut(r[COL.text - 1], 80);
    if (!qid || !text || r[COL.no - 1] === true) continue;
    const altOf = cut(r[COL.altOf - 1], 80);
    const level = Number(r[COL.level - 1]);
    if (altOf) out.push({ qid, text, altOf });
    else if (Number.isInteger(level) && level >= 1 && level <= 5) out.push({ qid, text, level });
  }
  return out;
}

// ---------- web app ----------

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  const sh = tab();
  const n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, HEAD.length).getValues() : [];
  return json({ extra: rowsToExtras(rows) });
}

function doPost(e) {
  let m = null;
  try { m = cleanMiss(JSON.parse(e.postData.contents)); } catch (err) { m = null; }
  if (!m) return json({ ok: false });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = tab();
    const n = sh.getLastRow() - 1;
    const keys = n > 0 ? sh.getRange(2, COL.qid, n, 2).getValues() : [];
    const i = findRow(keys, m.qid, m.norm);
    const now = new Date();
    if (i >= 0) {
      const c = sh.getRange(i + 2, COL.count);
      c.setValue((Number(c.getValue()) || 0) + 1);
      sh.getRange(i + 2, COL.last).setValue(now);
      return json({ ok: true });
    }
    if (n >= MAX_ROWS) return json({ ok: false, full: true });
    sh.appendRow([plain(m.q), plain(m.text), 1, now, plain(m.near), '', '', false, m.qid, m.norm]);
    const r = sh.getLastRow();
    sh.getRange(r, COL.no).insertCheckboxes();
    if (m.answers.length) {
      sh.getRange(r, COL.altOf).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(m.answers, true).setAllowInvalid(false).build());
    }
    return json({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// The answers tab, made on first use.
function tab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(TAB);
  if (sh) return sh;
  sh = ss.insertSheet(TAB);
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#fff2cc');
  sh.setFrozenRows(1);
  sh.getRange(2, COL.level, MAX_ROWS, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['1', '2', '3', '4', '5'], true).setAllowInvalid(false).build());
  sh.getRange(2, COL.last, MAX_ROWS, 1).setNumberFormat('dd/MM HH:mm');
  sh.getRange(2, COL.text, MAX_ROWS, 1).setNumberFormat('@');
  sh.getRange(2, COL.qid, MAX_ROWS, 2).setNumberFormat('@');
  sh.hideColumns(COL.qid, 2);
  sh.setColumnWidth(COL.q, 280);
  sh.setColumnWidth(COL.text, 200);
  const data = sh.getRange(2, 1, MAX_ROWS, COL.no);
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$H2=TRUE').setBackground('#eeeeee').setFontColor('#999999').setRanges([data]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=OR($F2<>"",$G2<>"")').setBackground('#d9ead3').setRanges([data]).build(),
  ]);
  return sh;
}

// Run once from the editor (▶ setup) so Google asks for permission and the tab exists.
function setup() { tab(); }
