// Password screen. content.js holds the game content encrypted (see tools/encrypt.js);
// this asks for the password, decrypts it into window.CONTENT, then loads the game.
// The password is remembered on the device so friends type it once.
(function (root) {
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  // Throws if the password is wrong.
  async function unlock(locked, password) {
    const subtle = root.crypto.subtle;
    const base = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: b64(locked.salt), iterations: locked.iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
    );
    const plain = await subtle.decrypt({ name: 'AES-GCM', iv: b64(locked.iv) }, key, b64(locked.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { unlock }; return; }

  const KEY = 'nishion.pw';
  const GAME = ['logic.js', 'shared.js', 'admin.js', 'art.js', 'game.js'];
  const $ = (id) => document.getElementById(id);
  const saved = {
    get() { try { return localStorage.getItem(KEY); } catch { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch {} },
    clear() { try { localStorage.removeItem(KEY); } catch {} },
  };

  function loadGame(i = 0) {
    if (i >= GAME.length) return;
    const s = document.createElement('script');
    s.src = GAME[i];
    s.onload = () => loadGame(i + 1);
    document.body.appendChild(s);
  }

  function start(content) {
    root.CONTENT = content;
    $('tagline').textContent = content.tagline || '';
    const crew = [].concat(content.presents || []);
    crew.forEach((name, i) => {
      if (i) { const amp = document.createElement('i'); amp.textContent = '&'; $('crew').append(' ', amp, ' '); }
      $('crew').append(name);
    });
    $('presents').hidden = !crew.length;
    $('lock').remove();
    document.body.classList.remove('locked');
    loadGame();
  }

  function busy(on, msg) {
    $('lockBtn').disabled = on;
    $('lockPw').disabled = on;
    $('lockMsg').textContent = msg || '';
  }

  async function tryPassword(pw, remembered) {
    busy(true, 'פותח…');
    try {
      const content = await unlock(root.CONTENT_LOCKED, pw);
      saved.set(pw);
      start(content);
    } catch {
      if (remembered) saved.clear();
      busy(false, remembered ? '' : 'סיסמה לא נכונה');
      $('lockPw').select();
      $('lockPw').focus();
    }
  }

  $('lockForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const pw = $('lockPw').value.trim(); // phone keyboards like to add a trailing space
    if (pw) tryPassword(pw, false);
  });

  if (!root.CONTENT_LOCKED || !root.crypto || !root.crypto.subtle) {
    busy(true, 'הדפדפן הזה לא יכול לפתוח את המשחק. נסו כרום או ספארי מעודכן.');
    return;
  }
  const pw = saved.get();
  if (pw) tryPassword(pw, true);
  else $('lockPw').focus();
})(typeof window !== 'undefined' ? window : globalThis);
