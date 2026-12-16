// Shared storage (the artifact's db): every answer that wasn't on the list is kept,
// and answers the owner approves later go live in the game for everyone.
//   misses/<id>    one failed answer  { qid, q, text, norm, kind, suggested, at }
//   extra/<key>    an approved answer { qid, q, text, level } or { qid, q, text, altOf }
//   reviewed/<key> the owner's decision on a miss { qid, norm, status: added|dismissed }
// Without the db (local file, signed out) the game plays exactly as before.
(function () {
  const L = window.Logic, C = window.CONTENT;
  const S = {
    db: null, owner: false, canLog: true,
    extras: [], misses: [], reviewed: [], adminLoaded: false,
  };
  const subs = new Set();
  let unsub = [];
  const emit = () => subs.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
  const STOP = new Set(['invalid_argument', 'quota_exceeded', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed']);

  S.onChange = (fn) => { subs.add(fn); return () => subs.delete(fn); };
  S.answers = (q) => L.withExtras(q, S.extras);

  S.connect = async function (claude) {
    unsub.forEach((u) => u()); unsub = [];
    if (!claude || typeof claude.use !== 'function') return;
    let db = null, user = null;
    try { db = await claude.use('db'); } catch { db = null; }
    try { user = await claude.use('user'); } catch { user = null; }
    S.db = db;
    if (!db) return emit();
    if (user) {
      try { S.owner = !!(await user.isOwner()); } catch { S.owner = false; }
      try { if ((await user.can('data.write')) === false) S.canLog = false; } catch {}
    }
    unsub.push(db.collection('extra').onSnapshot((snap) => {
      S.extras = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    }, () => {}));
    if (S.owner) {
      unsub.push(db.collection('misses').orderBy('at', 'desc').limit(1000).onSnapshot((snap) => {
        S.misses = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        S.adminLoaded = S.adminLoaded || !snap.metadata.fromCache;
        emit();
      }, () => {}));
      unsub.push(db.collection('reviewed').onSnapshot((snap) => {
        S.reviewed = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        emit();
      }, () => {}));
    }
    emit();
  };

  // Called by the game for every answer that didn't count. Fire and forget.
  S.logMiss = function (q, text, kind, suggested) {
    const norm = L.normalize(text);
    if (!S.db || !S.canLog || !norm) return;
    S.db.collection('misses').add({
      qid: L.questionId(q), q: q.q, text: String(text).trim().slice(0, 80), norm: norm.slice(0, 80),
      kind, suggested: suggested || null, at: Date.now(),
    }).catch((e) => { if (e && STOP.has(e.code)) S.canLog = false; });
  };

  S.groups = () => L.groupMisses(S.misses, C.questions, S.extras, S.reviewed);

  // ---------- owner actions ----------
  S.approve = async function (item, q, { text, level, altOf }) {
    const body = { qid: item.qid, q, text: text.trim().slice(0, 80), from: item.norm, at: Date.now() };
    if (altOf) body.altOf = altOf; else body.level = level;
    await S.db.doc('extra/' + item.key).set(body);
    await S.db.doc('reviewed/' + item.key).set({ qid: item.qid, norm: item.norm, status: 'added', at: Date.now() });
  };
  S.dismiss = (item) => S.db.doc('reviewed/' + item.key).set({ qid: item.qid, norm: item.norm, status: 'dismissed', at: Date.now() });
  S.undo = async function (item) {
    await S.db.doc('extra/' + item.key).delete();
    await S.db.doc('reviewed/' + item.key).delete();
  };

  window.Shared = S;
})();
