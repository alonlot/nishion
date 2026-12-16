{
  const C = window.CONTENT, L = window.Logic, A = window.Art, SH = window.Shared;
  const $ = (id) => document.getElementById(id);
  const ctx = $('c').getContext('2d');
  const RUN_LEN = 7, TIME = 25;
  const LEVEL_COLORS = { 1: '#9aa3a0', 2: '#6fb7ff', 3: '#7be08a', 4: '#ff9a3d', 5: '#ff4fb0' };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const today = L.dailyIndex(new Date());

  // ---------- storage (optional) ----------
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  // ---------- sound ----------
  let ac = null, muted = !!store.get('nishion-muted');
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tone(freq, dur, type = 'square', vol = 0.08, slide = 0) {
    if (muted || !ac) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  function noise(dur, vol = 0.15) {
    if (muted || !ac) return;
    const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = vol;
    s.buffer = b; s.connect(g).connect(ac.destination); s.start();
  }
  const sfx = {
    punch: (lvl) => { noise(0.12 + lvl * 0.03, 0.12 + lvl * 0.03); tone(180 - lvl * 15, 0.2, 'square', 0.1, -120); },
    whoosh: () => tone(900, 0.35, 'sawtooth', 0.03, -700),
    slap: () => { noise(0.06, 0.08); tone(400, 0.08, 'square', 0.05, -100); },
    block: () => { tone(120, 0.25, 'square', 0.1, -60); noise(0.1, 0.06); },
    tick: () => tone(1200, 0.04, 'square', 0.03),
    step: () => tone(90, 0.04, 'triangle', 0.04),
    area: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'square', 0.05), i * 90)),
    end: () => [784, 659, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.05), i * 110)),
  };
  function paintMute() { $('waves').style.display = muted ? 'none' : ''; $('mute').setAttribute('aria-label', muted ? 'הפעל סאונד' : 'השתק'); }
  $('mute').addEventListener('click', () => { muted = !muted; store.set('nishion-muted', muted); paintMute(); audio(); });
  paintMute();

  // ---------- scene state + loop ----------
  const S = { scene: 'bus', scroll: 0, shake: 0, player: { x: 58, arm: 'guard', walk: false, bob: 0 }, enemy: null };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    A.updateParts(dt);
    S.shake = Math.max(0, S.shake - dt * 30);
    A.drawScene(ctx, S);
    placeBubble();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function tween(ms, fn) {
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (now) => { const k = Math.min(1, (now - t0) / ms); fn(k); k < 1 ? requestAnimationFrame(step) : res(); };
      requestAnimationFrame(step);
    });
  }
  const ease = (k) => 1 - (1 - k) * (1 - k);

  // walking: scroll the world by `dist` px; enemy (if any) moves with the ground
  async function walk(dist, ms) {
    const s0 = S.scroll, e0 = S.enemy ? S.enemy.x : 0;
    let lastStep = 0;
    S.player.arm = 'down';
    await tween(ms, (k) => {
      const d = dist * k;
      S.scroll = s0 + d;
      if (S.enemy) S.enemy.x = e0 - d;
      const ph = Math.floor((performance.now() / 140)) % 2;
      S.player.walk = ph === 0; S.player.bob = ph;
      if (ph !== lastStep) { lastStep = ph; if (ph === 0) { sfx.step(); A.dust(S.player.x - 4); } }
    });
    S.player.walk = false; S.player.bob = 0; S.player.arm = 'guard';
  }

  // ---------- DOM helpers ----------
  const screens = ['title', 'ask', 'end', 'admin'];
  function show(id) { for (const s of screens) $(s).hidden = s !== id; }

  let bubbleOn = false;
  function say(text) { $('bubble').textContent = text; $('bubble').hidden = false; bubbleOn = true; }
  function hush() { $('bubble').hidden = true; bubbleOn = false; }
  function placeBubble() {
    const tag = $('tag'), e = S.enemy;
    const showTag = !!(e && e.tag && e.x < A.W - 8);
    tag.hidden = !showTag;
    if (showTag) {
      if (tag.textContent !== e.tag) tag.textContent = e.tag;
      tag.style.left = (e.x / A.W) * 100 + '%';
      tag.style.top = ((A.GROUND + 3) / A.H) * 100 + '%';
    }
    if (!bubbleOn || !e) return;
    const b = $('bubble');
    b.style.left = Math.min(80, Math.max(20, (e.x / A.W) * 100)) + '%';
    b.style.top = ((A.GROUND - 36) / A.H) * 100 + '%';
  }

  const ltr = (s) => '⁦' + s + '⁩';
  function popup(text, color, shade) {
    const p = $('pop');
    A.pixelText(p, text, { size: 18, color, shade });
    p.hidden = false; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show');
    clearTimeout(popup.t); popup.t = setTimeout(() => { p.hidden = true; }, 950);
  }

  async function banner(text) {
    const b = $('banner'); b.firstElementChild.textContent = text; b.hidden = false;
    await wait(1400); b.hidden = true;
  }

  async function flashTo(scene) {
    const f = $('flash');
    f.style.opacity = '1'; await wait(260);
    S.scene = scene; f.style.opacity = '0'; await wait(200);
  }

  function setHud(meters, n, total) {
    $('meters').textContent = meters + 'M';
    $('qn').textContent = n + '/' + total;
    $('areaName').textContent = L.areaFor(meters, C.areas).name;
  }

  // ---------- phone layout: keep the fight and the answer box both on screen ----------
  const narrow = matchMedia('(max-width: 560px)');
  function fitPlay() {
    if (!document.body.classList.contains('playing') || !narrow.matches) return;
    const vh = window.visualViewport ? window.visualViewport.height : innerHeight;
    const top = $('stage').getBoundingClientRect().top + scrollY - 4;
    const bottom = $('timer').getBoundingClientRect().bottom + scrollY + 8;
    // stage at the top if everything fits, otherwise cut the top of the stage, never the input
    window.scrollTo({ top: Math.max(0, Math.max(top, bottom - vh)), behavior: 'auto' });
  }
  let fitT = 0;
  const fitSoon = (ms = 80) => { clearTimeout(fitT); fitT = setTimeout(fitPlay, ms); };
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => fitSoon());
  addEventListener('resize', () => fitSoon());
  $('ans').addEventListener('focus', () => fitSoon(320));

  // ---------- title ----------
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function renderTitle() {
    show('title');
    hush();
    S.scene = 'bus'; S.player.x = 58; S.player.arm = 'guard';
    const t0 = C.teachers[0];
    S.enemy = { name: t0.look, x: 128, y: A.GROUND, rot: 0, arm: 'stop', white: false, alpha: 1, tag: t0.name };
    A.pixelText($('logo'), 'הנישיון!', { size: 26 });
    const d = new Date();
    $('dayLine').textContent = `משחק יומי #${today} · ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
    $('levels').innerHTML = '';
    for (const lvl of [1, 2, 3, 4, 5]) {
      const s = document.createElement('span');
      s.textContent = C.levelNames[lvl];
      const b = document.createElement('b'); b.textContent = L.METERS[lvl] + 'M'; s.append(b);
      s.style.borderInlineStart = `4px solid ${LEVEL_COLORS[lvl]}`;
      $('levels').append(s);
    }
    const prev = store.get('nishion-day-' + today);
    $('playedNote').hidden = !prev;
    if (prev) $('playedNote').textContent = `כבר שיחקת היום: ${prev.meters}M · ${prev.rank}. אפשר לשחק שוב, אבל התוצאה הראשונה נשמרת.`;
    setHud(0, '-', RUN_LEN);
    paintAdminButton();
  }

  // ---------- owner: answers that didn't count ----------
  function paintAdminButton() {
    const b = $('openAdmin');
    b.hidden = !SH.owner;
    if (!SH.owner) return;
    const n = SH.groups().reduce((s, g) => s + g.items.filter((i) => i.status === 'pending').length, 0);
    $('admCount').textContent = n ? String(n) : '';
    $('admCount').hidden = !n;
  }
  SH.onChange(() => { if (!$('title').hidden) paintAdminButton(); });
  $('openAdmin').addEventListener('click', () => { show('admin'); window.Admin.open(); });
  $('closeAdmin').addEventListener('click', () => { window.Admin.close(); renderTitle(); });

  // ---------- question / answer ----------
  function ask(q, n, total, foe) {
    return new Promise((resolve) => {
      show('ask'); $('ask').classList.remove('done');
      $('vs').textContent = `שאלה ${n}/${total} · ${foe}`;
      $('qtext').textContent = q.q;
      const input = $('ans'); input.value = '';
      const answers = SH.answers(q), logged = new Set();
      const logMiss = (val, kind, sugg) => {
        const k = L.normalize(val);
        if (!k || logged.has(k)) return;
        logged.add(k); SH.logMiss(q, val, kind, sugg);
      };
      setTimeout(() => input.focus({ preventScroll: true }), 50);
      fitSoon(0);
      const bar = $('timer'), fill = bar.firstElementChild;
      const t0 = performance.now(); let lastSec = TIME, done = false;
      const finish = (val, timedOut, match, n) => {
        if (done) return; done = true;
        // no blur: on phones that would close the keyboard, and it can't be reopened without a tap
        clearInterval(iv); onAnswer = null; onYes = null; $('ask').classList.add('done');
        resolve({ val, timedOut, match: match || null, tries: n || 0 });
      };
      const iv = setInterval(() => {
        const left = Math.max(0, TIME - (performance.now() - t0) / 1000);
        fill.style.transform = `scaleX(${left / TIME})`;
        const sec = Math.ceil(left);
        $('secs').textContent = sec;
        bar.classList.toggle('low', left <= 5);
        if (sec !== lastSec) { lastSec = sec; if (sec <= 5 && sec > 0) sfx.tick(); }
        if (left <= 0) { logMiss(input.value, 'timeout'); finish(input.value, true, null, tries); }
      }, 100);
      fill.style.transform = 'scaleX(1)'; bar.classList.remove('low'); $('secs').textContent = TIME;
      hint(null);
      let tries = 0, maybe = null;
      onAnswer = () => {
        // Enter while "התכוונת ל...?" is up = yes (typing would have cleared it)
        if (maybe && !$('yes').hidden) return onYes();
        const val = input.value;
        if (!L.normalize(val)) return;
        const m = L.matchAnswer(val, answers) || (q.chain ? L.chainMatch(val, q.chain) : null);
        if (m) return finish(val, false, m, tries);
        tries++;
        const direct = q.chain && L.chainDirect(val, q.chain);
        maybe = direct ? null : L.suggest(val, answers);
        logMiss(val, direct ? 'direct' : maybe ? 'typo' : 'miss', maybe && maybe.text);
        if (maybe) {
          hint('maybe', `התכוונת ל"${maybe.text}"?`, true);
        } else {
          hint('no', direct ? 'זה קטע ישיר. צריך שרשרת של לפחות 2 קטעים' : pick(C.wrongLines));
          sfx.slap();
          say(pick(C.tauntLines)); clearTimeout(ask.t); ask.t = setTimeout(hush, 1600);
          input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
          input.select();
        }
      };
      onYes = () => { if (maybe) finish(maybe.text, false, maybe, tries); };
    });
  }
  let onAnswer = null, onYes = null;
  $('form').addEventListener('submit', (e) => { e.preventDefault(); if (onAnswer) onAnswer(); });
  $('yes').addEventListener('click', () => { if (onYes) onYes(); });
  // any hint (including "התכוונת ל...?") belongs to the last submit only: typing clears it
  $('ans').addEventListener('input', () => { if (!$('hint').hidden) hint(null); });
  function hint(kind, text, yes) {
    const h = $('hint');
    h.hidden = !kind; h.className = kind || '';
    $('hintText').textContent = text || '';
    $('yes').hidden = !yes;
    if (kind) fitSoon(0);
  }

  // ---------- one fight ----------
  async function fight(q, n, total, meters) {
    const isArs = Math.random() < 0.5;
    const who = pick(isArs ? C.arsim : C.teachers);
    S.enemy = { name: who.look, x: A.W + 24, y: A.GROUND, rot: 0, arm: isArs ? 'crossed' : 'stop', white: false, alpha: 1, tag: who.name };
    await walk(A.W + 24 - 124, 900);
    say(pick(isArs ? C.arsimLines : C.teacherLines));
    const foe = `${who.name} ${who.female ? 'חוסמת' : 'חוסם'} לך את הדרך`;
    clearTimeout(ask.t); ask.t = setTimeout(() => { if (S.enemy) hush(); }, 2600);
    const { val, timedOut, match, tries } = await ask(q, n, total, foe);
    clearTimeout(ask.t); hush(); hint(null);
    S.enemy.tag = null;
    const level = match ? match.level : null;
    const gained = L.metersFor(level, timedOut);

    if (timedOut) {
      sfx.block();
      S.enemy.arm = 'stop';
      await tween(160, (k) => { S.enemy.x = 124 - 30 * Math.sin(k * Math.PI); });
      S.player.arm = 'flail';
      S.shake = reduced ? 0 : 3;
      await tween(250, (k) => { S.player.x = 58 - 10 * Math.sin(k * Math.PI); });
      S.player.arm = 'guard';
      popup(`${C.timeoutName}! ${ltr('0M')}`, '#d0d0d0', '#555');
      await wait(700);
      await tween(400, (k) => { S.enemy.alpha = 1 - k; });
    } else {
      // step in and punch
      await tween(110, (k) => { S.player.x = 58 + 40 * ease(k); });
      S.player.arm = 'punch';
      const hitX = S.enemy.x - 8, hitY = A.GROUND - 20;
      {
        sfx.punch(level);
        S.enemy.white = true; S.enemy.arm = 'flail';
        A.burst(hitX, hitY, level);
        S.shake = reduced ? 0 : 2 + level * 1.5;
        popup(`${C.levelNames[level]}! ${ltr('+' + gained + 'M')}`, '#ffd23f', LEVEL_COLORS[level]);
        await wait(90);
        S.enemy.white = false;
        sfx.whoosh();
        const dist = 60 + level * 45, lift = 10 + level * 14, spins = level * 0.9;
        const x0 = S.enemy.x;
        await tween(600 + level * 120, (k) => {
          S.enemy.x = x0 + dist * k;
          S.enemy.y = A.GROUND - lift * Math.sin(k * Math.PI);
          S.enemy.rot = spins * Math.PI * 2 * k;
        });
      }
      S.player.arm = 'guard';
      await tween(160, (k) => { S.player.x = 98 - 40 * k; });
    }
    S.enemy = null;
    return { level, timedOut, gained, tries, foe: who.name, answer: (val || '').trim(), matched: match && match.text };
  }

  // ---------- run ----------
  let busy = false;
  async function run(mode) {
    if (busy) return; busy = true;
    audio();
    const daily = mode === 'daily';
    const seed = daily ? today * 7919 + 13 : Math.floor(Math.random() * 1e9);
    const qs = L.pickQuestions(C.questions, RUN_LEN, seed);
    let meters = 0; const results = [];
    S.scroll = 0; S.player.x = 58; S.player.arm = 'guard'; S.enemy = null;
    S.scene = L.areaFor(0, C.areas).scene;
    setHud(0, 1, qs.length);
    show('ask'); $('ask').classList.add('done');
    $('vs').textContent = ''; $('qtext').textContent = 'בדרך לבית ספר…'; $('ans').value = '';
    document.body.classList.add('playing');
    // focus inside the tap so phones open the keyboard once and keep it for the whole run
    $('ans').focus({ preventScroll: true });
    if (narrow.matches) fitPlay();
    else $('stage').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    await banner(L.areaFor(0, C.areas).name);
    for (let i = 0; i < qs.length; i++) {
      setHud(meters, i + 1, qs.length);
      const r = await fight(qs[i], i + 1, qs.length, meters);
      const before = L.areaFor(meters, C.areas);
      const from = meters; meters += r.gained;
      results.push({ ...r, q: qs[i] });
      const walkPx = Math.min(160, 24 + r.gained * 0.5);
      const ms = 500 + walkPx * 4;
      const counter = tween(ms, (k) => { $('meters').textContent = Math.round(from + r.gained * k) + 'M'; });
      await Promise.all([walk(walkPx, ms), counter]);
      const after = L.areaFor(meters, C.areas);
      if (after !== before) {
        sfx.area();
        await flashTo(after.scene || 'bus');
        setHud(meters, i + 1, qs.length);
        await banner(after.name);
      }
    }
    sfx.end();
    showEnd(meters, results, daily);
    busy = false;
  }

  // ---------- end ----------
  function bestAnswer(q) {
    const all = [...SH.answers(q), ...(q.chain ? [L.chainBest(q.chain)] : [])].filter(Boolean);
    return all.reduce((a, b) => (b.level > a.level ? b : a), all[0]);
  }

  function showEnd(meters, results, daily) {
    $('ans').blur();
    document.body.classList.remove('playing');
    show('end');
    const rank = L.rankFor(meters, C.ranks).name;
    A.pixelText($('endMeters'), meters + 'M', { size: 24, font: '"Press Start 2P"' });
    $('endRank').textContent = rank;
    $('endSub').textContent = `הגעת עד ${L.areaFor(meters, C.areas).name}${daily ? ` · משחק יומי #${today}` : ' · סיבוב רנדומלי'}`;
    const rows = $('rows'); rows.innerHTML = '';
    for (const r of results) {
      const li = document.createElement('li');
      li.style.setProperty('--lvl', r.level ? LEVEL_COLORS[r.level] : '#555');
      const q = document.createElement('span'); q.className = 'q'; q.textContent = `${r.foe} · ${r.q.q}`;
      const a = document.createElement('span'); a.className = 'a';
      a.textContent = (r.timedOut ? 'נגמר הזמן' : r.matched || r.answer) + (r.tries ? ` · ${r.tries} פספוסים בדרך` : '');
      const m = document.createElement('span'); m.className = 'm';
      const mb = document.createElement('b'); mb.dir = 'ltr'; mb.textContent = '+' + r.gained + 'M';
      const ms = document.createElement('small'); ms.textContent = r.timedOut ? C.timeoutName : r.level ? C.levelNames[r.level] : C.missName;
      m.append(mb, ms);
      const best = bestAnswer(r.q);
      const top = document.createElement('span'); top.className = 'top';
      top.textContent = `הכי ניש: ${best.text}`;
      li.append(q, a, m, top);
      rows.append(li);
    }
    const dayNo = daily ? today : null;
    const text = L.shareText(dayNo, meters, rank, results);
    $('shareBox').textContent = text;
    $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(text);
    $('copyNote').hidden = true;
    if (daily && !store.get('nishion-day-' + today)) store.set('nishion-day-' + today, { meters, rank, text });
    $('panel').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('shareBox').textContent); $('copyNote').textContent = 'הועתק. תדביקו בקבוצה.'; }
    catch { $('copyNote').textContent = 'לא הצלחתי להעתיק. סמנו את הטקסט למעלה והעתיקו ידנית.'; }
    $('copyNote').hidden = false;
  });
  $('again').addEventListener('click', renderTitle);
  $('playDaily').addEventListener('click', () => run('daily'));
  $('playRandom').addEventListener('click', () => run('random'));

  // first paint
  renderTitle();
  SH.connect(window.claude);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!$('title').hidden) A.pixelText($('logo'), 'הנישיון!', { size: 26 }); });
}
