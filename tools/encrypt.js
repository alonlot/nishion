// Encrypts content.src.js (readable, local only) into content.js (safe to publish).
//
//   node tools/encrypt.js
//
// Password: the NISHION_PASSWORD environment variable, or the first line of
// .password in the project folder. Neither content.src.js nor .password ever
// goes to GitHub (see .gitignore).
//
// Format: AES-256-GCM, key from PBKDF2-SHA256 with a random salt. lock.js
// decrypts it in the browser with the same password.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { webcrypto } = require('crypto');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'content.src.js');
const OUT = path.join(ROOT, 'content.js');
const PASSWORD_FILE = path.join(ROOT, '.password');
const ITERATIONS = 600000;
const MIN_PASSWORD = 12;

const b64 = (bytes) => Buffer.from(bytes).toString('base64');

async function encrypt(obj, password, iterations = ITERATIONS) {
  const { subtle } = webcrypto;
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const base = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt'],
  );
  const data = await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, iter: iterations, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(data)) };
}

function loadSource(file = SRC) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
  if (!sandbox.window.CONTENT) throw new Error(`${file} did not set window.CONTENT`);
  return sandbox.window.CONTENT;
}

function readPassword() {
  if (process.env.NISHION_PASSWORD) return process.env.NISHION_PASSWORD;
  if (fs.existsSync(PASSWORD_FILE)) return fs.readFileSync(PASSWORD_FILE, 'utf8').split(/\r?\n/)[0];
  return '';
}

async function main() {
  const password = readPassword();
  if (password.length < MIN_PASSWORD) {
    console.error(`Password missing or shorter than ${MIN_PASSWORD} characters.`);
    console.error('Put it on the first line of .password, or set NISHION_PASSWORD.');
    process.exit(1);
  }
  const content = loadSource();
  const enc = await encrypt(content, password);
  fs.writeFileSync(OUT,
    '// Encrypted game content. Do not edit: edit content.src.js (local only),\n' +
    '// then run: node tools/encrypt.js\n' +
    `window.CONTENT_LOCKED = ${JSON.stringify(enc)};\n`);
  console.log(`Wrote content.js (${content.questions.length} questions, encrypted).`);
}

module.exports = { encrypt, loadSource };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
