const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const localesDir = process.argv[2];
const root = process.argv[3];
const ver = process.argv[4];
function loadLocale(text, code) {
  const sandbox = { window: {} };
  vm.runInNewContext(text, sandbox, { timeout: 5000 });
  const bag = sandbox.window.__REYNA_I18N;
  return bag && bag[code] ? bag[code] : null;
}
const keys = ['wn_p1','wn_p2','wn_p3','wn_s1','wn_s2','wn_s3','wn_f1','wn_f2','wn_f3'];
const esc = ver.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const subRe = new RegExp('^Reyna\\s+' + esc + '$');
const dateRe = new RegExp('^v' + esc + '\\s');
const s = (o, k) => o && typeof o[k] === 'string' ? o[k].trim() : '';
function loadHead(code) {
  try {
    const rel = 'app/src/locales/' + code + '.js';
    const raw = execFileSync('git', ['-C', root, 'show', 'HEAD:' + rel], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return loadLocale(raw, code);
  } catch { return null; }
}
function info(code) {
  const file = path.join(localesDir, code + '.js');
  if (!fs.existsSync(file)) return { error: 'missing locale file ' + code + '.js' };
  let effective;
  try { effective = loadLocale(fs.readFileSync(file, 'utf8'), code); } catch (e) { return { error: 'locale file ' + code + '.js is not valid: ' + e.message }; }
  if (!effective) return { error: 'locale file ' + code + '.js does not define ' + code };
  const prev = loadHead(code);
  const prevDifferentVersion = !!prev && s(prev, 'about_version') !== ver;
  const wn = {};
  for (const k of keys) {
    const val = s(effective, k);
    const nonempty = val.length > 0;
    let fresh = nonempty;
    if (fresh && prevDifferentVersion) {
      const old = s(prev, k);
      if (old && old === val) fresh = false;
    }
    wn[k] = { nonempty, fresh };
  }
  return {
    about_version: s(effective, 'about_version') === ver,
    whats_sub: subRe.test(s(effective, 'whats_sub')),
    whats_date: dateRe.test(s(effective, 'whats_date')),
    wn
  };
}
console.log(JSON.stringify({ en: info('en'), uk: info('uk') }));
