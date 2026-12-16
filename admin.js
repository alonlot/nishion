// Owner-only screen: every answer that didn't count, grouped per question.
// One tap adds it to the game (as a new answer at a nish level, or as another
// spelling of an answer that's already there), or marks it "doesn't count".
(function () {
  const C = window.CONTENT, SH = window.Shared;
  const $ = (id) => document.getElementById(id);
  const LEVEL_COLORS = { 1: '#9aa3a0', 2: '#6fb7ff', 3: '#7be08a', 4: '#ff9a3d', 5: '#ff4fb0' };
  const METERS = window.Logic.METERS;
  const drafts = new Map(); // keeps typed text when the list redraws
  const handled = new Set(); // decided on this visit: stays in place so rows don't jump under the finger
  let filter = 'pending', isOpen = false, dirty = false, loadTimer = 0, timedOut = false;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const day = (ms) => { if (!ms) return ''; const d = new Date(ms); return `${d.getDate()}.${d.getMonth() + 1}`; };
  const STATUS = { added: 'נוסף למשחק', dismissed: 'סומן כלא נחשב', listed: 'כבר נחשב במשחק' };

  function editing() {
    const a = document.activeElement;
    return a && $('admList').contains(a) && (a.tagName === 'INPUT' || a.tagName === 'SELECT');
  }

  function render() {
    if (!isOpen) return;
    if (editing()) { dirty = true; return; }
    dirty = false;
    const list = $('admList'); list.innerHTML = '';
    const note = $('admNote');
    if (!SH.db) { note.textContent = 'אין חיבור לשמירה. זה עובד רק כשפותחים את המשחק בתוך Claude.'; paintTabs(0, 0); return; }
    if (!SH.adminLoaded && !SH.misses.length) {
      note.textContent = timedOut ? 'לא מצליח להגיע לנתונים כרגע. נסו שוב עוד מעט.' : 'טוען…';
      paintTabs(0, 0); return;
    }
    const groups = SH.groups();
    let nPending = 0, nDone = 0;
    for (const g of groups) for (const i of g.items) i.status === 'pending' ? nPending++ : nDone++;
    paintTabs(nPending, nDone);
    note.textContent = groups.length
      ? 'מה שמוסיפים כאן נכנס למשחק מיד, לכולם. כל התשובות נשמרות גם אחרי שמחליטים.'
      : 'עוד אין תשובות שנפלו. ברגע שמישהו יענה משהו שלא ברשימה, זה יופיע כאן.';
    // keep the order steady while the screen is open: decided-on-this-visit counts as waiting
    const waiting = (g) => g.items.filter((i) => i.status === 'pending' || handled.has(i.key)).length;
    groups.sort((a, b) => waiting(b) - waiting(a) || b.items.length - a.items.length || (a.qid < b.qid ? -1 : 1));
    for (const g of groups) {
      const items = g.items.filter((i) => (filter === 'pending' ? i.status === 'pending' || handled.has(i.key) : i.status !== 'pending'));
      if (!items.length) continue;
      const sec = el('section', 'adm-q');
      sec.append(el('h3', null, g.q || '(שאלה בלי טקסט)'));
      if (!g.question) sec.append(el('p', 'adm-gone', 'השאלה הזאת כבר לא במשחק'));
      for (const it of items) sec.append(row(g, it));
      list.append(sec);
    }
    if (groups.length && !list.children.length) {
      list.append(el('p', 'note', filter === 'pending' ? 'אין כלום שמחכה. הכול טופל.' : 'עוד לא טיפלתם באף תשובה.'));
    }
  }

  function paintTabs(p, d) {
    $('admTabPending').textContent = `מחכות (${p})`;
    $('admTabDone').textContent = `טופלו (${d})`;
    $('admTabPending').setAttribute('aria-pressed', filter === 'pending');
    $('admTabDone').setAttribute('aria-pressed', filter === 'done');
  }

  function row(g, it) {
    const li = el('div', 'adm-item');
    const top = el('div', 'adm-top');
    top.append(el('b', null, it.text));
    top.append(el('span', 'adm-n', it.count > 1 ? `ענו את זה ${it.count} פעמים` : 'פעם אחת'));
    if (it.last) top.append(el('span', 'adm-when', day(it.last)));
    if (it.suggested) top.append(el('span', 'adm-hint', `קרוב ל"${it.suggested}"`));
    li.append(top);
    const msg = el('p', 'adm-msg'); msg.hidden = true;

    const act = async (fn, btn) => {
      li.querySelectorAll('button,input,select').forEach((b) => { b.disabled = true; });
      msg.hidden = true;
      handled.add(it.key);
      try { await fn(); }
      catch (e) {
        li.querySelectorAll('button,input,select').forEach((b) => { b.disabled = false; });
        msg.textContent = 'לא נשמר. נסו שוב.'; msg.hidden = false;
        if (btn) btn.focus();
      }
    };

    if (it.status !== 'pending') {
      const done = el('div', 'adm-done');
      done.append(el('span', 'adm-status ' + it.status, STATUS[it.status] || it.status));
      if (it.status !== 'listed') {
        const undo = el('button', 'mini ghost', 'בטל');
        undo.type = 'button';
        undo.addEventListener('click', () => act(() => SH.undo(it), undo));
        done.append(undo);
      }
      li.append(done, msg);
      return li;
    }

    const textId = 'adm-t-' + it.key;
    const lab = el('label', 'adm-label', 'איך זה ייכתב במשחק'); lab.htmlFor = textId;
    const input = el('input', 'adm-text'); input.id = textId; input.value = drafts.has(it.key) ? drafts.get(it.key) : it.text; input.maxLength = 80;
    input.addEventListener('input', () => drafts.set(it.key, input.value));
    li.append(lab, input);
    const getText = () => input.value.trim();
    const needText = () => { if (getText()) return true; msg.textContent = 'צריך טקסט.'; msg.hidden = false; input.focus(); return false; };

    const levels = el('div', 'adm-levels');
    levels.append(el('span', 'adm-cap', 'תשובה חדשה ברמה:'));
    for (const lvl of [1, 2, 3, 4, 5]) {
      const b = el('button', 'lvl');
      b.type = 'button';
      b.style.setProperty('--c', LEVEL_COLORS[lvl]);
      b.append(el('span', null, C.levelNames[lvl]), el('small', null, METERS[lvl] + 'M'));
      b.setAttribute('aria-label', `הוסף כתשובה חדשה ברמה ${C.levelNames[lvl]}`);
      b.addEventListener('click', () => { if (needText()) act(() => SH.approve(it, g.q, { text: getText(), level: lvl }), b); });
      levels.append(b);
    }
    li.append(levels);

    const alt = el('div', 'adm-alt');
    if (g.answers.length) {
      const selId = 'adm-s-' + it.key;
      const sl = el('label', 'adm-cap', 'או כתיב אחר של:'); sl.htmlFor = selId;
      const sel = el('select'); sel.id = selId;
      for (const a of g.answers) {
        const o = el('option', null, `${a.text} (${C.levelNames[a.level]})`); o.value = a.text;
        if (a.text === it.suggested) o.selected = true;
        sel.append(o);
      }
      const add = el('button', 'mini', 'הוסף ככתיב'); add.type = 'button';
      add.addEventListener('click', () => { if (needText()) act(() => SH.approve(it, g.q, { text: getText(), altOf: sel.value }), add); });
      alt.append(sl, sel, add);
    }
    const no = el('button', 'mini ghost', 'לא נחשב'); no.type = 'button';
    no.addEventListener('click', () => act(() => SH.dismiss(it), no));
    alt.append(no);
    li.append(alt, msg);
    return li;
  }

  function setFilter(f) { filter = f; dirty = false; handled.clear(); render(); }
  $('admTabPending').addEventListener('click', () => setFilter('pending'));
  $('admTabDone').addEventListener('click', () => setFilter('done'));
  $('admList').addEventListener('focusout', () => setTimeout(() => { if (dirty && !editing()) render(); }, 0));
  SH.onChange(render);

  window.Admin = {
    open() {
      isOpen = true; timedOut = false; handled.clear();
      clearTimeout(loadTimer);
      loadTimer = setTimeout(() => { timedOut = true; render(); }, 10000);
      render();
      $('panel').scrollIntoView({ block: 'start' });
      $('admHead').focus({ preventScroll: true });
    },
    close() { isOpen = false; clearTimeout(loadTimer); },
  };
})();
