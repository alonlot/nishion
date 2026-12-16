const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { encrypt, loadSource } = require('../tools/encrypt.js');
const { unlock } = require('../lock.js');

const ROOT = path.join(__dirname, '..');
const sample = { tagline: 'שלום', questions: [{ q: 'תנו משהו', answers: [{ text: 'פאב', level: 1 }] }] };

test('encrypt → unlock gives back the same content', async () => {
  const locked = await encrypt(sample, 'correct horse battery', 1000);
  assert.deepEqual(await unlock(locked, 'correct horse battery'), sample);
});

test('wrong password is rejected', async () => {
  const locked = await encrypt(sample, 'correct horse battery', 1000);
  await assert.rejects(unlock(locked, 'wrong password!!'));
});

test('published content.js has no readable Hebrew', () => {
  const text = fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8');
  assert.ok(!/[֐-׿]/.test(text), 'content.js contains Hebrew: run node tools/encrypt.js');
});

// Only where the readable source and password exist (this computer, not GitHub).
const pwFile = path.join(ROOT, '.password');
const srcFile = path.join(ROOT, 'content.src.js');
test('content.js is up to date with content.src.js', { skip: !(fs.existsSync(pwFile) && fs.existsSync(srcFile)) }, async () => {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'content.js'), 'utf8'), sandbox);
  const password = fs.readFileSync(pwFile, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)[0].trim();
  const opened = await unlock(sandbox.window.CONTENT_LOCKED, password);
  assert.deepEqual(opened, JSON.parse(JSON.stringify(loadSource(srcFile))),
    'content.js is stale or used another password: run node tools/encrypt.js');
});
