// tools/sheet.gs (the Google Apps Script) run against an in-memory fake sheet.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const L = require('../logic.js');

const CODE = fs.readFileSync(path.join(__dirname, '..', 'tools', 'sheet.gs'), 'utf8');

// Anything chainable (validation / formatting builders, cosmetic range calls) returns itself.
const chain = () => new Proxy({}, { get: (t, k) => (k === 'then' ? undefined : () => chain()) });

function fakeSheet() {
  const grid = []; // grid[row-1][col-1]
  const cell = (r, c) => (grid[r - 1] || [])[c - 1] ?? '';
  const put = (r, c, v) => { while (grid.length < r) grid.push([]); grid[r - 1][c - 1] = v; };
  const range = (r, c, nr = 1, nc = 1) => {
    const rg = chain();
    return new Proxy(rg, {
      get(t, k) {
        if (k === 'getValues') return () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(r + i, c + j)));
        if (k === 'setValues') return (vals) => { vals.forEach((row, i) => row.forEach((v, j) => put(r + i, c + j, v))); return rg; };
        if (k === 'getValue') return () => cell(r, c);
        if (k === 'setValue') return (v) => { put(r, c, v); return rg; };
        if (k === 'insertCheckboxes') return () => { if (cell(r, c) === '') put(r, c, false); return rg; };
        return rg[k];
      },
    });
  };
  const sh = new Proxy(chain(), {
    get(t, k) {
      if (k === 'getRange') return range;
      if (k === 'getLastRow') return () => grid.length;
      if (k === 'appendRow') return (row) => { grid.push([...row]); };
      return t[k];
    },
  });
  return { sh, grid };
}

function load() {
  const { sh, grid } = fakeSheet();
  let made = false;
  const ctx = {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: () => (made ? sh : null), insertSheet: () => { made = true; return sh; } }),
      newDataValidation: chain, newConditionalFormatRule: chain,
    },
    ContentService: { createTextOutput: (s) => ({ body: s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  };
  vm.runInNewContext(CODE, ctx);
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).body);
  const get = () => JSON.parse(ctx.doGet().body).extra;
  return { ctx, grid, post, get };
}

const q = { q: 'מה אוכלים בהפסקה?', answers: [{ text: 'בורקס', level: 1 }, { text: 'שווארמה', level: 3 }] };
const miss = (text, extra = {}) => ({ qid: L.questionId(q), q: q.q, text, norm: L.normalize(text), kind: 'miss', suggested: null, answers: q.answers.map((a) => a.text), ...extra });

test('first miss writes a header and one row', () => {
  const s = load();
  assert.deepEqual(s.post(miss('פיצה')), { ok: true });
  assert.equal(s.grid.length, 2);
  assert.equal(s.grid[0][0], 'שאלה');
  const row = s.grid[1];
  assert.equal(row[0], q.q);
  assert.equal(row[1], 'פיצה');
  assert.equal(row[2], 1);
  assert.equal(row[8], L.questionId(q));
});

test('the same answer again only bumps the count', () => {
  const s = load();
  s.post(miss('פיצה'));
  s.post(miss('פיצה!'));         // same after normalize
  s.post(miss('המבורגר'));
  assert.equal(s.grid.length, 3);
  assert.equal(s.grid[1][2], 2);
  assert.equal(s.grid[2][2], 1);
});

test('junk posts are ignored', () => {
  const s = load();
  assert.deepEqual(s.post({ text: 'x' }), { ok: false });
  assert.deepEqual(s.post(miss('')), { ok: false });
  assert.deepEqual(s.post({ ...miss('פיצה'), qid: '../../x' }), { ok: false });
  assert.deepEqual(JSON.parse(s.ctx.doPost({ postData: { contents: 'not json' } }).body), { ok: false });
  assert.equal(s.grid.length, 0);
});

test('text that looks like a formula is stored as plain text', () => {
  const s = load();
  s.post(miss('=IMPORTXML("x")'));
  assert.equal(s.grid[1][1], '\'=IMPORTXML("x")');
});

test('GET returns only the rows that were decided as answers', () => {
  const s = load();
  ['פיצה', 'המבורגר', 'בורקסים', 'סתם'].forEach((t) => s.post(miss(t)));
  s.grid[1][5] = 2;                // פיצה → new answer, level 2
  s.grid[2][5] = '9';              // bad level → ignored
  s.grid[3][6] = 'בורקס';          // בורקסים → spelling of בורקס
  s.grid[4][5] = 4; s.grid[4][7] = true; // marked "לא נחשב" wins
  const extra = s.get();
  assert.deepEqual(extra, [
    { qid: L.questionId(q), text: 'פיצה', level: 2 },
    { qid: L.questionId(q), text: 'בורקסים', altOf: 'בורקס' },
  ]);
  // …and the game then accepts them.
  const answers = L.withExtras(q, extra);
  assert.deepEqual(L.matchAnswer('פיצה', answers), { level: 2, text: 'פיצה' });
  assert.deepEqual(L.matchAnswer('בורקסים', answers), { level: 1, text: 'בורקס' });
});

test('an edited answer text in the sheet is what the game accepts', () => {
  const s = load();
  s.post(miss('פיצא'));
  s.grid[1][1] = 'פיצה';
  s.grid[1][5] = 1;
  assert.deepEqual(s.get(), [{ qid: L.questionId(q), text: 'פיצה', level: 1 }]);
});

test('empty sheet: GET returns nothing', () => {
  assert.deepEqual(load().get(), []);
});
