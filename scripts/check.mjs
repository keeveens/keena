// CI sanity checks: JS syntax, notes.js shape, and that referenced local files exist.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

let failed = false;
const fail = m => { console.error('✗ ' + m); failed = true; };
const ok = m => console.log('✓ ' + m);

for (const f of ['script.js', 'notes.js', 'assets.js']) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); ok(`${f} parses`); }
  catch (e) { fail(`${f} has a syntax error:\n${e.stderr}`); }
}

// local files referenced from index.html
const html = readFileSync('index.html', 'utf8');
for (const m of html.matchAll(/(?:src|href)="([^"#?]+)"/g)) {
  const p = m[1];
  if (/^(https?:)?\/\//.test(p) || p.startsWith('mailto:') || p.startsWith('data:')) continue;
  existsSync(p) ? ok(`index.html -> ${p}`) : fail(`index.html references missing file: ${p}`);
}

// notes.js content
const sandbox = { window: {} };
vm.createContext(sandbox);
try { vm.runInContext(readFileSync('notes.js', 'utf8'), sandbox); } catch (e) { fail('notes.js threw: ' + e.message); }
const N = sandbox.window.KOALA_NOTES;
if (!N) fail('notes.js must set window.KOALA_NOTES');
else {
  const need = (cond, msg) => (cond ? ok(msg) : fail(msg));
  need(N.message && typeof N.message.text === 'string' && N.message.text.length > 0, 'message.text is set');
  const pc = N.postcard || {};
  if (pc.postedAt != null) need(!isNaN(new Date(pc.postedAt)), `postcard.postedAt is a valid date (${pc.postedAt})`);
  for (const l of (pc.links || []).filter(l => !l.secret)) need(/^(https?:|mailto:)/i.test(l.url || ''), `link "${l.label}" uses http(s)/mailto`);
  const jarCards = (N.jar && N.jar.cards) || [];
  if (N.jar) need(jarCards.length >= 1, `jar has cards (${jarCards.length}; 5 are drawn)`);
  for (const img of [N.message && N.message.image, pc.front && pc.front.image, ...jarCards.map(c => c.image)].filter(i => i && !/^(https?:)?\/\//.test(i)))
    need(existsSync(img), `image exists: ${img}`);
  // music is optional while you're still choosing a song: warn only
  if (N.music && N.music.src && !existsSync(N.music.src)) console.warn(`! music file not found yet: ${N.music.src} (the speaker button will stay hidden)`);
}

process.exit(failed ? 1 : 0);
