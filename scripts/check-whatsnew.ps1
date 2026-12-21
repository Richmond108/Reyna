# check-whatsnew.ps1 - refuse a release build when What's New text is stale.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pkg = Get-Content (Join-Path $root 'app\package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$ver = [string]$pkg.version
$mainPath = Join-Path $root 'app\src\main.js'
$errors = @()

# Evaluate the effective I18N object (definitions plus every Object.assign override)
# with Node, then validate the resolved English and Ukrainian values.
$js = @'
const fs = require('fs');
const vm = require('vm');
const mainPath = process.argv[2];
const ver = process.argv[3];
const src = fs.readFileSync(mainPath, 'utf8');
function skipString(s, i) {
  const q = s[i];
  i++;
  while (i < s.length) {
    const c = s[i];
    if (c === '\\') { i += 2; continue; }
    if (c === q) return i + 1;
    i++;
  }
  throw new Error('unterminated string literal');
}
function extractObject(s, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < s.length;) {
    const c = s[i];
    if (c === '"' || c === "'" || c === '`') { i = skipString(s, i); continue; }
    if (c === '/' && s[i + 1] === '/') { const e = s.indexOf('\n', i); if (e < 0) throw new Error('unterminated line comment'); i = e + 1; continue; }
    if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); if (e < 0) throw new Error('unterminated block comment'); i = e + 2; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return s.slice(openIdx, i + 1); }
    i++;
  }
  throw new Error('unbalanced braces in I18N object');
}
const def = /\b(?:const|let|var)\s+I18N\s*=\s*\{/.exec(src);
if (!def) throw new Error('I18N definition not found');
const initial = extractObject(src, def.index + def[0].length - 1);
let code = 'const I18N = ' + initial + ';\n';
code += 'globalThis.__initial = { en: Object.assign({}, I18N.en || {}), uk: Object.assign({}, I18N.uk || {}) };\n';
code += 'globalThis.__blocks = { en: [], uk: [] };\n';
code += 'function __assign(lang, obj) { Object.assign(I18N[lang], obj); globalThis.__blocks[lang].push(obj); }\n';
const re = /\bObject\.assign\(\s*I18N\.(en|uk)\s*,\s*\{/g;
let m;
while ((m = re.exec(src))) {
  const open = m.index + m[0].length - 1;
  const obj = extractObject(src, open);
  code += '__assign(' + JSON.stringify(m[1]) + ', ' + obj + ');\n';
}
code += 'globalThis.__I18N = I18N;\n';
const sandbox = {};
vm.runInNewContext(code, sandbox, { timeout: 5000 });
const I = sandbox.__I18N;
const initialObj = sandbox.__initial;
const blocks = sandbox.__blocks;
const keys = ['wn_p1','wn_p2','wn_p3','wn_s1','wn_s2','wn_s3','wn_f1','wn_f2','wn_f3'];
const allKeys = ['about_version','whats_sub','whats_date'].concat(keys);
const esc = ver.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const subRe = new RegExp('^Reyna\\s+' + esc + '$');
const dateRe = new RegExp('^v' + esc + '\\s');
const s = (o, k) => o && typeof o[k] === 'string' ? o[k].trim() : '';
function info(lang) {
  const effective = I[lang] || {};
  const list = blocks[lang] || [];
  let liveIdx = -1;
  for (let i = list.length - 1; i >= 0; i--) {
    if (allKeys.every((k) => Object.prototype.hasOwnProperty.call(list[i], k))) { liveIdx = i; break; }
  }
  const live = liveIdx >= 0 ? list[liveIdx] : null;
  const earlier = liveIdx >= 0 ? list.slice(0, liveIdx) : list;
  const wn = {};
  for (const k of keys) {
    const val = s(effective, k);
    const present = !!live && Object.prototype.hasOwnProperty.call(live, k) && typeof live[k] === 'string';
    const nonempty = val.length > 0;
    let fresh = present && nonempty;
    if (fresh) {
      const oldVals = [];
      if (initialObj[lang] && typeof initialObj[lang][k] === 'string') oldVals.push(initialObj[lang][k].trim());
      for (const b of earlier) if (b && typeof b[k] === 'string') oldVals.push(b[k].trim());
      if (oldVals.indexOf(val) !== -1) fresh = false;
    }
    wn[k] = { present, nonempty, fresh };
  }
  const liveHas = (k) => !!live && Object.prototype.hasOwnProperty.call(live, k) && typeof live[k] === 'string' && live[k].trim().length > 0;
  return {
    about_version: liveHas('about_version') && s(effective, 'about_version') === ver,
    whats_sub: liveHas('whats_sub') && subRe.test(s(effective, 'whats_sub')),
    whats_date: liveHas('whats_date') && dateRe.test(s(effective, 'whats_date')),
    wn
  };
}
console.log(JSON.stringify({ en: info('en'), uk: info('uk') }));
'@

$prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
try { $raw = @($js | & node - $mainPath $ver 2>$null) } finally { $ErrorActionPreference = $prev }
$nodeCode = $LASTEXITCODE
if ($nodeCode -ne 0 -or -not $raw) {
  Write-Output ('FATAL: What''s New is not updated for ' + $ver)
  Write-Output ('  - could not evaluate I18N from app\src\main.js with Node')
  exit 1
}
try { $resolved = (($raw -join "`n") | ConvertFrom-Json) } catch {
  Write-Output ('FATAL: What''s New is not updated for ' + $ver)
  Write-Output ('  - could not parse I18N evaluation result')
  exit 1
}
$en = $resolved.en
$uk = $resolved.uk
if (-not $en -or -not $uk) {
  $errors += 'I18N.en or I18N.uk is missing'
} else {
  if (-not ($en.about_version -and $uk.about_version)) { $errors += "about_version does not match $ver" }
  if (-not ($en.whats_sub -and $uk.whats_sub)) { $errors += "whats_sub does not name version $ver" }
  if (-not ($en.whats_date -and $uk.whats_date)) { $errors += "whats_date does not start with v$ver" }
  $keys = @('wn_p1','wn_p2','wn_p3','wn_s1','wn_s2','wn_s3','wn_f1','wn_f2','wn_f3')
  foreach ($k in $keys) {
    $e = $en.wn.$k
    $u = $uk.wn.$k
    $eOk = $e -and $e.present -and $e.nonempty
    $uOk = $u -and $u.present -and $u.nonempty
    if (-not ($eOk -and $uOk)) { $errors += "What's New line $k missing in one language" }
    elseif (-not ($e.fresh -and $u.fresh)) { $errors += "What's New line $k still has an old value in one language" }
  }
}
if ($errors.Count -gt 0) {
  Write-Output ('FATAL: What''s New is not updated for ' + $ver)
  $errors | ForEach-Object { Write-Output ('  - ' + $_) }
  exit 1
}
Write-Output ('What''s New check passed for ' + $ver)
