const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('normalize: finals, niqqud, spaces, punctuation', () => {
  assert.equal(L.normalize('  שלום  '), 'שלומ');
  assert.equal(L.normalize('מלך'), 'מלכ');
  assert.equal(L.normalize('שָׁלוֹם'), 'שלומ');
  assert.equal(L.normalize('בית ספר!'), 'ביתספר');
  assert.equal(L.normalize('צ\'יפס "גדול"'), 'ציפסגדול');
  assert.equal(L.normalize('Hello World'), 'helloworld');
});

const answers = [
  { text: 'פיצה', level: 1 },
  { text: 'שווארמה', level: 3, alts: ['שוארמה', 'שווארמע'] },
  { text: 'בורקס', level: 5 },
  { text: 'חום', level: 2 },
];

test('matchAnswer: exact, alt, finals', () => {
  assert.deepEqual(L.matchAnswer('פיצה', answers), { level: 1, text: 'פיצה' });
  assert.deepEqual(L.matchAnswer('שוארמה', answers), { level: 3, text: 'שווארמה' });
  assert.deepEqual(L.matchAnswer(' בורקס ', answers), { level: 5, text: 'בורקס' });
});

test('matchAnswer: typos are NOT accepted automatically', () => {
  assert.equal(L.matchAnswer('בורקז', answers), null);
  assert.equal(L.matchAnswer('חוס', answers), null);
});

test('suggest: close typo suggests the list answer', () => {
  assert.equal(L.suggest('בורקז', answers).text, 'בורקס');
  assert.equal(L.suggest('שווארמהה', answers).text, 'שווארמה');
  assert.equal(L.suggest('הכלב אכל את המערכת', [{ text: 'הכלב אכל לי את המערכת', level: 4 }]).text, 'הכלב אכל לי את המערכת');
});

test('suggest: partial answer contained in a list answer', () => {
  assert.equal(L.suggest('מאחורי', [{ text: 'מאחורי האולם', level: 4 }]).text, 'מאחורי האולם');
});

test('suggest: nothing for far-off or tiny input', () => {
  assert.equal(L.suggest('סושי', answers), null);
  assert.equal(L.suggest('ב', answers), null);
  assert.equal(L.suggest('', answers), null);
});

test('matchAnswer: empty and unknown are null', () => {
  assert.equal(L.matchAnswer('', answers), null);
  assert.equal(L.matchAnswer('   ', answers), null);
  assert.equal(L.matchAnswer('סושי', answers), null);
});

test('matchAnswer: best level wins on ambiguity', () => {
  const a = [{ text: 'אבגד', level: 1 }, { text: 'אבגד', level: 4, alts: [] }];
  assert.equal(L.matchAnswer('אבגד', a).level, 4);
});

test('metersFor table', () => {
  assert.equal(L.metersFor(1, false), 10);
  assert.equal(L.metersFor(2, false), 30);
  assert.equal(L.metersFor(3, false), 60);
  assert.equal(L.metersFor(4, false), 120);
  assert.equal(L.metersFor(5, false), 250);
  assert.equal(L.metersFor(null, false), 3);
  assert.equal(L.metersFor(5, true), 0);
});

test('dailyIndex starts at 1 on 2026-12-01', () => {
  assert.equal(L.dailyIndex(new Date(2026, 11, 1, 10)), 1);
  assert.equal(L.dailyIndex(new Date(2026, 11, 16, 23)), 16);
});

test('pickQuestions deterministic, no dups, short pool', () => {
  const pool = Array.from({ length: 20 }, (_, i) => i);
  const a = L.pickQuestions(pool, 7, 42);
  assert.deepEqual(a, L.pickQuestions(pool, 7, 42));
  assert.equal(a.length, 7);
  assert.equal(new Set(a).size, 7);
  assert.notDeepEqual(a, L.pickQuestions(pool, 7, 43));
  const short = L.pickQuestions([1, 2, 3], 7, 1);
  assert.equal(short.length, 3);
  assert.deepEqual([...short].sort(), [1, 2, 3]);
});

test('areaFor / rankFor boundaries', () => {
  const areas = [{ name: 'a', from: 0 }, { name: 'b', from: 100 }, { name: 'c', from: 300 }];
  assert.equal(L.areaFor(0, areas).name, 'a');
  assert.equal(L.areaFor(99, areas).name, 'a');
  assert.equal(L.areaFor(100, areas).name, 'b');
  assert.equal(L.areaFor(5000, areas).name, 'c');
  const ranks = [{ name: 'x', min: 0 }, { name: 'y', min: 50 }];
  assert.equal(L.rankFor(49, ranks).name, 'x');
  assert.equal(L.rankFor(50, ranks).name, 'y');
});

test('shareText', () => {
  const t = L.shareText(16, 540, 'ניש', [
    { level: 1 }, { level: 2 }, { level: 3 }, { level: 4 }, { level: 5 },
    { level: null }, { level: null, timedOut: true },
  ]);
  assert.equal(t, 'נישיון #16 · 540M · ניש\n👋👊🥊💥🔥🫥⬛');
  assert.equal(L.shareText(null, 10, 'x', [{ level: 1 }]), 'נישיון (סיבוב רנדומלי) · 10M · x\n👋');
});

// ---------- failed answers + owner additions ----------
const Q = { q: 'תנו בר', answers: [{ text: 'פאב', level: 1 }, { text: 'לאגר', level: 2, alts: ['lager'] }] };

test('hashId: stable, path-safe, differs by input', () => {
  assert.equal(L.hashId('אבג'), L.hashId('אבג'));
  assert.notEqual(L.hashId('אבג'), L.hashId('אבד'));
  assert.match(L.hashId('תנו בר שהחבר׳ה יוצאים אליו'), /^[a-z0-9]+$/);
  assert.match(L.questionId(Q), /^q[a-z0-9]+$/);
  assert.match(L.missKey(L.questionId(Q), 'פאנקי'), /^q[a-z0-9]+-[a-z0-9]+$/);
});

test('withExtras: no extras returns the original list untouched', () => {
  assert.equal(L.withExtras(Q, []), Q.answers);
  assert.equal(L.withExtras(Q, [{ qid: 'other', text: 'x', level: 3 }]), Q.answers);
});

test('withExtras: new answer and new spelling, original not mutated', () => {
  const qid = L.questionId(Q);
  const out = L.withExtras(Q, [
    { qid, text: 'פאנקי', level: 4 },
    { qid, text: 'לייגר', altOf: 'לאגר' },
    { qid, text: 'בלי רמה' },
    { qid, text: 'רמה מוזרה', level: 9 },
  ]);
  assert.deepEqual(L.matchAnswer('פאנקי', out), { level: 4, text: 'פאנקי' });
  assert.deepEqual(L.matchAnswer('לייגר', out), { level: 2, text: 'לאגר' });
  assert.equal(L.matchAnswer('בלי רמה', out), null);
  assert.equal(L.matchAnswer('רמה מוזרה', out), null);
  assert.equal(Q.answers.length, 2);
  assert.deepEqual(Q.answers[1].alts, ['lager']);
});

test('withExtras: spelling of an answer that is gone is ignored', () => {
  const out = L.withExtras(Q, [{ qid: L.questionId(Q), text: 'משהו', altOf: 'לא קיים' }]);
  assert.equal(L.matchAnswer('משהו', out), null);
});

test('groupMisses: groups by question + normalized text, counts, status', () => {
  const qid = L.questionId(Q);
  const misses = [
    { qid, q: Q.q, text: 'פאנקי', norm: L.normalize('פאנקי'), at: 1 },
    { qid, q: Q.q, text: 'פאנקי ', norm: L.normalize('פאנקי'), at: 5 },
    { qid, q: Q.q, text: 'פנקי', norm: L.normalize('פנקי'), at: 2, kind: 'typo', suggested: 'פאב' },
    { qid, q: Q.q, text: 'דוגדוג', norm: L.normalize('דוגדוג'), at: 3 },
    { qid, q: Q.q, text: 'lager', norm: L.normalize('lager'), at: 4 },
    { qid: 'qgone', q: 'שאלה שנמחקה', text: 'בלה', norm: 'בלה', at: 9 },
  ];
  const reviewed = [{ id: L.missKey(qid, L.normalize('דוגדוג')), status: 'dismissed' }];
  const groups = L.groupMisses(misses, [Q], [], reviewed);
  const g = groups.find((x) => x.qid === qid);
  assert.equal(g.q, Q.q);
  const by = Object.fromEntries(g.items.map((i) => [i.norm, i]));
  assert.equal(by[L.normalize('פאנקי')].count, 2);
  assert.equal(by[L.normalize('פאנקי')].last, 5);
  assert.equal(by[L.normalize('פאנקי')].status, 'pending');
  assert.equal(by[L.normalize('פנקי')].suggested, 'פאב');
  assert.equal(by[L.normalize('דוגדוג')].status, 'dismissed');
  assert.equal(by[L.normalize('lager')].status, 'listed'); // already an answer now
  assert.equal(g.items[0].norm, L.normalize('פאנקי')); // most missed first
  const gone = groups.find((x) => x.qid === 'qgone');
  assert.equal(gone.q, 'שאלה שנמחקה');
  assert.equal(gone.question, null);
});

test('groupMisses: an added answer marks the miss as listed', () => {
  const qid = L.questionId(Q);
  const misses = [{ qid, q: Q.q, text: 'פאנקי', norm: L.normalize('פאנקי'), at: 1 }];
  const g = L.groupMisses(misses, [Q], [{ qid, text: 'פאנקי', level: 3 }], [{ id: L.missKey(qid, L.normalize('פאנקי')), status: 'added' }]);
  assert.equal(g[0].items[0].status, 'added');
  const g2 = L.groupMisses(misses, [Q], [{ qid, text: 'פאנקי', level: 3 }], []);
  assert.equal(g2[0].items[0].status, 'listed');
});

test('groupMisses: skips junk rows', () => {
  assert.deepEqual(L.groupMisses([null, {}, { qid: 'q1' }, { qid: 'q1', norm: '' }], [Q], [], []), []);
});

// "two people" question: a-b-c-d-e-f-g in a line, plus a twin name for c and d.
const CHAIN = { links: [['א', 'ב'], ['ב', 'גג'], ['גג', 'דד'], ['דד', 'הה'], ['הה', 'וו'], ['וו', 'זז'], ['זז', 'חח']], alts: { 'גג': ['גי'], 'דד': ['גי'] } };

test('chainMatch: level is the number of links minus 1, up to 5', () => {
  assert.deepEqual(L.chainMatch('א וגג', CHAIN), { level: 1, text: 'א וגג' });
  assert.equal(L.chainMatch('א ודד', CHAIN).level, 2);
  assert.equal(L.chainMatch('א זז', CHAIN).level, 5);
  assert.equal(L.chainMatch('א, חח', CHAIN).level, 5);
});

test('chainMatch: a direct link, the same person or an unknown name do not count', () => {
  assert.equal(L.chainMatch('א וב', CHAIN), null);
  assert.equal(L.chainDirect('א וב', CHAIN), true);
  assert.equal(L.chainMatch('גג וגג', CHAIN), null);
  assert.equal(L.chainMatch('א ומישהו', CHAIN), null);
  assert.equal(L.chainDirect('א וגג', CHAIN), false);
});

test('chainMatch: a name that starts with ו, and a shared name takes the best person', () => {
  assert.equal(L.chainMatch('ב ווו', CHAIN).level, 3);
  assert.equal(L.chainMatch('ב וו', CHAIN).level, 3);
  assert.deepEqual(L.chainMatch('א וגי', CHAIN), { level: 2, text: 'א ודד' });
});

test('chainBest: the pair with the most links', () => {
  assert.deepEqual(L.chainBest(CHAIN), { level: 5, text: 'א וחח' });
});
