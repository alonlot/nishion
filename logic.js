// Pure game logic — used by the browser (window.Logic) and by Node tests.
(function (root) {
  const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const METERS = { 1: 10, 2: 30, 3: 60, 4: 120, 5: 250 };
  const MISS_METERS = 3;
  const EMOJI = { 1: '👋', 2: '👊', 3: '🥊', 4: '💥', 5: '🔥' };

  function normalize(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[֑-ׇ]/g, '')
      .replace(/[ךםןףץ]/g, (c) => FINALS[c])
      .replace(/[^\p{L}\p{N}]/gu, '');
  }

  function editDistance(a, b) {
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  // Only an exact (normalized) hit on an answer or one of its alts counts.
  function matchAnswer(input, answers) {
    const q = normalize(input);
    if (!q) return null;
    let best = null;
    for (const a of answers || []) {
      for (const v of [a.text, ...(a.alts || [])]) {
        if (normalize(v) === q && (!best || a.level > best.level)) best = { level: a.level, text: a.text };
      }
    }
    return best;
  }

  // "Did you mean...?" — the closest list answer if the input is probably a misspelling of it.
  function suggest(input, answers) {
    const q = normalize(input);
    if (q.length < 3) return null;
    let best = null, bestD = Infinity;
    for (const a of answers || []) {
      for (const v of [a.text, ...(a.alts || [])]) {
        const t = normalize(v);
        if (!t || t === q) continue;
        const limit = t.length <= 4 ? 1 : t.length <= 8 ? 2 : 3;
        let d = Math.abs(t.length - q.length) <= limit ? editDistance(t, q) : Infinity;
        if (d > limit) d = Infinity;
        if (d === Infinity && (t.includes(q) || q.includes(t)) && Math.min(t.length, q.length) >= 3) d = limit + 0.5;
        if (d < bestD) { bestD = d; best = { level: a.level, text: a.text }; }
      }
    }
    return best;
  }

  // ---------- "two people" question ----------
  // q.chain = { links: [[a, b], ...], alts: { name: [other spellings] } }
  // The player writes two names. The level is the number of links between them:
  // 2 links = level 1 ... 6 or more = level 5. A direct link (1) does not count.
  const chainLevel = (steps) => (steps >= 2 ? Math.min(steps - 1, 5) : null);
  const graphs = new WeakMap();
  function chainGraph(chain) {
    let g = graphs.get(chain);
    if (g) return g;
    const adj = new Map(), names = new Map(), dists = new Map();
    for (const [a, b] of chain.links || []) {
      if (!adj.has(a)) adj.set(a, new Set());
      if (!adj.has(b)) adj.set(b, new Set());
      adj.get(a).add(b); adj.get(b).add(a);
    }
    for (const p of adj.keys()) {
      for (const v of [p, ...((chain.alts || {})[p] || [])]) {
        const n = normalize(v);
        if (!n) continue;
        if (!names.has(n)) names.set(n, new Set());
        names.get(n).add(p); // a shared first name (רוני) can mean two people
      }
    }
    const dist = (from) => {
      if (dists.has(from)) return dists.get(from);
      const d = new Map([[from, 0]]), todo = [from];
      while (todo.length) {
        const u = todo.shift();
        for (const v of adj.get(u) || []) if (!d.has(v)) { d.set(v, d.get(u) + 1); todo.push(v); }
      }
      dists.set(from, d);
      return d;
    };
    g = { adj, names, dist };
    graphs.set(chain, g);
    return g;
  }
  const pairText = (a, b) => `${a} ו${b}`;

  // All the ways to read the input as two known people ("עמרי ונטע", "עמרי נטע", ...).
  function chainPairs(input, chain) {
    const q = normalize(input), g = chainGraph(chain), out = [];
    for (const [n1, as] of g.names) {
      if (!q.startsWith(n1)) continue;
      const rest = q.slice(n1.length);
      for (const r of rest[0] === 'ו' ? [rest, rest.slice(1)] : [rest]) {
        for (const a of as) for (const b of g.names.get(r) || []) if (b !== a) out.push([a, b, g.dist(a).get(b)]);
      }
    }
    return out;
  }

  // { level, text } for a pair that counts, else null.
  function chainMatch(input, chain) {
    let best = null;
    for (const [a, b, steps] of chainPairs(input, chain)) {
      const level = chainLevel(steps);
      if (level && (!best || level > best.level)) best = { level, text: pairText(a, b) };
    }
    return best;
  }

  // True when the input is two people with a direct link (they do not count).
  const chainDirect = (input, chain) => chainPairs(input, chain).some((p) => p[2] === 1);

  // The pair with the most links between them.
  function chainBest(chain) {
    const g = chainGraph(chain);
    let best = null, most = 0;
    for (const a of g.adj.keys()) {
      for (const [b, steps] of g.dist(a)) if (steps > most) { most = steps; best = { level: chainLevel(steps), text: pairText(a, b) }; }
    }
    return best;
  }

  function metersFor(level, timedOut) {
    if (timedOut) return 0;
    return METERS[level] ?? MISS_METERS;
  }

  function dailyIndex(date) {
    const d = date || new Date();
    const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((day - Date.UTC(2026, 11, 1)) / 86400000) + 1;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickQuestions(pool, n, seed) {
    const arr = [...(pool || [])];
    const rnd = mulberry32(seed);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.slice(0, Math.min(n, arr.length));
  }

  function lastAtOrBelow(list, key, value) {
    let found = list[0];
    for (const item of list) if (item[key] <= value) found = item;
    return found;
  }
  const areaFor = (meters, areas) => lastAtOrBelow(areas, 'from', meters);
  const rankFor = (meters, ranks) => lastAtOrBelow(ranks, 'min', meters);

  function shareText(dayNo, meters, rankName, results) {
    const line = results.map((r) => (r.timedOut ? '⬛' : EMOJI[r.level] || '🫥')).join('');
    const head = dayNo == null ? 'נישיון (סיבוב רנדומלי)' : `נישיון #${dayNo}`;
    return `${head} · ${meters}M · ${rankName}\n${line}`;
  }

  // ---------- failed answers + answers the owner added later ----------
  // Short id that is safe as a db path segment (Hebrew is not).
  function hashId(s) {
    let a = 0x811c9dc5, b = 0x9747b28c;
    for (const ch of String(s)) {
      const c = ch.codePointAt(0);
      a = Math.imul(a ^ c, 16777619);
      b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13;
    }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  }
  const questionId = (q) => 'q' + hashId(q.q);
  const missKey = (qid, norm) => qid + '-' + hashId(norm);

  // The question's answers plus the ones the owner approved in the game.
  // extra: { qid, text, level } = new answer, { qid, text, altOf } = another spelling.
  function withExtras(q, extras) {
    const qid = questionId(q);
    const mine = (extras || []).filter((e) => e && e.qid === qid && typeof e.text === 'string' && e.text.trim());
    if (!mine.length) return q.answers;
    const answers = q.answers.map((a) => ({ ...a, alts: [...(a.alts || [])] }));
    for (const e of mine) {
      if (e.altOf) {
        const target = answers.find((a) => a.text === e.altOf);
        if (target) target.alts.push(e.text);
        continue;
      }
      const level = Number(e.level);
      if (Number.isInteger(level) && level >= 1 && level <= 5) answers.push({ text: e.text.trim(), level, alts: [] });
    }
    return answers;
  }

  // Misses grouped per question, then per normalized answer.
  // status: pending | added | dismissed (owner decided) | listed (already counts now)
  function groupMisses(misses, questions, extras, reviewed) {
    const byQid = new Map((questions || []).map((q) => [questionId(q), q]));
    const decided = new Map((reviewed || []).filter(Boolean).map((r) => [r.id, r.status]));
    const groups = new Map();
    for (const m of misses || []) {
      if (!m || !m.qid || !m.norm) continue;
      let g = groups.get(m.qid);
      if (!g) {
        const question = byQid.get(m.qid) || null;
        g = { qid: m.qid, q: question ? question.q : String(m.q || ''), question, items: new Map(), answers: question ? withExtras(question, extras) : [] };
        groups.set(m.qid, g);
      }
      let it = g.items.get(m.norm);
      if (!it) {
        it = { key: missKey(m.qid, m.norm), qid: m.qid, norm: m.norm, count: 0, last: 0, spellings: new Map(), suggested: null, kinds: new Set() };
        g.items.set(m.norm, it);
      }
      it.count++;
      it.last = Math.max(it.last, Number(m.at) || 0);
      const t = String(m.text || '').trim();
      if (t) it.spellings.set(t, (it.spellings.get(t) || 0) + 1);
      if (m.suggested && !it.suggested) it.suggested = String(m.suggested);
      if (m.kind) it.kinds.add(m.kind);
    }
    const out = [];
    for (const g of groups.values()) {
      const items = [...g.items.values()].map((it) => {
        const text = [...it.spellings.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] || it.norm;
        const listed = matchAnswer(text, g.answers) || (g.question && g.question.chain && chainMatch(text, g.question.chain));
        const status = decided.get(it.key) || (listed ? 'listed' : 'pending');
        return { key: it.key, qid: it.qid, norm: it.norm, text, count: it.count, last: it.last, suggested: it.suggested, kinds: [...it.kinds], status };
      });
      items.sort((x, y) => y.count - x.count || y.last - x.last);
      out.push({ qid: g.qid, q: g.q, question: g.question, answers: g.answers, items });
    }
    const pending = (g) => g.items.filter((i) => i.status === 'pending').length;
    out.sort((x, y) => pending(y) - pending(x) || y.items.length - x.items.length);
    return out;
  }

  const Logic = { normalize, matchAnswer, suggest, chainMatch, chainDirect, chainBest, metersFor, hashId, questionId, missKey, withExtras, groupMisses, dailyIndex, pickQuestions, areaFor, rankFor, shareText, mulberry32, METERS, MISS_METERS, EMOJI };
  if (typeof module !== 'undefined' && module.exports) module.exports = Logic;
  else root.Logic = Logic;
})(typeof window !== 'undefined' ? window : globalThis);
