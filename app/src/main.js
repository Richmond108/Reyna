// Reyna frontend. Wires the designed shell to the Tauri + mpv backend.
(() => {
  'use strict';

  const tauri = window.__TAURI__ || null;
  const invoke = tauri ? tauri.core.invoke : mockInvoke;
  const listen = tauri ? tauri.event.listen : async () => () => {};
  const QUERY = new URLSearchParams(location.search);
  const IS_SETTINGS_WINDOW = QUERY.get('window') === 'settings';
  const PREVIEW = !tauri || location.search.includes('preview');
  const appWindow = tauri && tauri.window ? tauri.window.getCurrentWindow() : null;
  const webview = tauri && tauri.webview ? tauri.webview.getCurrentWebview() : null;
  const emitEvent = async (name, payload) => {
    if (tauri && tauri.event && typeof tauri.event.emit === 'function') {
      try { await tauri.event.emit(name, payload); } catch {}
    }
  };
  // Tauri broadcasts every event to all windows, including the sender. Remember what
  // this window emitted so its own listeners can ignore the echo; other windows still apply it.
  const selfEchoQueues = new Map();
  const emitTracked = (name, payload) => {
    try {
      let json;
      try { json = JSON.stringify(payload); } catch {}
      if (typeof json === 'string') {
        const q = selfEchoQueues.get(name) || [];
        q.push({ json, at: Date.now() });
        while (q.length > 8) q.shift();
        selfEchoQueues.set(name, q);
      }
    } catch {}
    return emitEvent(name, payload);
  };
  const isSelfEcho = (name, payload) => {
    const q = selfEchoQueues.get(name);
    if (!q || !q.length) return false;
    const now = Date.now();
    while (q.length && now - q[0].at > 2000) q.shift();
    let json;
    try { json = JSON.stringify(payload); } catch { return false; }
    const idx = q.findIndex((x) => x.json === json);
    if (idx < 0) return false;
    q.splice(idx, 1);
    return true;
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const escAttr = (s) => esc(s).replace(/`/g, '&#96;');
  const APP_VERSION_FALLBACK = '0.1.31';
  let APP_VERSION = '';
  async function loadAppVersion() {
    try {
      const v = await invoke('app_version');
      if (typeof v === 'string' && v.trim()) { APP_VERSION = v.trim(); return; }
    } catch {}
    APP_VERSION = APP_VERSION_FALLBACK;
  }
  const appVersionLabel = () => 'v' + (APP_VERSION || APP_VERSION_FALLBACK);

  // ---------------------------------------------------------------- translations
  // Each language lives in locales/<code>.js and loads only when needed.
  const I18N = {};
  const localeLoads = new Map();
  function localeGlobals(dict, code) {
    const wn = window.__REYNA_WN_I18N && window.__REYNA_WN_I18N[code];
    if (wn) Object.assign(dict, wn);
    const theme = window.__REYNA_THEME_I18N && window.__REYNA_THEME_I18N[code];
    if (theme) Object.assign(dict, theme);
  }
  function ensureLocale(code) {
    const target = normalizeLang(code);
    if (I18N[target]) return Promise.resolve(target);
    if (localeLoads.has(target)) return localeLoads.get(target);
    const load = new Promise((resolve) => {
      const el = document.createElement('script');
      el.src = 'locales/' + encodeURIComponent(target) + '.js';
      el.async = true;
      el.onload = () => {
        localeLoads.delete(target);
        const bag = window.__REYNA_I18N;
        const raw = bag && bag[target];
        if (raw) {
          const dict = Object.assign({}, raw);
          localeGlobals(dict, target);
          I18N[target] = dict;
          try { delete bag[target]; } catch { bag[target] = null; }
        }
        resolve(target);
      };
      el.onerror = () => { localeLoads.delete(target); resolve(target); };
      document.head.appendChild(el);
    });
    localeLoads.set(target, load);
    return load;
  }
  async function loadLanguage(code) {
    const target = normalizeLang(code);
    await ensureLocale('en');
    if (target !== 'en') await ensureLocale(target);
    return target;
  }
  async function syncLanguage() {
    for (let i = 0; i < 4; i++) {
      const code = normalizeLang(settings.language);
      await loadLanguage(code);
      if (normalizeLang(settings.language) === code) return code;
    }
    return normalizeLang(settings.language);
  }
  async function withLocale(code) {
    const target = normalizeLang(code);
    await loadLanguage(target);
    return target === normalizeLang(settings.language);
  }

  const PLURAL_RULES = new Map();
  const PLACEHOLDER_RES = new Map();
  function pluralRulesFor(lang) {
    if (!PLURAL_RULES.has(lang)) {
      let rules = null;
      try { rules = new Intl.PluralRules(lang); } catch {}
      PLURAL_RULES.set(lang, rules);
    }
    return PLURAL_RULES.get(lang);
  }
  function placeholderRe(key) {
    let re = PLACEHOLDER_RES.get(key);
    if (!re) { re = new RegExp('\\{' + String(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\}', 'g'); PLACEHOLDER_RES.set(key, re); }
    return re;
  }
  function t(key, vars) {
    const lang = (settings && settings.language) || 'en';
    const dict = I18N[lang];
    let s = (dict && dict[key]) || I18N.en[key] || key;
    if (dict && vars && typeof vars.n === 'number' && Number.isFinite(vars.n)) {
      const rules = pluralRulesFor(lang);
      if (rules) {
        const variant = dict[key + '_' + rules.select(vars.n)];
        if (variant) s = variant;
      }
    }
    if (vars) for (const k of Object.keys(vars)) s = String(s).replace(placeholderRe(k), vars[k]);
    return s;
  }

  // ---------------------------------------------------------------- demo backend
  const DEMO_LIB = [
    { path: 'E:\\Shows\\Autumn in the Carpathians.mkv', name: 'Autumn in the Carpathians.mkv', kind: 'video', size: 4200000000, folder: 'E:\\Shows', duration: 6720, width: 1920, height: 1080, added: Date.now() - 400000 },
    { path: 'E:\\Shows\\Kyiv at Dawn.mp4', name: 'Kyiv at Dawn.mp4', kind: 'video', size: 1800000000, folder: 'E:\\Shows', duration: 2400, width: 1920, height: 1080, added: Date.now() - 300000 },
    { path: 'E:\\Shows\\The Forest Song.mkv', name: 'The Forest Song.mkv', kind: 'video', size: 2400000000, folder: 'E:\\Shows', duration: 3300, width: 1280, height: 720, added: Date.now() - 200000 },
    { path: 'E:\\Music\\Hutsul Melodies.flac', name: 'Hutsul Melodies.flac', kind: 'audio', size: 42000000, folder: 'E:\\Music', duration: 512, width: 0, height: 0, added: Date.now() - 100000 },
  ];
  async function mockInvoke(cmd, args) {
    if (cmd === 'default_snapshot_dir') return 'C:\\Users\\Richard\\Pictures\\Reyna\\Snapshots';
    if (cmd === 'default_recordings_dir') return 'C:\\Users\\Richard\\Videos\\Reyna Recordings';
    if (cmd === 'startup_files' || cmd === 'dialog_open_media') return [];
    if (cmd === 'dialog_open_folder') return null;
    if (cmd === 'mpv_get_status') return { running: false };
    if (cmd === 'media_thumb') return null;
    if (cmd === 'media_probe') return { duration: 0, width: 0, height: 0, videoCodec: '', audioCodec: '', fps: 0, bitrate: 0, size: 0, container: '' };
    if (cmd === 'mpv_get_info') return { data: {} };
    if (cmd === 'mpv_get_tracks') return [];
    if (cmd === 'ytdl_info') {
      const u = String((args && args.url) || '');
      if (/fail|private|unavailable/i.test(u)) throw new Error('mock metadata probe failed');
      let heights;
      if (/8k|4320/i.test(u)) heights = [4320, 2160, 1440, 1080, 720, 480, 360, 240, 144];
      else if (/144p|low144/i.test(u)) heights = [144];
      else heights = [2160, 1440, 1080, 720, 480, 360, 240, 144];
      const m = u.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
      const id = m ? m[1] : 'demoVideo';
      const dur = /long24h/i.test(u) ? 86400 : 2286;
      return { heights, title: dur > 30000 ? '24 години історії (демо)' : 'Demo YouTube video', duration: dur, thumbnail: `https://i.ytimg.com/vi/${id}/maxresdefault.webp`, id };
    }
    if (cmd === 'ytdl_resolve') {
      const u = String((args && args.url) || '');
      if (/fail|private|unavailable/i.test(u)) throw new Error('mock stream resolve failed');
      const m = u.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
      const id = m ? m[1] : 'demoVideo';
      return { urls: [`https://mock.googlevideo.example/videoplayback?id=${id}`], headers: {}, subtitles: [{ lang: 'uk', name: 'Ukrainian', auto: false }, { lang: 'en-orig', name: 'English (Original)', auto: true }], like_count: 19601998, audio_lang: 'en',
        audio_tracks: [
          { lang: 'en', name: 'English original (default)', original: true, url: `https://mock.googlevideo.example/audio?id=${id}&l=en`, codec: 'opus', abr: 139.8, channels: 2, format_id: '251-28' },
          { lang: 'ar', name: 'Arabic', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=ar`, codec: 'opus', abr: 141.8, channels: 2, format_id: '251-16' },
          { lang: 'de', name: 'German', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=de`, codec: 'opus', abr: 139.3, channels: 2, format_id: '251-10' },
          { lang: 'en-US', name: 'English (US)', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=en-US`, codec: 'opus', abr: 137.5, channels: 2, format_id: '251-6' },
          { lang: 'es', name: 'Spanish', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=es`, codec: 'opus', abr: 140.6, channels: 2, format_id: '251-12' },
          { lang: 'fr', name: 'French', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=fr`, codec: 'opus', abr: 137.0, channels: 2, format_id: '251-5' },
          { lang: 'ja', name: 'Japanese', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=ja`, codec: 'opus', abr: 135.1, channels: 2, format_id: '251-1' },
          { lang: 'pl', name: 'Polish', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=pl`, codec: 'opus', abr: 142.9, channels: 2, format_id: '251-19' },
          { lang: 'ru', name: 'Russian', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=ru`, codec: 'opus', abr: 143.4, channels: 2, format_id: '251-21' },
          { lang: 'uk', name: 'Ukrainian', original: false, url: `https://mock.googlevideo.example/audio?id=${id}&l=uk`, codec: 'opus', abr: 139.0, channels: 2, format_id: '251-8' },
        ] };
    }
    if (cmd === 'ytdl_subtitle_fetch') return 'C:\\Users\\Richard\\AppData\\Local\\Temp\\reyna_sub.vtt';
    if (cmd === 'ytdl_dislikes') return { likes: 19601998, dislikes: 524446, views: 1850046413 };
    if (cmd === 'ytdl_channel') {
      const tab = (args && args.tab) || 'videos';
      const start = Number(args && args.start) || 0;
      const base = YT_PREVIEW_RESULTS.map((r, i) => ({ id: r.id, title: r.title, url: tab === 'shorts' ? 'https://www.youtube.com/shorts/' + r.id : r.url, duration: r.duration, views: r.views, views_text: '', published: '2 дн. тому', thumb: r.thumb || '' }));
      const all = [];
      for (let k = 0; k < 9; k++) base.forEach((r) => all.push(Object.assign({}, r, { id: r.id + (k ? '_' + k : ''), title: k ? r.title + ' ' + (k + 1) : r.title, views_text: k % 2 ? '202 тис.' : '' })));
      const want = Math.max(1, (Number(args && args.end) || (start + 23)) - start + 1);
      const entries = all.slice(start, start + want);
      return { missing: false, tab, channel: { name: 'Demo Channel', handle: '@DemoChannel', subs: '46,9 млн підписників', desc: 'Демо канал для перевірки вигляду сторінки.', avatar: '' }, tabs: [{ id: 'videos', label: 'Відео' }, { id: 'shorts', label: 'Shorts' }, { id: 'live', label: 'Наживо' }, { id: 'playlists', label: 'Списки' }], entries, hasMore: start + want < all.length };
    }
    if (cmd === 'recording_path') { const rdir = args && args.dir ? String(args.dir).replace(/[\\/]+$/, '') : 'C:\\Users\\Richard\\Videos\\Reyna Recordings'; return rdir + '\\sample_record.mp4'; }
    if (cmd === 'finalize_recording') return (args && args.recording) || 'C:\\Users\\Richard\\Videos\\Reyna Recordings\\sample_record.mp4';
    if (cmd === 'tool_gif') return 'C:\\Users\\Richard\\Desktop\\sample.gif';
    return {};
  }

  // ---------------------------------------------------------------- languages
  const LANGS = [
    ['en', 'English', 'us.png', 'English'],
    ['uk', 'Українська', 'ua.png', 'Ukrainian'],
    ['az', 'Azərbaycanca', 'az.png', 'Azerbaijani'],
    ['id', 'Bahasa Indonesia', 'id.png', 'Indonesian'],
    ['ms', 'Bahasa Melayu', 'my.png', 'Malay'],
    ['cs', 'Čeština', 'cz.png', 'Czech'],
    ['cy', 'Cymraeg', 'gb-wls.png', 'Welsh'],
    ['da', 'Dansk', 'dk.png', 'Danish'],
    ['de', 'Deutsch', 'de.png', 'German'],
    ['et', 'Eesti', 'ee.png', 'Estonian'],
    ['es', 'Español', 'es.png', 'Spanish'],
    ['fil', 'Filipino', 'ph.png', 'Filipino'],
    ['fr', 'Français', 'fr.png', 'French'],
    ['ga', 'Gaeilge', 'ie.png', 'Irish'],
    ['gd', 'Gàidhlig', 'gb-sct.png', 'Scottish Gaelic'],
    ['hr', 'Hrvatski', 'hr.png', 'Croatian'],
    ['is', 'Íslenska', 'is.png', 'Icelandic'],
    ['it', 'Italiano', 'it.png', 'Italian'],
    ['sw', 'Kiswahili', 'tz.png', 'Swahili'],
    ['ku', 'Kurdî', 'ku.png', 'Kurdish'],
    ['lv', 'Latviešu', 'lv.png', 'Latvian'],
    ['lt', 'Lietuvių', 'lt.png', 'Lithuanian'],
    ['hu', 'Magyar', 'hu.png', 'Hungarian'],
    ['mt', 'Malti', 'mt.png', 'Maltese'],
    ['nl', 'Nederlands', 'nl.png', 'Dutch'],
    ['nb', 'Norsk', 'no.png', 'Norwegian'],
    ['uz', 'Oʻzbekcha', 'uz.png', 'Uzbek'],
    ['pl', 'Polski', 'pl.png', 'Polish'],
    ['pt-BR', 'Português', 'br.png', 'Portuguese'],
    ['pt-PT', 'Português', 'pt.png', 'Portuguese'],
    ['crh', 'Qırımtatarca', 'crh.png', 'Crimean Tatar'],
    ['ro', 'Română', 'ro.png', 'Romanian'],
    ['sq', 'Shqip', 'al.png', 'Albanian'],
    ['sk', 'Slovenčina', 'sk.png', 'Slovak'],
    ['sl', 'Slovenščina', 'si.png', 'Slovenian'],
    ['fi', 'Suomi', 'fi.png', 'Finnish'],
    ['sv', 'Svenska', 'sv.png', 'Swedish'],
    ['vi', 'Tiếng Việt', 'vn.png', 'Vietnamese'],
    ['tr', 'Türkçe', 'tr.png', 'Turkish'],
    ['el', 'Ελληνικά', 'gr.png', 'Greek'],
    ['be', 'Беларуская', 'be.png', 'Belarusian'],
    ['bg', 'Български', 'bg.png', 'Bulgarian'],
    ['ky', 'Кыргызча', 'kg.png', 'Kyrgyz'],
    ['kk', 'Қазақша', 'kz.png', 'Kazakh'],
    ['mk', 'Македонски', 'mk.png', 'Macedonian'],
    ['ka', 'ქართული', 'ge.png', 'Georgian'],
    ['hy', 'Հայերեն', 'am.png', 'Armenian'],
    ['he', 'עברית', 'il.png', 'Hebrew'],
    ['ur', 'اردو', 'pk.png', 'Urdu'],
    ['ar', 'العربية', 'ar.png', 'Arabic'],
    ['fa', 'فارسی', 'fa-lion.png', 'Persian'],
    ['bn', 'বাংলা', 'bd.png', 'Bengali'],
    ['hi', 'हिन्दी', 'in.png', 'Hindi'],
    ['ta', 'தமிழ்', 'in.png', 'Tamil'],
    ['te', 'తెలుగు', 'in.png', 'Telugu'],
    ['th', 'ไทย', 'th.png', 'Thai'],
    ['ko', '한국어', 'kr.png', 'Korean'],
    ['zh-Hans', '简体中文', 'cn.png', 'Chinese (Simplified)'],
    ['zh-Hant', '繁體中文', 'tw.png', 'Chinese (Traditional)'],
    ['ja', '日本語', 'jp.png', 'Japanese'],
  ].map(([code, native, flag, eng]) => ({ code, native, flag, eng }));
  // Right-to-left languages: Arabic, Hebrew, Urdu, Persian.
  const RTL_LANGS = new Set(['ar', 'he', 'ur', 'fa']);
  function isRtlLang(code) { return RTL_LANGS.has(normalizeLang(code)); }
  const ENABLED_LANGS = ['en','uk','pl','ar','he','ur','fa','az','id','ms','cs','cy','da','de','et','es','fil','fr','ga','gd','hr','is','it','sw','ku','lv','lt','hu','mt','nl','nb','uz','pt-BR','pt-PT','crh','ro','sq','sk','sl','fi','sv','vi','tr','el','be','bg','ky','kk','mk','ka','hy','bn','hi','ta','te','th','ko','zh-Hans','zh-Hant','ja'];
  const LANG_CODES = new Set(LANGS.map((l) => l.code));
  function normalizeLang(value) {
    return typeof value === 'string' && LANG_CODES.has(value) ? value : 'en';
  }
  function langEntry(code) {
    return LANGS.find((l) => l.code === code) || null;
  }
  const LANG_PRIORITY = ['en', 'uk'];
  function orderedLangEntries(includeDisabled) {
    const pool = (includeDisabled ? LANGS.slice() : LANGS.filter((l) => ENABLED_LANGS.includes(l.code)));
    const head = LANG_PRIORITY.map((c) => pool.find((l) => l.code === c)).filter(Boolean);
    const rest = pool.filter((l) => !LANG_PRIORITY.includes(l.code));
    return head.concat(rest);
  }

  // ---------------------------------------------------------------- storage
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
  };
  const hadPriorAppData = (() => {
    try {
      return ['reyna.settings', 'reyna.library', 'reyna.recent', 'reyna.profiles', 'reyna.continue']
        .some((key) => !!localStorage.getItem(key));
    } catch { return false; }
  })();
  const DEFAULT_SETTINGS = { language: 'en', resume: 'always', skipStep: 10, quitWhenQueueEnds: false, snapshotDir: '', recordingDir: '', downloadDir: '', controlStyle: 'clean', theme: 'ion', uiScale: 100, libraryView: 'list', openFiles: 'same', closeToTray: false, rememberWindow: true, keepMiniOnTop: true, controlsOpacity: 100, miniOpacity: 100, spotlightPreferred: false, toolbarPreset: 'default', toolbarHidden: [], toolbarLayout: null, urlQuality: '1080', subLang: 'original', subAuto: 'foreign', subSidecar: true };
  const YT_QUALITY_MIN = 144;
  const YT_QUALITY_MAX = 4320;
  const YT_QUALITY_TTL = 30 * 60 * 1000;
  const YT_QUALITY_CACHE_MAX = 50;
  let settings = Object.assign({}, DEFAULT_SETTINGS, store.get('reyna.settings', {}));
  function normalizeSettings() {
    settings.language = normalizeLang(settings.language);
    settings.urlQuality = normalizeUrlQuality(settings.urlQuality);
    if (settings.subLang == null || settings.subLang === '' || settings.subLang === 'any') settings.subLang = 'original';
    if (!settings.subAuto) settings.subAuto = 'foreign';
    if (typeof settings.subSidecar !== 'boolean') settings.subSidecar = true;
    if (settings.resume !== 'always' && settings.resume !== 'never') settings.resume = 'always';
    if (Number(settings.uiScale) !== 50 && ![75, 90, 100, 110, 125, 150].includes(Number(settings.uiScale))) settings.uiScale = 100;
    settings.uiScale = Number(settings.uiScale) || 100;
    if (settings.theme === 'violet') settings.theme = 'ion';
    if (settings.controlStyle !== 'glass') settings.controlStyle = 'clean';
    if (settings.style_clean_d) delete settings.style_clean_d;
    if (!Array.isArray(settings.favorites)) settings.favorites = [];
    if (!['default', 'minimal', 'custom'].includes(settings.toolbarPreset)) settings.toolbarPreset = 'default';
    if (!settings.playlists || typeof settings.playlists !== 'object') settings.playlists = {};
    if (!Array.isArray(settings.playlists.playlist)) settings.playlists.playlist = [];
    if (!Array.isArray(settings.playlists.video)) settings.playlists.video = [];
  }
  normalizeSettings();
  const DEFAULT_SUBSTYLE = { preset: 'balanced', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'shadow', strength: 'normal', backplate: false, bpOpacity: 65, size: 100, font: 'Segoe UI Semibold', anchor: 'lower', lift: 0, delay: 0, assOverride: true, v: 2 };
  let subStyle = Object.assign({}, DEFAULT_SUBSTYLE, store.get('reyna.substyle', {}));
  subStyle.assOverride = true;
  subStyle.v = 2;
  subStyle.delay = 0;

  // ---------------------------------------------------------------- unified profiles
  let profileApplying = false;
  const PROFILE_SKIP_KEYS = new Set(['favorites', 'playlists', 'language']);
  function profileSettingsSnapshot(src) {
    const out = {};
    const s = src && typeof src === 'object' ? src : {};
    const allowed = new Set([...Object.keys(DEFAULT_SETTINGS), ...Object.keys(settings || {})]);
    for (const k of allowed) {
      if (PROFILE_SKIP_KEYS.has(k)) continue;
      const v = Object.prototype.hasOwnProperty.call(s, k) ? s[k] : DEFAULT_SETTINGS[k];
      if (v === undefined || typeof v === 'function') continue;
      try { out[k] = JSON.parse(JSON.stringify(v)); } catch { out[k] = v; }
    }
    return out;
  }
  function profileSubSnapshot(src) {
    const s = src && typeof src === 'object' ? src : {};
    const d = DEFAULT_SUBSTYLE;
    const num = (v, mn, mx, fb) => { const n = Number(v); return isFinite(n) ? Math.max(mn, Math.min(mx, n)) : fb; };
    const out = {};
    out.preset = ['balanced', 'safe', 'clean'].includes(s.preset) ? s.preset : null;
    out.colour = typeof s.colour === 'string' ? s.colour.slice(0, 24) : d.colour;
    out.hex = typeof s.hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.hex) ? s.hex.toUpperCase() : d.hex;
    out.opacity = num(s.opacity, 50, 100, d.opacity);
    out.edge = ['shadow', 'outline', 'off'].includes(s.edge) ? s.edge : d.edge;
    out.strength = ['thin', 'normal', 'thick'].includes(s.strength) ? s.strength : d.strength;
    out.backplate = !!s.backplate;
    out.bpOpacity = num(s.bpOpacity, 0, 100, d.bpOpacity);
    out.size = num(s.size, 50, 300, d.size);
    out.font = ['Segoe UI Semibold', 'Arial', 'Verdana'].includes(s.font) ? s.font : d.font;
    out.anchor = ['lower', 'middle', 'upper'].includes(s.anchor) ? s.anchor : d.anchor;
    out.lift = num(s.lift, 0, 70, d.lift);
    out.assOverride = true;
    out.v = 2;
    return out;
  }
  function newProfileId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function makeDefaultProfile() { return { id: 'default', builtin: true, name: '', settings: profileSettingsSnapshot(DEFAULT_SETTINGS), subStyle: profileSubSnapshot(DEFAULT_SUBSTYLE) }; }
  const hadSavedProfiles = !!store.get('reyna.profiles', null);
  let profilesState = (() => {
    const saved = store.get('reyna.profiles', null);
    if (saved && typeof saved === 'object' && Array.isArray(saved.profiles)) {
      const profiles = saved.profiles
        .filter((p) => p && typeof p === 'object' && typeof p.id === 'string' && p.id && p.settings && typeof p.settings === 'object')
        .map((p) => ({ id: p.id, builtin: !!p.builtin || p.id === 'default', name: typeof p.name === 'string' ? p.name.slice(0, 48) : '', settings: profileSettingsSnapshot(p.settings), subStyle: profileSubSnapshot(p.subStyle) }));
      if (profiles.length) {
        if (!profiles.some((p) => p.id === 'default')) profiles.unshift(makeDefaultProfile());
        const activeId = profiles.some((p) => p.id === saved.activeId) ? saved.activeId : profiles[0].id;
        return { activeId, profiles };
      }
    }
    const mine = { id: newProfileId(), builtin: false, name: '', settings: profileSettingsSnapshot(settings), subStyle: profileSubSnapshot(subStyle) };
    return { activeId: mine.id, profiles: [makeDefaultProfile(), mine] };
  })();
  function profileDisplayName(p) { if (!p) return ''; return p.name || (p.builtin ? t('profile_default') : t('profile_mine')); }
  function activeProfile() { return profilesState.profiles.find((p) => p.id === profilesState.activeId) || profilesState.profiles[0]; }
  function profileMenuHtml() {
    return profilesState.profiles.map((p) => {
      const on = p.id === profilesState.activeId;
      return `<button type="button" class="pb-pick-opt ${on ? 'is-on' : ''}" data-profile-id="${escAttr(p.id)}" role="option" aria-selected="${on ? 'true' : 'false'}"><span class="pb-opt-main">${esc(profileDisplayName(p))}</span>${on ? '<svg class="ic pb-opt-check"><use href="#i-check"/></svg>' : ''}</button>`;
    }).join('');
  }
  function updateProfileUi() {
    const badge = document.querySelector('#sProfileBadge');
    if (badge) badge.textContent = profileDisplayName(activeProfile());
    const pick = document.querySelector('#profilePickBtn');
    if (pick) {
      const val = pick.querySelector('#profilePickVal');
      const name = profileDisplayName(activeProfile());
      if (val && val.textContent !== name) val.textContent = name;
      pick.setAttribute('aria-label', t('profile_label') + ': ' + name);
    }
    const menu = document.querySelector('#profileMenu');
    if (menu) {
      const html = profileMenuHtml();
      if (menu.dataset.optsHtml !== html) { menu.innerHTML = html; menu.dataset.optsHtml = html; }
    }
    const p = activeProfile();
    const locked = !p || p.builtin;
    ['profile-reset', 'profile-delete', 'profile-rename'].forEach((act) => {
      const btn = document.querySelector('[data-sact="' + act + '"]');
      if (!btn) return;
      const dis = act === 'profile-reset' ? false : locked;
      btn.disabled = dis;
      btn.classList.toggle('is-disabled', dis);
    });
  }
  function saveProfilesState(silent) {
    store.set('reyna.profiles', profilesState);
    if (!silent && !PREVIEW) { try { emitTracked('profiles-changed', profilesState); } catch {} }
    updateProfileUi();
  }
  function syncActiveProfile() {
    if (profileApplying) return;
    let p = activeProfile();
    if (!p) return;
    if (p.builtin) {
      const tn = t('profile_mine');
      const nm = profilesState.profiles.some((x) => profileDisplayName(x).toLowerCase() === tn.toLowerCase()) ? uniqueProfileName(tn) : '';
      const mine = { id: newProfileId(), builtin: false, name: nm, settings: profileSettingsSnapshot(settings), subStyle: profileSubSnapshot(subStyle) };
      profilesState.profiles.push(mine);
      profilesState.activeId = mine.id;
    } else {
      p.settings = profileSettingsSnapshot(settings);
      p.subStyle = profileSubSnapshot(subStyle);
    }
    saveProfilesState(false);
  }
  async function applyProfileById(id) {
    const p = profilesState.profiles.find((x) => x.id === id);
    if (!p) return;
    const prevFav = Array.isArray(settings.favorites) ? settings.favorites.slice() : [];
    const prevPl = settings.playlists && typeof settings.playlists === 'object' ? JSON.parse(JSON.stringify(settings.playlists)) : { playlist: [], video: [] };
    const prevLang = normalizeLang(settings.language);
    profileApplying = true;
    profilesState.activeId = p.id;
    try {
      settings = Object.assign({}, DEFAULT_SETTINGS, profileSettingsSnapshot(p.settings));
      settings.favorites = prevFav;
      settings.playlists = prevPl;
      settings.language = prevLang;
      normalizeSettings();
      subStyle = profileSubSnapshot(p.subStyle);
      subStyle.delay = 0;
      store.set('reyna.settings', settings);
      const sc = Object.assign({}, subStyle); delete sc.delay;
      store.set('reyna.substyle', sc);
      applyTheme(); applyControlsOpacity(); applyUiScale(); applyToolbarCustomization(); applyControlStyle();
      if (P.active) applySubStyle();
      if (!PREVIEW) {
        try { await invoke('save_settings_file', { json: JSON.stringify(settings) }); } catch {}
        try { await invoke('set_close_to_tray', { enabled: !!settings.closeToTray }); } catch {}
        try { await emitEvent('profile-applied', { id: p.id, settings, subStyle: profileSubSnapshot(subStyle), profiles: profilesState }); } catch {}
      }
      if (IS_SETTINGS_WINDOW) { applyStaticI18n(); renderSettings(currentSettingsPage); }
      else {
        applyLanguage();
        if (P.file) { updatePlayerChrome(); updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI(); updateSpeedUI(); updateCC(); renderMiniUi(); renderQueue(); }
        updateMiniPin();
        syncMainTopmost();
      }
      saveProfilesState(true);
      updateProfileUi();
      showSaved();
    } finally { profileApplying = false; }
  }
  function adoptProfileApplied(payload) {
    if (!payload || typeof payload !== 'object') return;
    const prevFav = Array.isArray(settings.favorites) ? settings.favorites.slice() : [];
    const prevPl = settings.playlists && typeof settings.playlists === 'object' ? JSON.parse(JSON.stringify(settings.playlists)) : { playlist: [], video: [] };
    const prevLang = normalizeLang(settings.language);
    profileApplying = true;
    try {
      if (payload.profiles) profilesState = payload.profiles;
      settings = Object.assign({}, DEFAULT_SETTINGS, profileSettingsSnapshot(payload.settings));
      settings.favorites = prevFav;
      settings.playlists = prevPl;
      settings.language = prevLang;
      normalizeSettings();
      subStyle = profileSubSnapshot(payload.subStyle);
      subStyle.delay = 0;
      store.set('reyna.settings', settings);
      const sc = Object.assign({}, subStyle); delete sc.delay;
      store.set('reyna.substyle', sc);
      applyTheme(); applyControlsOpacity(); applyUiScale(); applyToolbarCustomization(); applyControlStyle();
      if (P.active) applySubStyle();
      if (IS_SETTINGS_WINDOW) { applyStaticI18n(); renderSettings(currentSettingsPage); }
      else {
        applyLanguage();
        if (P.file) { updatePlayerChrome(); updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI(); updateSpeedUI(); updateCC(); renderMiniUi(); renderQueue(); }
        updateMiniPin();
        syncMainTopmost();
      }
      updateProfileUi();
    } finally { profileApplying = false; }
  }
  function bindProfileSync() {
    try {
      listen('profiles-changed', (evt) => {
        const st = evt && evt.payload;
        if (!st || typeof st !== 'object' || !Array.isArray(st.profiles)) return;
        if (isSelfEcho('profiles-changed', st)) return;
        profilesState = st;
        const ap = activeProfile();
        if (ap && ap.subStyle) {
          const keepDelay = subStyle.delay || 0;
          subStyle = profileSubSnapshot(ap.subStyle);
          subStyle.delay = keepDelay;
          if (P.active) applySubStyle();
        }
        updateProfileUi();
      }).catch(() => {});
      listen('profile-applied', (evt) => adoptProfileApplied(evt && evt.payload)).catch(() => {});
    } catch {}
  }
  function uniqueProfileName(base) {
    let root = String(base || '').trim().replace(/\s+/g, ' ').slice(0, 48) || t('profile_mine');
    const taken = new Set(profilesState.profiles.map((p) => profileDisplayName(p).toLowerCase()));
    let name = root;
    let n = 2;
    while (taken.has(name.toLowerCase())) { name = (root.replace(/\s*\(\d+\)$/, '') + ' (' + n + ')').slice(0, 48); n++; }
    return name;
  }
  function sanitizeProfileFileName(name) {
    const clean = String(name || '').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return (clean || 'Reyna profile') + '.rprf';
  }
  function parseImportedProfile(raw) {
    let obj;
    try { obj = JSON.parse(raw); } catch { return null; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    if (obj.formatVersion !== 1) return null;
    if (!obj.settings || typeof obj.settings !== 'object' || Array.isArray(obj.settings)) return null;
    if (!obj.subStyle || typeof obj.subStyle !== 'object' || Array.isArray(obj.subStyle)) return null;
    const nm = typeof obj.name === 'string' ? obj.name.trim().replace(/\s+/g, ' ').slice(0, 48) : '';
    return { id: newProfileId(), builtin: false, name: nm, settings: profileSettingsSnapshot(obj.settings), subStyle: profileSubSnapshot(obj.subStyle) };
  }
  function showProfileNameDialog(titleKey, initial, onSave, excludeId) {
    const html = `<section class="ct-dlg pnd-dlg" role="dialog" aria-modal="true" aria-labelledby="pndTitle">
      <header class="ct-head"><h2 class="ct-title" id="pndTitle">${esc(t(titleKey))}</h2><button class="ct-close" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ct-ic"><use href="#i-close"/></svg></button></header>
      <p class="ct-cap">${esc(t('profile_name_desc'))}</p>
      <input class="fld-input pnd-input" id="profileNameInput" type="text" maxlength="48" value="${escAttr(initial || '')}" placeholder="${escAttr(t('profile_name_ph'))}" autocomplete="off" spellcheck="false" aria-labelledby="pndTitle">
      <p class="pnd-err" id="profileNameErr" role="alert" hidden></p>
      <footer class="ct-dfoot"><span class="ct-dsp"></span><button class="ct-dbtn ghost" type="button" data-close-modal>${esc(t('ct_cancel'))}</button><button class="ct-dbtn primary" type="button" id="pndSave">${esc(t('ct_done'))}</button></footer>
    </section>`;
    openModal(html);
    const input = $('#profileNameInput');
    const err = $('#profileNameErr');
    const fail = (msg) => { if (!err) return; err.textContent = msg; err.hidden = false; if (input) input.focus(); };
    const save = () => {
      if (!input) return;
      const name = input.value.trim().replace(/\s+/g, ' ');
      if (!name) { fail(t('profile_name_empty')); return; }
      if (name.length > 48) { fail(t('profile_name_empty')); return; }
      const low = name.toLowerCase();
      if (low === 'default' || low === t('profile_default').toLowerCase()) { fail(t('profile_name_reserved')); return; }
      if (profilesState.profiles.some((p) => p.id !== excludeId && profileDisplayName(p).toLowerCase() === low)) { fail(t('profile_exists')); return; }
      closeModal();
      onSave(name);
    };
    const btn = $('#pndSave');
    if (btn) btn.addEventListener('click', save);
    if (input) {
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
      input.addEventListener('input', () => { if (err) err.hidden = true; });
      setTimeout(() => { try { input.focus(); input.select(); } catch {} }, 30);
    }
  }
  const saveSubStyle = () => {
    const copy = Object.assign({}, subStyle);
    delete copy.delay;
    store.set('reyna.substyle', copy);
    syncActiveProfile();
    if (!PREVIEW) { try { emitTracked('substyle-changed', { subStyle: copy }); } catch {} }
    refreshSubStyleSummary();
  };
  function subStyleSummaryText() {
    const edgeKey = subStyle.edge === 'outline' ? 'sub_edge_outline' : subStyle.edge === 'off' ? 'sub_edge_off' : 'sub_edge_shadow';
    const anchorKey = subStyle.anchor === 'middle' ? 'sub_anchor_middle' : subStyle.anchor === 'upper' ? 'sub_anchor_upper' : 'sub_anchor_lower';
    return [subColourLabel(subStyle.colour || 'White'), (subStyle.size || 100) + ' %', t(edgeKey), t(anchorKey)].join(' · ');
  }
  function refreshSubStyleSummary() {
    const el = document.querySelector('.pb-style-sum');
    if (el) el.textContent = subStyleSummaryText();
  }
  function applyExternalSubStyle(payload) {
    if (isSelfEcho('substyle-changed', payload)) return;
    const raw = payload && payload.subStyle ? payload.subStyle : null;
    if (!raw || typeof raw !== 'object') return;
    const keepDelay = subStyle.delay || 0;
    subStyle = profileSubSnapshot(raw);
    subStyle.delay = keepDelay;
    const copy = Object.assign({}, subStyle);
    delete copy.delay;
    store.set('reyna.substyle', copy);
    if (P.active) applySubStyle();
    refreshSubStyleSummary();
    if (IS_SETTINGS_WINDOW) {
      const cue = document.querySelector('#ssdCue');
      if (cue) applySubPreview(cue);
      const modal = document.querySelector('#modalRoot .ssd');
      if (modal) syncSubStyleUi(modal);
    } else {
      const cc = document.querySelector('#ccMenu');
      if (cc && !cc.hidden) renderCCMenu();
    }
  }
  let subDelayMap = store.get('reyna.subdelay', {});
  if (!subDelayMap || typeof subDelayMap !== 'object' || Array.isArray(subDelayMap)) subDelayMap = {};
  const saveSubDelayMap = () => store.set('reyna.subdelay', subDelayMap);
  function currentSubDelayKey() {
    if (!P.file || !P.file.path) return null;
    const track = P.sid === null || P.sid === undefined ? 'no' : String(P.sid);
    return P.file.path + '::' + track;
  }
  function loadSubDelayForCurrent() {
    const key = currentSubDelayKey();
    let d = 0;
    if (key && Object.prototype.hasOwnProperty.call(subDelayMap, key)) {
      const raw = Number(subDelayMap[key]);
      if (isFinite(raw)) d = Math.max(-30, Math.min(30, raw));
    }
    subStyle.delay = Math.round(d * 10) / 10;
    return subStyle.delay;
  }
  function persistSubDelay() {
    const key = currentSubDelayKey();
    if (!key) return;
    const val = Math.max(-30, Math.min(30, Math.round((Number(subStyle.delay) || 0) * 10) / 10));
    if (Math.abs(val) < 0.001) delete subDelayMap[key];
    else subDelayMap[key] = val;
    saveSubDelayMap();
  }
  let library = store.get('reyna.library', []);
  let resumeMap = store.get('reyna.continue', {});
  if (PREVIEW && !library.length) {
    library = DEMO_LIB.slice();
    resumeMap = {
      [DEMO_LIB[0].path]: { path: DEMO_LIB[0].path, name: DEMO_LIB[0].name, position: 2880, duration: 6720, updated: Date.now() },
      [DEMO_LIB[1].path]: { path: DEMO_LIB[1].path, name: DEMO_LIB[1].name, position: 1970, duration: 2400, updated: Date.now() - 1000 },
    };
  }
  const SLIDER_PERSIST_DELAY = 180;
  function makeDeferredPersist(persist) {
    let timer = 0;
    let dirty = false;
    const flush = () => {
      if (timer) { clearTimeout(timer); timer = 0; }
      if (!dirty) return;
      dirty = false;
      persist();
    };
    const schedule = () => {
      dirty = true;
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, SLIDER_PERSIST_DELAY);
    };
    return { schedule, flush };
  }
  function makeRafTask(fn) {
    let raf = 0;
    return {
      request() {
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; fn(); });
      },
      flush() {
        if (!raf) return;
        cancelAnimationFrame(raf);
        raf = 0;
        fn();
      },
    };
  }
  const applyUiScaleRaf = makeRafTask(applyUiScale);
  const applyControlsOpacityRaf = makeRafTask(applyControlsOpacity);
  const settingsPersist = makeDeferredPersist(() => {
    applyUiScaleRaf.flush();
    applyControlsOpacityRaf.flush();
    saveSettings();
    showSaved();
  });
  const subStylePreviewRaf = makeRafTask(() => { if (P.active) applySubStyle(); });
  const subStylePersist = makeDeferredPersist(() => {
    subStylePreviewRaf.flush();
    saveSubStyle();
  });
  const saveSettings = () => {
    settings.language = normalizeLang(settings.language);
    store.set('reyna.settings', settings);
    syncActiveProfile();
    if (!PREVIEW) {
      try { invoke('save_settings_file', { json: JSON.stringify(settings) }).catch(() => {}); } catch {}
      emitTracked('settings-changed', settings);
    }
  };
  async function applyExternalSettings(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
    if (isSelfEcho('settings-changed', raw)) return;
    const nextSettings = Object.assign({}, DEFAULT_SETTINGS, settings, raw);
    if (sameSettings(nextSettings, settings)) return;
    settings = nextSettings;
    normalizeSettings();
    store.set('reyna.settings', settings);
    await syncLanguage();
    applyTheme();
    applyControlsOpacity();
    applyUiScale();
    applyToolbarCustomization();
    applyControlStyle();
    if (!PREVIEW) { try { invoke('set_close_to_tray', { enabled: !!settings.closeToTray }); } catch {} }
    if (IS_SETTINGS_WINDOW) {
      applyStaticI18n();
      renderSettings(currentSettingsPage);
    } else {
      applyLanguage();
      if (P.file) { updatePlayerChrome(); updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI(); updateSpeedUI(); updateCC(); renderMiniUi(); renderQueue(); }
      updateMiniPin();
      syncMainTopmost();
    }
  }
  async function loadSettingsFile() {
    if (PREVIEW) return;
    try {
      const raw = await invoke('load_settings_file');
      if (!raw || typeof raw !== 'string') return;
      let stored;
      try { stored = JSON.parse(raw); } catch { return; }
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return;
      settings = Object.assign({}, DEFAULT_SETTINGS, store.get('reyna.settings', {}), stored);
      normalizeSettings();
      store.set('reyna.settings', settings);
    } catch {}
  }
  const saveLibrary = () => store.set('reyna.library', library);
  const saveResume = () => store.set('reyna.continue', resumeMap);
  let recentList = store.get('reyna.recent', []);
  if (!Array.isArray(recentList)) recentList = [];
  recentList = recentList.filter((p) => typeof p === 'string' && p);
  const saveRecent = () => store.set('reyna.recent', recentList);
  let urlMetaMap = store.get('reyna.urlmeta', {});
  if (!urlMetaMap || typeof urlMetaMap !== 'object' || Array.isArray(urlMetaMap)) urlMetaMap = {};
  const saveUrlMeta = () => store.set('reyna.urlmeta', urlMetaMap);
  function pushRecent(path) {
    if (!path) return;
    recentList = [path].concat(recentList.filter((p) => p !== path)).slice(0, 24);
    saveRecent();
  }
  function itemFromPathFallback(path, duration, name) {
    const clean = String(path || '');
    const remote = isRemotePath(clean);
    const meta = remote ? urlMetaFor(clean) : null;
    return {
      path: clean,
      name: remote ? urlItemName(clean) : (name || baseName(clean) || clean),
      kind: kindOf(clean),
      size: 0,
      folder: remote ? '' : clean.replace(/[\\/][^\\/]+$/, ''),
      duration: (meta && meta.duration) || duration || 0,
      width: 0,
      height: 0,
    };
  }
  function recentItems() {
    return recentList.map((p) => library.find((i) => i.path === p) || itemFromPathFallback(p, 0));
  }
  const saveAll = () => { saveSettings(); saveLibrary(); saveResume(); };
  const isRemotePath = (p) => typeof p === 'string' && /^https?:/i.test(p);
  function urlMetaFor(path) {
    if (!path) return null;
    const key = isYouTubeUrl(path) ? youtubeVideoKey(path) : ('url:' + String(path));
    const meta = key ? urlMetaMap[key] : null;
    return meta && typeof meta === 'object' ? meta : null;
  }
  function urlMetaSave(path, info) {
    if (!path) return false;
    const key = isYouTubeUrl(path) ? youtubeVideoKey(path) : ('url:' + String(path));
    if (!key) return false;
    const prev = urlMetaMap[key] && typeof urlMetaMap[key] === 'object' ? urlMetaMap[key] : {};
    const title = info && info.title ? String(info.title).trim() : (prev.title || '');
    const duration = Number(info && info.duration) > 0 ? Number(info.duration) : (prev.duration || 0);
    const thumbnail = info && info.thumbnail ? String(info.thumbnail) : (prev.thumbnail || '');
    const changed = !urlMetaMap[key] || prev.title !== title || prev.duration !== duration || prev.thumbnail !== thumbnail;
    urlMetaMap[key] = { title, duration, thumbnail };
    if (changed) {
      const keys = Object.keys(urlMetaMap);
      if (keys.length > 200) keys.slice(0, keys.length - 200).forEach((k) => delete urlMetaMap[k]);
      saveUrlMeta();
    }
    return changed;
  }
  function urlItemName(path) {
    const meta = urlMetaFor(path);
    if (meta && meta.title) return String(meta.title).slice(0, 120) + '.url';
    if (isYouTubeUrl(path)) {
      const key = youtubeVideoKey(path) || '';
      const id = key.startsWith('yt:') ? key.slice(3) : '';
      return 'YouTube' + (id ? ': ' + id : '') + '.url';
    }
    return (urlTitle(path) || String(path || '')).slice(0, 100) + '.url';
  }
  function remoteThumbSrc(path) {
    if (isYouTubeUrl(path)) {
      const key = youtubeVideoKey(path) || '';
      const id = key.startsWith('yt:') ? key.slice(3) : '';
      if (id) return `https://i.ytimg.com/vi/${id}/hq720.jpg`;
    }
    const meta = urlMetaFor(path);
    if (meta && meta.thumbnail && /^https?:/i.test(meta.thumbnail)) return meta.thumbnail;
    return '';
  }
  function applyRemoteMeta(path, info) {
    if (!path) return;
    let changed = info ? urlMetaSave(path, info) : false;
    const meta = urlMetaFor(path);
    if (!meta) return;
    const titleName = meta.title ? String(meta.title).slice(0, 120) + '.url' : '';
    library.forEach((it) => {
      if (!it || it.path !== path) return;
      if (titleName && it.name !== titleName) { it.name = titleName; changed = true; }
      if (meta.duration > 0 && Math.abs((it.duration || 0) - meta.duration) > 1) { it.duration = meta.duration; changed = true; }
    });
    if (changed) saveLibrary();
    const resume = resumeMap[path];
    if (resume) {
      let rChanged = false;
      if (titleName && resume.name !== titleName) { resume.name = titleName; rChanged = true; }
      if (meta.duration > 0 && Math.abs((resume.duration || 0) - meta.duration) > 1) { resume.duration = meta.duration; rChanged = true; }
      if (rChanged) { saveResume(); changed = true; }
    }
    if (P && Array.isArray(P.queue)) {
      P.queue.forEach((entry) => {
        if (!entry || entry.path !== path) return;
        if (titleName && entry.name !== titleName) { entry.name = titleName; changed = true; }
        if (meta.duration > 0 && Math.abs((entry.duration || 0) - meta.duration) > 1) { entry.duration = meta.duration; changed = true; }
      });
    }
    if (P && P.file && P.file.path === path) {
      if (titleName && P.file.name !== titleName) { P.file.name = titleName; changed = true; }
      if (meta.duration > 0 && !P.duration) P.duration = meta.duration;
      if (typeof updatePlayerChrome === 'function') updatePlayerChrome();
    }
    if (changed && currentMode === 'home') renderHome();
  }
  function syncStoredRemoteMeta() {
    const paths = new Set();
    library.forEach((it) => { if (it && isRemotePath(it.path)) paths.add(it.path); });
    Object.keys(resumeMap).forEach((p) => { if (isRemotePath(p)) paths.add(p); });
    paths.forEach((p) => applyRemoteMeta(p));
  }
  function prefetchMissingUrlMeta() {
    const seen = new Set();
    const list = [];
    const add = (p) => { if (!p || seen.has(p) || !isYouTubeUrl(p) || urlMetaFor(p)) return; seen.add(p); list.push(p); };
    recentList.slice(0, 6).forEach(add);
    Object.keys(resumeMap).forEach((p) => { if (resumeMap[p] && isYouTubeUrl(p)) add(p); });
    library.forEach((it) => { if (it && isYouTubeUrl(it.path)) add(it.path); });
    list.slice(0, 4).forEach((p, i) => { setTimeout(() => { prefetchYtInfo(p); }, 900 + i * 450); });
  }
  async function pruneMissingFiles() {
    if (PREVIEW) return false;
    const checkPaths = new Set();
    library.forEach((it) => { if (it && typeof it.path === 'string' && !isRemotePath(it.path)) checkPaths.add(it.path); });
    recentList.forEach((p) => { if (typeof p === 'string' && !isRemotePath(p)) checkPaths.add(p); });
    Object.keys(resumeMap).forEach((key) => {
      const entry = resumeMap[key];
      const p = entry && entry.path ? entry.path : key;
      if (typeof p === 'string' && !isRemotePath(p)) checkPaths.add(p);
    });
    const paths = Array.from(checkPaths);
    if (!paths.length) return false;
    let flags;
    try { flags = await invoke('paths_exist', { paths }); } catch { return false; }
    if (!Array.isArray(flags) || flags.length !== paths.length) return false;
    const missing = new Set();
    paths.forEach((p, i) => { if (!flags[i]) missing.add(p); });
    if (!missing.size) return false;
    const beforeLib = library.length;
    const beforeRecent = recentList.length;
    library = library.filter((it) => !(it && missing.has(it.path)));
    let changedResume = false;
    Object.keys(resumeMap).forEach((key) => {
      const entry = resumeMap[key];
      const p = entry && entry.path ? entry.path : key;
      if (missing.has(p)) { delete resumeMap[key]; changedResume = true; }
    });
    recentList = recentList.filter((p) => !missing.has(p));
    const changed = library.length !== beforeLib || recentList.length !== beforeRecent || changedResume;
    if (!changed) return false;
    saveLibrary();
    if (changedResume) saveResume();
    saveRecent();
    return true;
  }

  // ---------------------------------------------------------------- helpers
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }
  function fmtDurShort(sec) {
    if (!isFinite(sec) || sec <= 0) return '';
    sec = Math.round(sec);
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h > 0 ? t('dur_hm', { h, m }) : t('dur_m', { m });
  }
  function fmtSize(bytes) {
    if (!bytes) return '';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0, v = bytes;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (v >= 100 || i === 0 ? v.toFixed(0) : v.toFixed(1)) + ' ' + u[i];
  }
  function fmtBitrate(bps) {
    if (!bps) return '';
    return (bps / 1e6).toFixed(1) + ' Mbps';
  }
  function fmtSpeed(s) {
    return (Math.round(s * 100) / 100) + '×';
  }
  function kindOf(path) {
    const m = /\.([a-z0-9]+)$/i.exec(path || '');
    const ext = m ? m[1].toLowerCase() : '';
    const video = ['mp4','mkv','avi','mov','wmv','webm','gif','m4v','flv','mpg','mpeg','ts','m2ts','mts','3gp','ogv','vob','asf','rmvb','divx'];
    const audio = ['mp3','flac','wav','aac','m4a','ogg','opus','wma','ape','mka','alac','aiff','aif','wv','tta','dsf'];
    return video.includes(ext) ? 'video' : audio.includes(ext) ? 'audio' : 'video';
  }
  function baseName(p) { return String(p).replace(/[\\/]+$/, '').split(/[\\/]/).pop() || String(p); }
  function stemOf(name) { return String(name).replace(/\.[^.]+$/, ''); }
  function resLabel(item) {
    if (!item || !item.width) return '';
    const h = item.height;
    if (h >= 2160) return '2160p';
    if (h >= 1440) return '1440p';
    if (h >= 1080) return '1080p';
    if (h >= 720) return '720p';
    return h + 'p';
  }
  function durationOf(item) { return (item && item.duration) || 0; }
  let savedTimer = null;
  function showSaved() {
    const badge = $('#sSaved');
    if (!badge) return;
    clearTimeout(savedTimer);
    badge.hidden = false;
    badge.classList.remove('is-off');
    savedTimer = setTimeout(() => {
      badge.classList.add('is-off');
      savedTimer = setTimeout(() => {
        badge.hidden = true;
        badge.classList.remove('is-off');
      }, 260);
    }, 1600);
  }
  const thumbCache = new Map();
  const thumbNodes = new Map();
  const durNodes = new Map();
  const thumbQueue = [];
  const thumbPending = new Set();
  let thumbRunning = 0;
  const probeDone = new Set();
  const probeAttempts = new Map();
  const probeFailUntil = new Map();
  const PROBE_MAX_TRIES = 3;
  const PROBE_RETRY_DELAY = 1200;
  const PROBE_FAIL_COOLDOWN = 60000;
  function probeLog(path, status, detail) {
    try {
      let arr = [];
      try { arr = JSON.parse(localStorage.getItem('reyna.probe.log') || '[]') || []; } catch { arr = []; }
      if (!Array.isArray(arr)) arr = [];
      arr.push({ at: Date.now(), path: String(path || ''), status, detail: String(detail == null ? '' : detail).slice(0, 240) });
      while (arr.length > 24) arr.shift();
      localStorage.setItem('reyna.probe.log', JSON.stringify(arr));
    } catch {}
  }
  const probeCache = new Map();
  const PROBE_CACHE_MAX = 60;
  function probeCacheGet(path, size) {
    const e = probeCache.get(path);
    if (!e) return null;
    if (size && e.size && e.size !== size) return null;
    return e.data;
  }
  function probeCacheSet(path, data, size) {
    if (!path || !data) return;
    const sz = Number(size || data.size || 0) || 0;
    probeCache.delete(path);
    probeCache.set(path, { size: sz, data });
    while (probeCache.size > PROBE_CACHE_MAX) {
      const oldest = probeCache.keys().next().value;
      if (oldest === undefined) break;
      probeCache.delete(oldest);
    }
  }
  const probeQueued = new Set();
  const probeQueue = [];
  let probeRunning = 0;
  let mediaEpoch = 0;
  let lazyObserver = null;
  const lazyObserved = new Set();
  let lazyFallbackBound = false;
  let lazyFallbackRaf = 0;
  const LAZY_ROOT_MARGIN = '320px 0px';

  function thumbTime(time) {
    const v = Number(time);
    return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
  }
  function thumbKey(path, item, time) {
    const mt = item && item.mtime;
    let key = mt === undefined || mt === null || mt === '' ? path : `${path}|${mt}`;
    if (typeof time === 'number' && isFinite(time) && time > 0) key += `|t=${thumbTime(time).toFixed(2)}`;
    return key;
  }
  function cachedThumbFor(path, key) {
    if (thumbCache.has(key)) return thumbCache.get(key);
    const remote = path && isRemotePath(path) ? remoteThumbSrc(path) : '';
    if (remote) {
      thumbCache.set(key, remote);
      return remote;
    }
    return null;
  }
  function isAudioItem(path, item) {
    return !!((item && item.kind === 'audio') || kindOf(path) === 'audio');
  }
  function registerThumbNode(img, key) {
    if (!img || !key) return;
    let set = thumbNodes.get(key);
    if (!set) { set = new Set(); thumbNodes.set(key, set); }
    for (const node of set) if (!node.isConnected) set.delete(node);
    set.add(img);
  }
  function unregisterThumbNode(img) {
    if (!img) return;
    const key = img.getAttribute('data-thumb-key');
    if (!key) return;
    const set = thumbNodes.get(key);
    if (!set) return;
    set.delete(img);
    if (!set.size) thumbNodes.delete(key);
  }
  function indexThumbNodes(root) {
    if (!root) return;
    root.querySelectorAll('img[data-thumb-key]').forEach((img) => {
      const key = img.getAttribute('data-thumb-key');
      if (key) registerThumbNode(img, key);
    });
  }
  function unindexThumbNodes(root) {
    if (!root) return;
    root.querySelectorAll('img[data-thumb-key]').forEach(unregisterThumbNode);
  }
  function indexDurNodes(root) {
    if (!root) return;
    root.querySelectorAll('[data-dur-path]').forEach((node) => {
      const path = node.getAttribute('data-dur-path');
      if (!path) return;
      let set = durNodes.get(path);
      if (!set) { set = new Set(); durNodes.set(path, set); }
      for (const n of set) if (!n.isConnected) set.delete(n);
      set.add(node);
    });
  }
  function unindexDurNodes(root) {
    if (!root) return;
    root.querySelectorAll('[data-dur-path]').forEach((node) => {
      const path = node.getAttribute('data-dur-path');
      const set = path ? durNodes.get(path) : null;
      if (!set) return;
      set.delete(node);
      if (!set.size) durNodes.delete(path);
    });
  }
  function applyThumb(key) {
    const data = thumbCache.get(key);
    if (!data) return;
    const nodes = thumbNodes.get(key);
    if (!nodes) return;
    for (const node of nodes) {
      if (!node.isConnected) { nodes.delete(node); continue; }
      if (node.tagName !== 'IMG') continue;
      node.src = data;
      node.style.display = 'block';
      if (node.parentElement) node.parentElement.classList.add('has-thumb');
    }
    if (!nodes.size) thumbNodes.delete(key);
  }
  function clearThumbCacheFor(paths) {
    const list = Array.from(new Set((paths || []).filter(Boolean)));
    if (!list.length || PREVIEW) return;
    invoke('clear_thumbs_paths', { paths: list }).catch(() => {});
  }
  function clearAllThumbCache() {
    if (PREVIEW) return;
    invoke('clear_thumbs_all').catch(() => {});
  }
  function applyProbe(item) {
    if (!item) return;
    const nodes = durNodes.get(item.path);
    if (!nodes) return;
    for (const node of nodes) {
      if (!node.isConnected) { nodes.delete(node); continue; }
      if (node.classList.contains('rdur') || node.classList.contains('qdur')) node.textContent = item.duration ? fmtTime(item.duration) : '';
      else node.textContent = itemMeta(item);
    }
    if (!nodes.size) durNodes.delete(item.path);
  }
  function enqueueThumb(path, key, item, time) {
    if (!path || !key || isRemotePath(path) || isAudioItem(path, item) || thumbCache.has(key) || thumbPending.has(key) || PREVIEW) return;
    thumbPending.add(key);
    const at = typeof time === 'number' && isFinite(time) && time > 0 ? thumbTime(time) : undefined;
    thumbQueue.push({ path, key, time: at });
    pumpThumbs();
  }
  function requestThumb(path, item, time) {
    enqueueThumb(path, thumbKey(path, item, time), item, time);
  }
  function pumpThumbs() {
    while (thumbRunning < 2 && thumbQueue.length) {
      const job = thumbQueue.shift();
      const epoch = mediaEpoch;
      thumbRunning++;
      const args = job.time ? { path: job.path, time: job.time } : { path: job.path };
      invoke('media_thumb', args).then((data) => {
        if (epoch !== mediaEpoch) return;
        thumbCache.set(job.key, data || null);
        if (data) applyThumb(job.key);
      }).catch(() => {
        if (epoch === mediaEpoch) thumbCache.set(job.key, null);
      }).finally(() => {
        if (epoch === mediaEpoch) thumbPending.delete(job.key);
        thumbRunning--;
        pumpThumbs();
      });
    }
  }
  function requestProbe(item) {
    const path = typeof item === 'string' ? item : (item && item.path);
    if (!path || isRemotePath(path) || probeDone.has(path) || probeQueued.has(path) || PREVIEW) return;
    if ((probeFailUntil.get(path) || 0) > Date.now()) return;
    probeQueued.add(path);
    probeQueue.push(path);
    pumpProbes();
  }
  function scheduleProbeRetry(path, delay) {
    setTimeout(() => {
      if (probeDone.has(path) || probeQueued.has(path)) return;
      const hasDur = P.queue.some((qe) => qe.path === path && qe.duration) || library.some((i) => i.path === path && i.duration);
      if (hasDur) { probeDone.add(path); return; }
      requestProbe(path);
    }, delay);
  }
  function probeFailed(path, detail) {
    const n = (probeAttempts.get(path) || 0) + 1;
    probeAttempts.set(path, n);
    probeLog(path, 'error', detail);
    if (n >= PROBE_MAX_TRIES) {
      probeAttempts.delete(path);
      probeFailUntil.set(path, Date.now() + PROBE_FAIL_COOLDOWN);
      return;
    }
    scheduleProbeRetry(path, PROBE_RETRY_DELAY * n);
  }
  function pumpProbes() {
    while (probeRunning < 2 && probeQueue.length) {
      const path = probeQueue.shift();
      const epoch = mediaEpoch;
      probeRunning++;
      invoke('media_probe', { path }).then((info) => {
        const item = library.find((i) => i.path === path);
        if (info) probeCacheSet(path, info, (item && item.size) || info.size);
        if (epoch !== mediaEpoch) return;
        if (!info || !(Number(info.duration) > 0)) { probeFailed(path, info ? 'no duration' : 'empty result'); return; }
        probeDone.add(path);
        probeAttempts.delete(path);
        probeFailUntil.delete(path);
        probeLog(path, 'ok', 'duration ' + Math.round(info.duration));
        let qChanged = false;
        for (const qe of P.queue) {
          if (qe.path === path && Math.abs((qe.duration || 0) - info.duration) > 1) { qe.duration = info.duration; qChanged = true; }
        }
        let changed = false;
        if (item) {
          if (Math.abs((item.duration || 0) - info.duration) > 1) { item.duration = info.duration; changed = true; }
          if (info.width && item.width !== info.width) { item.width = info.width; changed = true; }
          if (info.height && item.height !== info.height) { item.height = info.height; changed = true; }
          if (changed) saveLibrary();
        }
        if (changed || qChanged) {
          applyProbe(item || { path, name: '', kind: kindOf(path), duration: info.duration || 0, size: info.size || 0 });
          if (qChanged) updateQueueSummary();
          if (item && P.file && P.file.path === path) updatePlayerChrome();
        }
      }).catch((err) => {
        if (epoch !== mediaEpoch) return;
        probeFailed(path, err && err.message ? err.message : String(err || 'probe failed'));
      }).finally(() => {
        if (epoch === mediaEpoch) probeQueued.delete(path);
        probeRunning--;
        pumpProbes();
      });
    }
  }
  function ensureLazyObserver() {
    if (lazyObserver) return lazyObserver;
    lazyObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        triggerLazyNode(entry.target);
      }
    }, { root: null, rootMargin: LAZY_ROOT_MARGIN, threshold: 0.01 });
    return lazyObserver;
  }
  function unobserveLazyNode(node) {
    lazyObserved.delete(node);
    if (lazyObserver) lazyObserver.unobserve(node);
  }
  function clearLazyNodes(root) {
    if (!root || !lazyObserved.size) return;
    for (const node of Array.from(lazyObserved)) {
      if (root.contains(node)) unobserveLazyNode(node);
    }
  }
  function triggerLazyNode(node) {
    if (!node || !node.isConnected) { if (node) unobserveLazyNode(node); return; }
    const key = node.getAttribute('data-lazy-thumb');
    if (key) {
      const path = node.getAttribute('data-lazy-thumb-path') || key;
      const timeAttr = node.getAttribute('data-lazy-thumb-time');
      const time = timeAttr != null && timeAttr !== '' ? Number(timeAttr) : undefined;
      node.removeAttribute('data-lazy-thumb');
      node.removeAttribute('data-lazy-thumb-path');
      node.removeAttribute('data-lazy-thumb-time');
      enqueueThumb(path, key, null, time);
    }
    const probePath = node.getAttribute('data-lazy-probe');
    if (probePath) {
      node.removeAttribute('data-lazy-probe');
      requestProbe(probePath);
    }
    if (!node.hasAttribute('data-lazy-thumb') && !node.hasAttribute('data-lazy-probe')) unobserveLazyNode(node);
  }
  function scheduleLazyFallback() {
    if (lazyObserver || lazyFallbackRaf) return;
    lazyFallbackRaf = requestAnimationFrame(() => {
      lazyFallbackRaf = 0;
      scanLazyFallback();
    });
  }
  function scanLazyFallback() {
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const margin = 320;
    for (const node of Array.from(lazyObserved)) {
      if (!node.isConnected || (!node.hasAttribute('data-lazy-thumb') && !node.hasAttribute('data-lazy-probe'))) { unobserveLazyNode(node); continue; }
      const r = node.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.bottom >= -margin && r.top <= vh + margin && r.right >= -margin && r.left <= vw + margin) triggerLazyNode(node);
    }
  }
  function ensureLazyFallback() {
    if (lazyFallbackBound) return;
    lazyFallbackBound = true;
    window.addEventListener('scroll', scheduleLazyFallback, { capture: true, passive: true });
    window.addEventListener('resize', scheduleLazyFallback);
    document.addEventListener('visibilitychange', scheduleLazyFallback);
  }
  function observeLazyNodes(root) {
    if (!root) return;
    const nodes = root.querySelectorAll('[data-lazy-thumb],[data-lazy-probe]');
    if (!nodes.length) return;
    if (typeof IntersectionObserver === 'function') {
      const obs = ensureLazyObserver();
      nodes.forEach((node) => {
        if (lazyObserved.has(node)) return;
        lazyObserved.add(node);
        obs.observe(node);
      });
    } else {
      nodes.forEach((node) => lazyObserved.add(node));
      ensureLazyFallback();
      scheduleLazyFallback();
    }
  }
  function resetLazyObservers() {
    if (lazyObserver) { lazyObserver.disconnect(); lazyObserver = null; }
    lazyObserved.clear();
    if (lazyFallbackRaf) { cancelAnimationFrame(lazyFallbackRaf); lazyFallbackRaf = 0; }
    if (lazyFallbackBound) {
      window.removeEventListener('scroll', scheduleLazyFallback, true);
      window.removeEventListener('resize', scheduleLazyFallback);
      document.removeEventListener('visibilitychange', scheduleLazyFallback);
      lazyFallbackBound = false;
    }
  }
  function resetMediaState() {
    mediaEpoch++;
    thumbCache.clear();
    thumbPending.clear();
    thumbQueue.length = 0;
    thumbNodes.clear();
    probeDone.clear();
    probeQueued.clear();
    probeQueue.length = 0;
    durNodes.clear();
    resetLazyObservers();
  }
  function lazyThumbAttr(item, time) {
    if (!item) return '';
    const path = item.path;
    if (isRemotePath(path)) return '';
    if (isAudioItem(path, item)) return '';
    const key = thumbKey(path, item, time);
    if (thumbCache.has(key)) return '';
    const at = typeof time === 'number' && isFinite(time) && time > 0 ? thumbTime(time) : 0;
    return ` data-lazy-thumb="${escAttr(key)}" data-lazy-thumb-path="${escAttr(path)}"${at ? ` data-lazy-thumb-time="${at}"` : ''}`;
  }
  function lazyRowAttrs(item, withProbe = true, time) {
    if (!item) return '';
    let attrs = lazyThumbAttr(item, time);
    if (withProbe && !item.duration && !probeDone.has(item.path) && !probeQueued.has(item.path)) attrs += ` data-lazy-probe="${escAttr(item.path)}"`;
    return attrs;
  }
  function itemMeta(item) {
    const parts = [];
    const folder = item.folder ? baseName(item.folder) : '';
    if (item.year) parts.push(String(item.year));
    else if (folder) parts.push(folder);
    if (item.duration) parts.push(fmtDurShort(item.duration));
    const res = resLabel(item);
    if (res) parts.push(res);
    if (!parts.length && item.size) parts.push(fmtSize(item.size));
    return parts.join(' · ');
  }
  function libItem(path, rawName) {
    const existing = library.find((i) => i.path === path);
    if (existing) return existing;
    const remote = isRemotePath(path);
    const name = rawName || (remote ? urlItemName(path) : baseName(path));
    const folder = remote ? '' : path.replace(/[\\/][^\\/]+$/, '');
    const item = { path, name, kind: kindOf(path), size: 0, folder, duration: 0, width: 0, height: 0, added: Date.now() };
    library.push(item);
    return item;
  }
  function dismissToast(node) {
    if (!node || !node.isConnected || node.classList.contains('is-out')) return;
    node.classList.add('is-out');
    setTimeout(() => node.remove(), 190);
  }
  function pruneToasts(root) {
    if (!root) return;
    const live = Array.from(root.children).filter((n) => !n.classList.contains('is-out'));
    for (let i = 0; i < live.length - 3; i++) dismissToast(live[i]);
  }
  function toast(html, ms = 3200) {
    const root = $('#toastRoot');
    const node = el('div', 'toast', html);
    root.appendChild(node);
    pruneToasts(root);
    setTimeout(() => dismissToast(node), ms);
    return node;
  }
  let undoToastNode = null, undoTimer = null;
  function showUndoToast(label, onUndo) {
    if (undoToastNode) dismissToast(undoToastNode);
    clearTimeout(undoTimer);
    const node = el('div', 'toast', `<span class="t-label">${esc(label)}</span><button class="t-btn" type="button">${esc(t('undo'))}</button>`);
    const btn = node.querySelector('.t-btn');
    btn.addEventListener('click', () => {
      dismissToast(node);
      if (undoToastNode === node) undoToastNode = null;
      clearTimeout(undoTimer);
      try { onUndo(); } catch {}
    });
    const root = $('#toastRoot');
    root.appendChild(node);
    pruneToasts(root);
    undoToastNode = node;
    undoTimer = setTimeout(() => { dismissToast(node); if (undoToastNode === node) undoToastNode = null; }, 5000);
    return node;
  }
  // ---------------------------------------------------------------- views and language
  let currentTab = 'home';
  let ytFilter = 'all';
  let ytQuery = '';
  let ytResults = [];
  let ytLoading = false;
  let ytErr = '';
  let ytSeq = 0;
  let ytLastRan = '';
  let ytDlState = null;
  const YT_HISTORY_MAX = 10;
  let ytHistory = (() => {
    try {
      const raw = store.get('reyna.yt.history', []);
      return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string' && x.trim()).slice(0, YT_HISTORY_MAX) : [];
    } catch { return []; }
  })();
  function ytHistorySave() { try { store.set('reyna.yt.history', ytHistory); } catch {} }
  function ytHistoryAdd(q) {
    const v = String(q || '').trim();
    if (!v) return;
    const low = v.toLowerCase();
    ytHistory = [v].concat(ytHistory.filter((x) => x.toLowerCase() !== low)).slice(0, YT_HISTORY_MAX);
    ytHistorySave();
  }
  function ytHistoryRemove(q) {
    const low = String(q || '').toLowerCase();
    ytHistory = ytHistory.filter((x) => x.toLowerCase() !== low);
    ytHistorySave();
  }
  function ytHistoryClear() { ytHistory = []; ytHistorySave(); }
  function ytHistRender() {
    const box = $('#ytHist');
    const input = $('#ytQuery');
    if (!box || !input) return;
    const typed = input.value.trim().toLowerCase();
    const items = ytHistory.filter((x) => !typed || x.toLowerCase().includes(typed));
    if (!items.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = '<div class="yt-hist-head"><span>' + esc(t('yt_hist_recent')) + '</span><button class="yt-hist-clear" type="button" data-yt-hist-clear>' + esc(t('clear')) + '</button></div>'
      + items.map((x) => '<div class="yt-hist-row"><button class="yt-hist-go" type="button" data-yt-hist-go="' + escAttr(x) + '"><svg class="ic"><use href="#i-search"/></svg><span>' + esc(x) + '</span></button><button class="yt-hist-x" type="button" data-yt-hist-x="' + escAttr(x) + '" aria-label="' + escAttr(t('close')) + '"><svg class="ic"><use href="#i-close"/></svg></button></div>').join('');
    box.hidden = false;
  }
  function ytHistHide() { const box = $('#ytHist'); if (box) box.hidden = true; }
  let currentMode = 'home';
  let libMenuNode = null;

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', settings.theme || 'ion');
  }
  function uiScale() {
    const v = Number(settings.uiScale) || 100;
    return Math.max(50, Math.min(200, v));
  }
  let appliedUiScaleValue = 0;
  function applyUiScale() {
    try {
      const v = uiScale();
      document.documentElement.style.zoom = v === 100 ? '' : String(v / 100);
      document.documentElement.setAttribute('data-uiscale', String(v));
      invalidateToolbarNaturals();
      const changed = v !== appliedUiScaleValue;
      appliedUiScaleValue = v;
      requestAnimationFrame(() => { refreshHomeIndicatorsInstant(); fitToolbarClusters(); if (changed && winMode === 'mini') applyMiniAspect(true); });
    } catch {}
  }
  function sameSettings(a, b) {
    const canon = (v) => {
      if (Array.isArray(v)) return v.map(canon);
      if (v && typeof v === 'object') {
        const o = {};
        Object.keys(v).sort().forEach((k) => { o[k] = canon(v[k]); });
        return o;
      }
      return v;
    };
    try { return JSON.stringify(canon(a)) === JSON.stringify(canon(b)); } catch { return false; }
  }
  function applyControlsOpacity() {
    const v = Math.max(40, Math.min(100, Number(settings.controlsOpacity) || 100));
    document.documentElement.style.setProperty('--ctrl-op', String(v / 100));
    const m = Math.max(30, Math.min(100, Number(settings.miniOpacity) || 100));
    document.documentElement.style.setProperty('--mini-op', String(m / 100));
  }
  function hexAlpha(hex, pct) {
    const a = Math.max(0, Math.min(255, Math.round((pct / 100) * 255))).toString(16).padStart(2, '0');
    const clean = String(hex || '#000000').replace('#', '').padStart(6, '0').slice(-6);
    // mpv reads colors as #AARRGGBB, alpha first.
    return ('#' + a + clean).toLowerCase();
  }
  let lastSentSubProps = Object.create(null);
  function resetSubStyleIpcCache() { lastSentSubProps = Object.create(null); }
  function applySubStyle() {
    if (!P.active) return;
    const s = subStyle;
    const size = Math.round(36 * (s.size || 100) / 100 * 10) / 10;
    const anchorBase = s.anchor === 'upper' ? 34 : s.anchor === 'middle' ? 66 : 100;
    const pos = Math.max(0, anchorBase - (Number(s.lift) || 0) * 0.45);
    const strengthScale = s.strength === 'thin' ? 0.55 : s.strength === 'thick' ? 1.8 : 1;
    let outline = s.edge === 'outline' ? 2.4 * strengthScale : 0.6;
    let shadow = s.edge === 'shadow' ? 3.4 * strengthScale : 0;
    if (s.edge === 'off') { outline = 0; shadow = 0; }
    let borderStyle = 'outline-and-shadow';
    if (s.backplate) { borderStyle = 'opaque-box'; outline = Math.max(1.5, outline); shadow = 0; }
    else if (s.edge === 'outline') borderStyle = 'outline-and-shadow';
    const props = {
      'sub-font-size': size,
      'sub-font': s.font || 'Segoe UI Semibold',
      'sub-color': hexAlpha(s.hex || '#FFFFFF', s.opacity == null ? 100 : s.opacity),
      'sub-border-style': borderStyle,
      'sub-back-color': hexAlpha('#000000', s.backplate ? (s.bpOpacity == null ? 65 : s.bpOpacity) : 0),
      'sub-outline-size': outline,
      'sub-shadow-offset': shadow,
      'sub-pos': pos,
      'sub-delay': Number(s.delay) || 0,
      'sub-ass-override': s.assOverride ? 'force' : 'scale',
    };
    Object.entries(props).forEach(([name, value]) => {
      if (lastSentSubProps[name] === value) return;
      lastSentSubProps[name] = value;
      invoke('mpv_set_prop', { name, value }).catch(() => {
        if (lastSentSubProps[name] === value) delete lastSentSubProps[name];
      });
    });
    const prev = document.getElementById('spPreviewCue');
    if (prev) applySubPreview(prev);
  }
  function applySubPreview(node) {
    const s = subStyle;
    node.style.color = s.hex || '#FFFFFF';
    node.style.opacity = String((s.opacity == null ? 100 : s.opacity) / 100);
    node.style.fontFamily = `"${s.font || 'Segoe UI Semibold'}", "Segoe UI", sans-serif`;
    node.style.fontSize = Math.round(17 * (s.size || 100) / 100) + 'px';
    const strengthScale = s.strength === 'thin' ? 0.45 : s.strength === 'thick' ? 2.1 : 1;
    let shadowCss = 'none';
    let outlineCss = 'none';
    const ow = 1.1 * strengthScale;
    if (s.edge === 'shadow') shadowCss = `0 ${2.2 * strengthScale}px ${3.6 * strengthScale}px rgba(0,0,0,.98), 0 0 ${1.5 * strengthScale}px rgba(0,0,0,.95), 1px 1px 0 rgba(0,0,0,.9)`;
    if (s.edge === 'outline') outlineCss = `-${ow}px -${ow}px 0 rgba(0,0,0,.98), ${ow}px -${ow}px 0 rgba(0,0,0,.98), -${ow}px ${ow}px 0 rgba(0,0,0,.98), ${ow}px ${ow}px 0 rgba(0,0,0,.98), 0 0 2px rgba(0,0,0,.95)`;
    node.style.textShadow = s.edge === 'off' ? 'none' : (shadowCss !== 'none' ? shadowCss : outlineCss);
    node.style.background = s.backplate ? `rgba(0,0,0,${(s.bpOpacity == null ? 65 : s.bpOpacity) / 100})` : 'transparent';
    node.style.padding = s.backplate ? '3px 6px' : '0';
    const cue = node.closest ? node.closest('.sp-pv-cue') : null;
    if (cue) {
      const base = s.anchor === 'upper' ? 34 : s.anchor === 'middle' ? 20 : 6;
      const liftPx = Math.max(0, Math.min(24, (Number(s.lift) || 0) * 0.35));
      cue.style.bottom = Math.round(base + liftPx) + 'px';
    }
  }
  function applyStaticI18n() {
    const lang = normalizeLang(settings.language);
    const rtl = isRtlLang(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach((n) => { n.textContent = t(n.getAttribute('data-i18n')); });
    $$('[data-i18n-title]').forEach((n) => { n.title = t(n.getAttribute('data-i18n-title')); });
    $$('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', t(n.getAttribute('data-i18n-aria'))); });
    $$('[data-i18n-tip]').forEach((n) => { n.setAttribute('data-tip', t(n.getAttribute('data-i18n-tip'))); });
    $$('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.getAttribute('data-i18n-ph')); });
    if (IS_SETTINGS_WINDOW) syncSettingsWindowTitle();
    try { if (currentMode === 'home') renderQueuePill(); } catch {}
  }
  function syncSettingsWindowTitle() {
    const title = t('settings') + ' · Reyna';
    document.title = title;
    if (appWindow && typeof appWindow.setTitle === 'function') {
      try {
        const res = appWindow.setTitle(title);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
    }
  }
  let homeViewInTimer = 0;
  let playerViewInTimer = 0;
  function setMode(mode) {
    currentMode = mode;
    document.documentElement.setAttribute('data-mode', mode === 'settings' ? 'home' : mode);
    const homeView = $('#homeView');
    const homeWasHidden = homeView.hidden;
    homeView.hidden = mode !== 'home';
    if (mode === 'home' && homeWasHidden) {
      homeView.classList.remove('view-in');
      void homeView.offsetWidth;
      homeView.classList.add('view-in');
      clearTimeout(homeViewInTimer);
      homeViewInTimer = setTimeout(() => homeView.classList.remove('view-in'), 220);
    }
    const playerView = $('#playerView');
    const playerWasHidden = playerView.hidden;
    playerView.hidden = mode !== 'player';
    if (mode === 'player' && playerWasHidden) {
      playerView.classList.remove('view-in');
      void playerView.offsetWidth;
      playerView.classList.add('view-in');
      clearTimeout(playerViewInTimer);
      playerViewInTimer = setTimeout(() => playerView.classList.remove('view-in'), 280);
    }
    $('#settingsView').hidden = mode !== 'settings';
    const qCollapseBtn = $('#qCollapse');
    if (qCollapseBtn) qCollapseBtn.hidden = mode !== 'home';
    const qStartBtn = $('#qStart');
    if (qStartBtn) qStartBtn.hidden = mode !== 'home' || !P.queue.length;
    renderQueuePill();
  }

  // ---------------------------------------------------------------- home render
  function filteredItems() {
    const all = library.slice();
    const list = currentTab === 'video' ? all.filter((i) => i.kind === 'video')
      : currentTab === 'music' ? all.filter((i) => i.kind === 'audio') : all;
    return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  }
  function resumeItem(r) {
    return library.find((i) => i.path === r.path) || itemFromPathFallback(r.path, r.duration, r.name);
  }
  function continueList() {
    return Object.values(resumeMap)
      .filter((r) => r && r.path && r.position > 4 && !continueFinished(r.position, r.duration))
      .sort((a, b) => (b.updated || 0) - (a.updated || 0));
  }
  let homeIndicatorsReady = false;
  let mainWindowRevealed = false;
  function positionHomeIndicators() {
    const nav = $('#tabs');
    if (nav) {
      const ind = nav.querySelector(':scope > .tabs-ind');
      const active = nav.querySelector('.tab.is-active');
      if (ind) {
        if (!active || active.offsetWidth <= 0) ind.style.opacity = '0';
        else {
          ind.style.width = active.offsetWidth + 'px';
          ind.style.height = active.offsetHeight + 'px';
          ind.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
          ind.style.opacity = '1';
        }
      }
    }
    const box = $('#viewToggle');
    if (box) {
      const ind = box.querySelector(':scope > .vt-ind');
      const active = box.querySelector('.vt.is-on');
      const shown = active && active.offsetWidth > 0 && box.offsetParent !== null;
      if (ind) {
        if (!shown) ind.style.opacity = '0';
        else {
          ind.style.width = active.offsetWidth + 'px';
          ind.style.height = active.offsetHeight + 'px';
          ind.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
          ind.style.opacity = '1';
        }
      }
    }
  }
  function primeHomeIndicators() {
    if (homeIndicatorsReady) return;
    homeIndicatorsReady = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $$('#tabs > .tabs-ind, #viewToggle > .vt-ind').forEach((n) => n.classList.remove('no-anim'));
    }));
  }
  function refreshHomeIndicatorsInstant() {
    const nodes = $$('#tabs > .tabs-ind, #viewToggle > .vt-ind');
    nodes.forEach((n) => n.classList.add('no-anim'));
    positionHomeIndicators();
    requestAnimationFrame(() => requestAnimationFrame(() => nodes.forEach((n) => n.classList.remove('no-anim'))));
  }
  const YT_PREVIEW_RESULTS = [
    { id: 'MngUqB3Yr9w', url: 'https://www.youtube.com/watch?v=MngUqB3Yr9w', title: 'Modern History of Ukraine', channel: 'Murfety', duration: 1263, views: 1070268, live: false, thumb: 'https://i.ytimg.com/vi/MngUqB3Yr9w/hq720.jpg' },
    { id: 'MDN-DtJMs4Y', url: 'https://www.youtube.com/watch?v=MDN-DtJMs4Y', title: 'A Brief History Of Ukraine (And Why Russia Wants To Control It)', channel: 'History Hit', duration: 1109, views: 3816136, live: false, thumb: 'https://i.ytimg.com/vi/MDN-DtJMs4Y/hq720.jpg' },
    { id: 'necEgCnbFcw', url: 'https://www.youtube.com/watch?v=necEgCnbFcw', title: "How 'the Ukraine' became Ukraine (1187-1992): A Brief History", channel: 'Apostolic Majesty', duration: 6258, views: 202498, live: false, thumb: 'https://i.ytimg.com/vi/necEgCnbFcw/hq720.jpg' }
  ];
  function fmtCompactCount(n) {
    n = Number(n) || 0;
    if (n < 1000) return String(n);
    const lang = (settings && settings.language) || 'en';
    const units = [[1e9, 'count_b'], [1e6, 'count_m'], [1e3, 'count_k']];
    for (const [u, key] of units) {
      if (n >= u) {
        const x = n / u;
        const r = x >= 10 ? Math.floor(x) : Math.floor(x * 10) / 10;
        let out;
        try { out = r.toLocaleString(lang, { maximumFractionDigits: 1 }); } catch (e) { out = String(r); }
        return out + ' ' + t(key);
      }
    }
    return String(n);
  }
  function ytFmtCount(n) { return fmtCompactCount(n); }
  function ytFmtDuration(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const pad = (x) => String(x).padStart(2, '0');
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
  }
  const YT_AVATAR_HUES = [258, 200, 330, 150, 25, 290];
  function ytAvatarHue(name) {
    let h = 0;
    for (const ch of String(name || '')) h = (h * 31 + ch.codePointAt(0)) % 997;
    return YT_AVATAR_HUES[h % YT_AVATAR_HUES.length];
  }
  function ytFilterMatch(r) {
    const d = Number(r && r.duration) || 0;
    if (ytFilter === 'live') return !!(r && r.live);
    if (ytFilter === 'long') return !(r && r.live) && d >= 1200;
    if (ytFilter === 'short') return !(r && r.live) && d > 0 && d <= 240;
    if (ytFilter === 'videos') return !(r && r.live);
    return true;
  }
  let ytChan = null;
  let ytChanScroll = 0;
  let ytChanObserver = null;
  const YT_CHAN_PAGE = 24;
  function ytChanCardHtml(r, i, tab, first) {
    const title = r.title || r.id || '';
    const isPl = tab === 'playlists';
    const isShort = tab === 'shorts';
    const id = encodeURIComponent(r.id || '');
    const fallback = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
    const img = isPl
      ? '<img src="' + escAttr(r.thumb || '') + '" alt="" loading="lazy" referrerpolicy="no-referrer">'
      : '<img src="' + escAttr(r.thumb || fallback) + '" data-fallback="' + escAttr(fallback) + '" alt="" loading="lazy" referrerpolicy="no-referrer">';
    const url = escAttr(r.url || '');
    if (isPl) {
      return '<article class="yt-card is-pl" style="animation-delay:' + Math.min(i * 28, 280) + 'ms">'
        + '<div class="yt-thumb">' + img + '<span class="yt-pl-ic"><svg class="ic"><use href="#i-queue"/></svg></span></div>'
        + '<div class="yt-card-body"><div class="yt-card-title" title="' + escAttr(title) + '">' + esc(title) + '</div></div></article>';
    }
    const dur = Number(r.duration) > 0 ? '<span class="yt-dur">' + esc(ytFmtDuration(r.duration)) + '</span>' : '';
    const live = tab === 'live' ? '<span class="yt-live">' + esc(t('yt_filter_live')) + '</span>' : '';
    const views = r.views_text ? esc(r.views_text) : (Number(r.views) > 0 ? esc(fmtCompactCount(r.views)) + ' ' + esc(t('yt_views')) : '');
    const metaLine = [views, r.published ? esc(r.published) : ''].filter(Boolean).join(' · ');
    return '<article class="yt-card' + (isShort ? ' is-short' : '') + (first ? ' is-first' : '') + '" style="animation-delay:' + Math.min(i * 28, 280) + 'ms">'
      + '<button class="yt-thumb" type="button" data-yt-play="' + url + '" aria-label="' + escAttr(t('play') + ': ' + title) + '">' + img + dur + live + '</button>'
      + '<div class="yt-card-body">'
      + '<div class="yt-card-title" title="' + escAttr(title) + '">' + esc(title) + '</div>'
      + '<div class="yt-card-foot"><div class="yt-card-by"><div class="yt-card-meta">' + metaLine + '</div></div>'
      + '<div class="yt-card-acts">'
      + '<button class="yt-act grad yt-act-ic" type="button" data-yt-play="' + url + '" aria-label="' + escAttr(t('play') + ': ' + title) + '" title="' + escAttr(t('play')) + '"><svg class="ic"><use href="#i-play"/></svg></button>'
      + '<button class="yt-act yt-act-ic" type="button" data-yt-queue="' + url + '" aria-label="' + escAttr(t('tb_queue') + ': ' + title) + '" title="' + escAttr(t('tb_queue')) + '"><svg class="ic"><use href="#i-queue-add"/></svg></button>'
      + '<button class="yt-act yt-act-ic" type="button" data-yt-dl="' + url + '" data-yt-dl-title="' + escAttr(title) + '" data-yt-dl-dur="' + (Number(r.duration) || 0) + '" aria-label="' + escAttr(t('ytdl_title')) + '" title="' + escAttr(t('ytdl_title')) + '"><svg class="ic"><use href="#i-download"/></svg></button>'
      + '</div></div></div></article>';
  }
  function ytChanAttachFallbacks(root) {
    root.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener('error', () => { const f = img.dataset.fallback; if (f && img.src !== f) img.src = f; }, { once: true });
    });
  }
  function ytChanRenderGrid() {
    const grid = $('#ytChanGrid');
    if (!grid || !ytChan) return;
    const tab = ytChan.tab || 'videos';
    grid.className = 'yt-grid' + (tab === 'shorts' ? ' is-shorts' : '') + (tab === 'playlists' ? ' is-pls' : '');
    grid.innerHTML = ytChan.loading ? '' : (ytChan.entries || []).map((r, i) => ytChanCardHtml(r, i, tab, i === 0)).join('');
    ytChanAttachFallbacks(grid);
  }
  function ytChanAppendGrid(list) {
    const grid = $('#ytChanGrid');
    if (!grid || !ytChan || !list.length) return;
    const tab = ytChan.tab || 'videos';
    grid.insertAdjacentHTML('beforeend', list.map((r, i) => ytChanCardHtml(r, i, tab, false)).join(''));
    ytChanAttachFallbacks(grid);
  }
  function ytChanColCount() {
    const w = window.innerWidth || 1280;
    if (w >= 2100) return 5;
    if (w >= 1500) return 4;
    if (w <= 620) return 1;
    if (w <= 900) return 2;
    return 3;
  }
  // One page is a whole number of grid rows, so a loaded page never leaves a hole in the row
  // even when the window was resized and the column count changed between pages.
  function ytChanPageSize(currentCount) {
    const cols = ytChanColCount();
    const rem = (currentCount || 0) % cols;
    const need = rem === 0 ? 0 : cols - rem;
    return Math.max(cols, Math.ceil(YT_CHAN_PAGE / cols) * cols + need);
  }
  function ytChanClearSkeletons() {
    const grid = $('#ytChanGrid');
    if (grid) grid.querySelectorAll('.yt-skel').forEach((n) => n.remove());
  }
  function ytChanShowSkeletons() {
    const grid = $('#ytChanGrid');
    if (!grid || !ytChan) return;
    ytChanClearSkeletons();
    const cols = ytChanColCount();
    const real = grid.querySelectorAll('.yt-card:not(.yt-skel)').length;
    const rem = real % cols;
    // Fill the row that is already open, or add one whole ghost row when the grid ends cleanly.
    const n = rem === 0 ? cols : cols - rem;
    let html = '';
    for (let i = 0; i < n; i++) {
      html += '<article class="yt-card yt-skel" aria-hidden="true">'
        + '<div class="yt-thumb yt-skel-th"></div>'
        + '<div class="yt-card-body"><div class="yt-skel-ln" style="width:86%"></div><div class="yt-skel-ln" style="width:54%"></div></div>'
        + '</article>';
    }
    grid.insertAdjacentHTML('beforeend', html);
  }
  function renderYtChannel() {
    const box = $('#ytChannel');
    if (!box) return;
    if (!ytChan) { box.hidden = true; return; }
    box.hidden = false;
    const ch = ytChan.channel || {};
    const name = ch.name || ytChan.name || '';
    const av = $('#ytChanAv');
    if (av) {
      const avSrc = ch.avatar && /^https:/i.test(ch.avatar) ? ch.avatar : '';
      if (avSrc && av.dataset.src !== avSrc) {
        av.dataset.src = avSrc;
        av.classList.add('has-img');
        av.innerHTML = '<img src="' + escAttr(avSrc) + '" alt="" referrerpolicy="no-referrer">';
      } else if (!avSrc) {
        delete av.dataset.src;
        av.classList.remove('has-img');
        av.style.setProperty('--h', ytAvatarHue(name));
        av.textContent = Array.from(name.trim())[0] || '?';
      }
    }
    const nm = $('#ytChanName'); if (nm) nm.textContent = name;
    const mt = $('#ytChanMeta'); if (mt) mt.textContent = [ch.handle || '', ch.subs || ''].filter(Boolean).join(' · ');
    const ds = $('#ytChanDesc'); if (ds) { ds.hidden = !ch.desc; ds.textContent = ch.desc || ''; }
    const tabsEl = $('#ytChanTabs');
    if (tabsEl) {
      const tabs = Array.isArray(ytChan.tabs) ? ytChan.tabs : [];
      tabsEl.hidden = !tabs.length;
      tabsEl.innerHTML = tabs.map((tb) => '<button class="yt-chan-tab' + (tb.id === ytChan.tab ? ' is-on' : '') + '" type="button" role="tab" aria-selected="' + (tb.id === ytChan.tab ? 'true' : 'false') + '" data-yt-chan-tab="' + escAttr(tb.id) + '">' + esc(tb.label) + '</button>').join('');
    }
    const status = $('#ytChanStatus');
    if (status) {
      if (ytChan.loading) {
        status.hidden = false; status.className = 'yt-status is-loading';
        status.innerHTML = '<span class="yt-spin" aria-hidden="true"></span><span>' + esc(t('yt_chan_loading')) + '</span>';
      } else if (ytChan.error) {
        status.hidden = false; status.className = 'yt-status is-err'; status.textContent = t('yt_chan_error');
      } else if (ytChan.missing || (!ytChan.loadingMore && !(ytChan.entries || []).length)) {
        status.hidden = false; status.className = 'yt-status'; status.textContent = t('yt_chan_empty');
      } else {
        status.hidden = true; status.textContent = '';
      }
    }
    const sent = $('#ytChanSentinel');
    if (sent) sent.hidden = !(ytChan.hasMore && !ytChan.loading && !ytChan.loadingMore && !ytChan.error);
    const endEl = $('#ytChanEnd');
    if (endEl) {
      const showEnd = !ytChan.loading && !ytChan.loadingMore && !ytChan.error && !ytChan.missing
        && (ytChan.entries || []).length > 0 && !ytChan.hasMore;
      endEl.hidden = !showEnd;
      endEl.innerHTML = showEnd ? '<span>' + esc(t('yt_chan_end')) + '</span>' : '';
    }
  }
  async function ytChanLoad(reset) {
    if (!ytChan) return;
    const seq = ytChan.seq;
    if (reset) {
      ytChan.loading = true; ytChan.entries = []; ytChan.error = ''; ytChan.hasMore = false; ytChan.missing = false;
      const grid = $('#ytChanGrid');
      if (grid) grid.innerHTML = '';
      renderYtChannel();
    } else {
      if (ytChan.loading || ytChan.loadingMore || !ytChan.hasMore || ytChan.error) return;
      ytChan.loadingMore = true;
      renderYtChannel();
      ytChanShowSkeletons();
    }
    try {
      const start = reset ? 0 : (ytChan.entries || []).length;
      const pageSize = ytChanPageSize(start);
      const res = await invoke('ytdl_channel', {
        url: ytChan.url,
        tab: ytChan.tab || null,
        start,
        end: start + pageSize - 1,
        lang: normalizeLang(settings.language),
      });
      if (!ytChan || ytChan.seq !== seq) return;
      if (res && res.channel) ytChan.channel = res.channel;
      if (res && Array.isArray(res.tabs) && res.tabs.length) ytChan.tabs = res.tabs;
      if (res && res.tab) ytChan.tab = res.tab;
      let fresh = [];
      if (res && res.missing) {
        ytChan.missing = true; ytChan.hasMore = false;
        if (reset) ytChan.entries = [];
      } else if (res && Array.isArray(res.entries)) {
        fresh = res.entries;
        ytChan.entries = reset ? res.entries : ytChan.entries.concat(res.entries);
        ytChan.hasMore = !!res.hasMore;
      }
      ytChan.loading = false; ytChan.loadingMore = false;
      ytChanClearSkeletons();
      renderYtChannel();
      if (reset) ytChanRenderGrid();
      else ytChanAppendGrid(fresh);
    } catch (e) {
      if (!ytChan || ytChan.seq !== seq) return;
      ytChan.error = String(e);
      ytChan.loading = false; ytChan.loadingMore = false;
      ytChanClearSkeletons();
      renderYtChannel();
    }
  }
  function openYtChannel(channelId, name) {
    const id = String(channelId || '').trim();
    if (!id) return;
    const url = /^https?:/i.test(id) ? id : ('https://www.youtube.com/channel/' + id);
    const host = $('#homeContent');
    if (host) ytChanScroll = host.scrollTop;
    const seq = (ytChan && ytChan.seq ? ytChan.seq : 0) + 1;
    ytChan = { url, tab: '', tabs: [], channel: name ? { name } : {}, entries: [], hasMore: false, loading: true, loadingMore: false, error: '', missing: false, seq };
    const sec = $('#ytSection');
    if (sec) { sec.classList.add('is-channel'); sec.classList.remove('is-idle'); }
    if (host) host.scrollTop = 0;
    renderYtChannel();
    ytChanLoad(true);
  }
  function closeYtChannel() {
    if (!ytChan) return;
    ytChan = null;
    const sec = $('#ytSection');
    if (sec) sec.classList.remove('is-channel');
    const box = $('#ytChannel');
    if (box) box.hidden = true;
    // The results grid had no layout height while the channel was open, so a scrollTop write
    // in the same tick gets clamped by the old scroll range; restore once layout is back.
    const host = $('#homeContent');
    if (!host) return;
    const restore = () => { host.scrollTop = ytChanScroll || 0; };
    requestAnimationFrame(() => { restore(); requestAnimationFrame(restore); });
  }
  function ytChanSetTab(tab) {
    if (!ytChan || !tab || ytChan.tab === tab) return;
    ytChan.tab = tab;
    ytChanLoad(true);
    navSync();
  }
  function renderYtResults() {
    const grid = $('#ytResults'), meta = $('#ytMeta'), status = $('#ytStatus');
    if (!grid) return;
    const sec = $('#ytSection');
    const idleNow = !ytQuery && !ytLoading && !ytErr && !ytResults.length;
    if (sec) {
      const wasIdle = sec.classList.contains('is-idle');
      const hero = $('#ytHero'), sticky = $('#ytSticky');
      const before = hero && sticky ? [hero.getBoundingClientRect().top, sticky.getBoundingClientRect().top] : null;
      sec.classList.toggle('is-idle', idleNow);
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (before && wasIdle !== idleNow && !reduce) {
        const after = [hero.getBoundingClientRect().top, sticky.getBoundingClientRect().top];
        const dy = before[0] - after[0];
        if (Math.abs(dy) > 4) {
          clearTimeout(sec._heroAnimTimer);
          sec.classList.add('is-hero-anim');
          [[hero, dy], [sticky, dy]].forEach(([el, d]) => {
            el.style.transition = 'none';
            el.style.transform = 'translateY(' + d + 'px)';
            void el.offsetHeight;
            el.style.transition = 'transform .38s cubic-bezier(.22,.8,.3,1)';
            el.style.transform = 'none';
            setTimeout(() => { el.style.transition = ''; el.style.transform = ''; }, 430);
          });
          sec._heroAnimTimer = setTimeout(() => {
            sec.classList.remove('is-hero-anim');
            renderYtResults();
          }, 440);
        }
      }
    }
    const list = ytResults.filter(ytFilterMatch);
    if (meta) {
      if (ytQuery && !ytLoading && !ytErr && ytLastRan) {
        meta.hidden = false;
        meta.innerHTML = '<span class="yt-meta-q">' + esc(ytQuery) + '</span><span class="yt-meta-n">' + list.length + '</span>';
      } else {
        meta.hidden = true;
        meta.innerHTML = '';
      }
    }
    if (status) {
      if (ytLoading) {
        status.hidden = false;
        status.className = 'yt-status is-loading';
        status.innerHTML = '<span class="yt-spin" aria-hidden="true"></span><span>' + esc(t('search')) + '…</span>';
      } else if (ytErr) {
        status.hidden = false;
        status.className = 'yt-status is-err';
        status.textContent = ytErr;
      } else if (ytQuery && !list.length) {
        status.hidden = false;
        status.className = 'yt-status';
        status.textContent = t('queue_no_match');
      } else {
        status.hidden = true;
        status.textContent = '';
      }
    }
    if (ytLoading) { grid.innerHTML = ''; return; }
    grid.innerHTML = list.map((r, i) => {
      const title = r.title || r.id || '';
      const channel = r.channel || '';
      const initial = Array.from(channel.trim())[0] || '?';
      const hue = ytAvatarHue(channel);
      const dur = Number(r.duration) > 0 ? '<span class="yt-dur">' + esc(ytFmtDuration(r.duration)) + '</span>' : '';
      const live = r.live ? '<span class="yt-live">' + esc(t('yt_filter_live')) + '</span>' : '';
      const views = Number(r.views) > 0 ? esc(ytFmtCount(r.views)) + ' ' + esc(t('yt_views')) : '';
      const id = encodeURIComponent(r.id || '');
      const fallback = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
      const url = escAttr(r.url || '');
      const chid = typeof r.channel_id === 'string' && /^UC[A-Za-z0-9_-]{10,38}$/.test(r.channel_id) ? r.channel_id : '';
      return '<article class="yt-card' + (i === 0 ? ' is-first' : '') + '" style="animation-delay:' + Math.min(i * 28, 280) + 'ms">'
        + '<button class="yt-thumb" type="button" data-yt-play="' + url + '" aria-label="' + escAttr(t('play') + ': ' + title) + '">'
        + '<img src="' + escAttr(r.thumb || fallback) + '" data-fallback="' + escAttr(fallback) + '" alt="" loading="lazy" referrerpolicy="no-referrer">'
        + dur + live + '</button>'
        + '<div class="yt-card-body">'
        + '<div class="yt-card-title" title="' + escAttr(title) + '">' + esc(title) + '</div>'
        + '<div class="yt-card-foot">'
        + '<div class="yt-card-by">'
        + '<div class="yt-card-chan"><span class="yt-av" style="--h:' + hue + '"' + (chid ? ' data-yt-ch="' + escAttr(chid) + '"' : '') + '>' + esc(initial) + '</span><span class="yt-chan-name"' + (chid ? ' role="button" tabindex="0" data-yt-ch="' + escAttr(chid) + '"' : '') + '>' + esc(channel) + '</span></div>'
        + '<div class="yt-card-meta">' + [views, r.published ? esc(r.published) : ''].filter(Boolean).join(' · ') + '</div>'
        + '</div>'
        + '<div class="yt-card-acts">'
        + '<button class="yt-act grad yt-act-ic" type="button" data-yt-play="' + url + '" aria-label="' + escAttr(t('play') + ': ' + title) + '" title="' + escAttr(t('play')) + '"><svg class="ic"><use href="#i-play"/></svg></button>'
        + '<button class="yt-act yt-act-ic" type="button" data-yt-queue="' + url + '" aria-label="' + escAttr(t('tb_queue') + ': ' + title) + '" title="' + escAttr(t('tb_queue')) + '"><svg class="ic"><use href="#i-queue-add"/></svg></button>'
        + '<button class="yt-act yt-act-ic" type="button" data-yt-dl="' + url + '" data-yt-dl-title="' + escAttr(title) + '" data-yt-dl-dur="' + (Number(r.duration) || 0) + '" aria-label="' + escAttr(t('ytdl_title')) + '" title="' + escAttr(t('ytdl_title')) + '"><svg class="ic"><use href="#i-download"/></svg></button>'
        + '</div></div></div></article>';
    }).join('');
    grid.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener('error', () => {
        const f = img.dataset.fallback;
        if (f && img.src !== f) img.src = f;
      }, { once: true });
    });
    loadYtAvatars();
  }
  const ytAvatarCache = new Map();
  const ytAvatarPending = new Map();
  function loadYtAvatars() {
    if (PREVIEW) return;
    const nodes = $$('#ytResults .yt-av[data-yt-ch]');
    nodes.forEach((node) => {
      if (node.classList.contains('has-img')) return;
      const id = node.dataset.ytCh || '';
      if (!id) return;
      const apply = (url) => {
        if (!url || !node.isConnected) return;
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('load', () => {
          if (!node.isConnected) return;
          node.textContent = '';
          node.classList.add('has-img');
          node.appendChild(img);
        }, { once: true });
        img.addEventListener('error', () => { node.classList.remove('has-img'); }, { once: true });
        img.src = url;
      };
      const cached = ytAvatarCache.get(id);
      if (cached) { apply(cached); return; }
      if (!ytAvatarPending.has(id)) {
        const p = Promise.resolve()
          .then(() => invoke('ytdl_channel_avatar', { channelId: id }))
          .then((u) => (typeof u === 'string' && u.startsWith('https://') ? u : ''))
          .catch(() => '')
          .then((u) => { if (u) ytAvatarCache.set(id, u); ytAvatarPending.delete(id); return u; });
        ytAvatarPending.set(id, p);
      }
      ytAvatarPending.get(id).then(apply);
    });
  }
  function safeYtFileName(name) {
    const clean = String(name || 'video').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '').slice(0, 80);
    return clean || 'video';
  }
  async function showYtDownloadDialog(meta) {
    if (!meta || !meta.url) return;
    const titleText = meta.title || meta.url;
    ytDlState = null;
    swapModal('<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="ytdlTitle"><header class="tools-head"><div><h2 id="ytdlTitle">' + esc(t('ytdl_title')) + '</h2><p class="helper">' + esc(titleText) + '</p></div><button class="lic-x" type="button" data-close-modal aria-label="' + escAttr(t('close')) + '"><svg class="ic"><use href="#i-close"/></svg></button></header><div class="tool-body"><div class="qg-msg"><span class="url-qspin" aria-hidden="true"></span></div></div></section>');
    let info = null;
    if (PREVIEW) {
      info = { heights: [2160, 1440, 1080, 720, 480, 360], codecs: { '2160': 'AV1', '1440': 'AV1', '1080': 'AV1', '720': 'AV1', '480': 'AV1', '360': 'H.264' }, h264: [1080, 720, 480, 360], duration: Number(meta.duration) || 0 };
      await new Promise((r) => setTimeout(r, 180));
    } else {
      try {
        info = await invoke('ytdl_info', { url: meta.url });
      } catch (e) {
        toast(esc(t('quality_probe_failed')));
        closeModal();
        return;
      }
    }
    if (!$('#modalRoot').children.length) return;
    const heights = info && Array.isArray(info.heights) ? info.heights.map((h) => parseInt(h, 10)).filter((h) => h > 0) : [];
    if (!heights.length) {
      toast(esc(t('quality_probe_failed')));
      closeModal();
      return;
    }
    const dur = Number((info && info.duration) || meta.duration || 0);
    ytDlState = { url: meta.url, title: titleText, duration: dur, mode: 'video' };
    const codecs = info && info.codecs && typeof info.codecs === 'object' ? info.codecs : {};
    const h264Heights = info && Array.isArray(info.h264) ? info.h264.map((h) => parseInt(h, 10)).filter((h) => h > 0) : [];
    if (ytDlState) ytDlState.h264 = h264Heights;
    const fmtOptHtml = (codec, hint) => '<span class="q-val"><span class="ytdl-opt"><span>MP4</span>' + (codec ? '<small class="codec">' + esc(codec) + '</small>' : '') + '<small class="hint">' + esc(hint) + '</small></span></span>';
    const fmtState = (heightStr) => {
      const codec = codecs[heightStr] || '';
      const hasH264 = h264Heights.includes(parseInt(heightStr, 10));
      if (hasH264) {
        return {
          value: 'mp4h264',
          opts: [['mp4h264', 'MP4', fmtOptHtml('H.264', '(' + t('ytdl_opt_fast') + ')')]],
        };
      }
      return {
        value: 'mp4',
        opts: [
          ['mp4', 'MP4', fmtOptHtml(codec, '(' + t('ytdl_opt_fast') + ')')],
          ['mp4h264', 'MP4', fmtOptHtml('H.264', '(' + t('ytdl_opt_recode') + ')')],
        ],
      };
    };
    const firstFmt = fmtState(String(heights[0]));
    const qOpts = heights.map((h) => [String(h), h + 'p']);
    const bChips = [['320', t('mp3_320')], ['192', t('mp3_192')], ['128', t('mp3_128')]].map(([v, l], i) => '<button class="ytdl-chip' + (i === 0 ? ' is-on' : '') + '" type="button" data-ytdl-br="' + v + '">' + esc(l) + '</button>').join('');
    const destDir = settings.downloadDir || '';
    const icVid = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z"/></svg>';
    const icAud = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>';
    const html = '<section class="tool-dlg ytdl-dlg" role="dialog" aria-modal="true" aria-labelledby="ytdlTitle2">'
      + '<header class="tools-head"><div><h2 id="ytdlTitle2">' + esc(t('ytdl_title')) + '</h2><p class="helper">' + esc(titleText) + '</p></div><button class="lic-x" type="button" data-close-modal aria-label="' + escAttr(t('close')) + '"><svg class="ic"><use href="#i-close"/></svg></button></header>'
      + '<div class="tool-body ytdl-body">'
      + '<div class="ytdl-tiles">'
      + '<div class="ytdl-tile">'
      + '<div class="ytdl-tile-h">' + icVid + esc(t('tab_video')) + '</div>'
      + '<div class="tool-lab">' + esc(t('compress_quality')) + pickHtml('ytDlQuality', qOpts, String(heights[0])) + '</div>'
      + '<div class="tool-lab">' + esc(t('ytdl_format')) + pickHtml('ytDlFormat', firstFmt.opts, firstFmt.value) + '</div>'
      + '<button class="btn primary ytdl-tile-go" type="button" data-ytdl-start="video">' + esc(t('ytdl_title')) + '</button>'
      + '</div>'
      + '<div class="ytdl-tile">'
      + '<div class="ytdl-tile-h">' + icAud + 'MP3</div>'
      + '<div class="tool-lab">' + esc(t('compress_quality')) + '<div class="ytdl-chips" data-ytdl-group="bitrate">' + bChips + '</div></div>'
      + '<button class="btn secondary ytdl-tile-go" type="button" data-ytdl-start="mp3">' + esc(t('ytdl_title')) + ' MP3</button>'
      + '</div>'
      + '</div>'
      + '<div class="ytdl-dest"><svg class="ic"><use href="#i-folder"/></svg><span class="ytdl-dest-lbl">' + esc(t('dl_save_to')) + '</span><span class="ytdl-dest-path" title="' + escAttr(destDir) + '">' + esc(destDir) + '</span><button class="ytdl-dest-change" type="button" data-ytdl-dir>' + esc(t('change')) + '</button></div>'
      + '</div></section>';
    swapModal(html);
    const refreshFmtOpts = () => {
      const f = document.querySelector('#modalRoot #ytDlFormat');
      if (!f) return;
      const hStr = toolPickValue('ytDlQuality') || String(heights[0]);
      const fs = fmtState(hStr);
      const cur = f.dataset.value;
      const keep = fs.opts.some((o) => o[0] === cur) ? cur : fs.value;
      f.outerHTML = pickHtml('ytDlFormat', fs.opts, keep);
    };
    const qMenu = document.querySelector('#modalRoot #ytDlQuality .pb-pick-menu');
    if (qMenu) qMenu.addEventListener('click', () => { setTimeout(refreshFmtOpts, 0); });
    $$('#modalRoot .ytdl-chips').forEach((g) => {
      g.addEventListener('click', (e) => {
        const c = e.target.closest('.ytdl-chip');
        if (!c || !g.contains(c)) return;
        g.querySelectorAll('.ytdl-chip').forEach((x) => x.classList.toggle('is-on', x === c));
      });
    });
    const dirBtn = document.querySelector('#modalRoot [data-ytdl-dir]');
    if (dirBtn) dirBtn.addEventListener('click', async () => {
      if (PREVIEW) return;
      try {
        const dir = await invoke('dialog_open_folder');
        if (!dir) return;
        settings.downloadDir = dir; saveSettings();
        const pathNode = document.querySelector('#modalRoot .ytdl-dest-path');
        if (pathNode) { pathNode.textContent = dir; pathNode.title = dir; }
      } catch (err) { toast(esc(String(err))); }
    });
    $$('#modalRoot [data-ytdl-start]').forEach((btn) => btn.addEventListener('click', () => {
      if (!ytDlState) return;
      ytDlState.mode = btn.dataset.ytdlStart === 'mp3' ? 'mp3' : 'video';
      showYtSegmentStep();
    }));
  }
  function parseYtTime(raw) {
    const s = String(raw || '').trim();
    if (!s) return NaN;
    const parts = s.split(':').map((x) => x.trim());
    if (parts.length > 3 || parts.some((x) => !/^\d+$/.test(x))) return NaN;
    const nums = parts.map((x) => parseInt(x, 10));
    if (nums.length === 1) return nums[0];
    if (nums.length === 2) return nums[0] * 60 + nums[1];
    return nums[0] * 3600 + nums[1] * 60 + nums[2];
  }
  function showYtSegmentStep() {
    const st = ytDlState;
    if (!st) return;
    let plan;
    if (st.mode === 'mp3') {
      const b = document.querySelector('#modalRoot .ytdl-chips [data-ytdl-br].is-on');
      plan = { mode: 'mp3', ext: 'mp3', height: null, bitrate: (b && b.dataset.ytdlBr) || '320', nativeH264: false };
    } else {
      let mode = toolPickValue('ytDlFormat') || 'mp4';
      if (!['mp4', 'mp4h264', 'mkv'].includes(mode)) mode = 'mp4';
      const height = parseInt(toolPickValue('ytDlQuality') || '0', 10) || null;
      plan = { mode, ext: mode === 'mkv' ? 'mkv' : 'mp4', height, bitrate: null, nativeH264: mode === 'mp4h264' && height !== null && Array.isArray(st.h264) && st.h264.includes(height) };
    }
    st.plan = plan;
    const isMp3 = plan.mode === 'mp3';
    const dur = Number(st.duration) || 0;
    const whole = Math.max(0, Math.round(dur));
    const icoFull = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5v10.5"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/></svg>';
    const icoCut = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.3 8.2 20 17M8.3 15.8 20 7"/></svg>';
    const html = '<section class="tool-dlg ytdl-dlg ytdl-step" role="dialog" aria-modal="true" aria-labelledby="ytdlStepTitle">'
      + '<header class="tools-head"><div><h2 id="ytdlStepTitle">' + esc(t(isMp3 ? 'ytdl_step_mp3' : 'ytdl_step_video')) + '</h2><p class="helper">' + esc(st.title || '') + '</p></div><button class="lic-x" type="button" data-close-modal aria-label="' + escAttr(t('close')) + '"><svg class="ic"><use href="#i-close"/></svg></button></header>'
      + '<div class="tool-body ytdl-body">'
      + '<div class="seg-chips" role="radiogroup">'
      + '<button class="seg-chip is-on" type="button" role="radio" aria-checked="true" data-seg-opt="full">' + icoFull + '<span>' + esc(t('ytdl_full')) + '</span></button>'
      + '<button class="seg-chip" type="button" role="radio" aria-checked="false" data-seg-opt="seg">' + icoCut + '<span>' + esc(t('ytdl_segment')) + '</span></button>'
      + '</div>'
      + '<div class="tl-zone" id="ytTlZone" hidden>'
      + '<div class="tl-labels">'
      + '<input class="tl-bub" id="ytSegFrom" type="text" inputmode="numeric" value="' + escAttr(fmtTime(0)) + '" autocomplete="off" spellcheck="false" aria-label="' + escAttr(t('ytdl_seg_start')) + '">'
      + '<input class="tl-bub" id="ytSegTo" type="text" inputmode="numeric" value="' + escAttr(whole > 0 ? fmtTime(whole) : '') + '" autocomplete="off" spellcheck="false" aria-label="' + escAttr(t('ytdl_seg_end')) + '">'
      + '</div>'
      + '<div class="tl-track" id="ytTlTrack"><div class="tl-sel" id="ytTlSel"></div>'
      + '<button class="tl-knob" type="button" id="ytKnobFrom" data-knob="from" role="slider" aria-label="' + escAttr(t('ytdl_seg_start')) + '"></button>'
      + '<button class="tl-knob" type="button" id="ytKnobTo" data-knob="to" role="slider" aria-label="' + escAttr(t('ytdl_seg_end')) + '"></button>'
      + '</div>'
      + '<div class="tl-under"><span>' + esc(t('ytdl_seg_len')) + ' <b id="ytTlLen">' + esc(fmtTime(whole)) + '</b></span></div>'
      + '</div>'
      + '<div class="seg-err" id="ytSegErr" role="alert" hidden></div>'
      + '<div class="seg-foot"><button class="btn secondary" type="button" id="ytSegCancel">' + esc(t('cancel')) + '</button><button class="btn primary" type="button" id="ytSegGo">' + esc(t('ytdl_title')) + '</button></div>'
      + '</div></section>';
    swapModal(html);
    let segMode = false;
    let fromSec = 0, toSec = whole > 0 ? whole : 0;
    let dragging = '';
    const errEl = document.querySelector('#modalRoot #ytSegErr');
    const zone = document.querySelector('#modalRoot #ytTlZone');
    const track = document.querySelector('#modalRoot #ytTlTrack');
    const sel = document.querySelector('#modalRoot #ytTlSel');
    const knobA = document.querySelector('#modalRoot #ytKnobFrom');
    const knobB = document.querySelector('#modalRoot #ytKnobTo');
    const fromIn = document.querySelector('#modalRoot #ytSegFrom');
    const toIn = document.querySelector('#modalRoot #ytSegTo');
    const lenEl = document.querySelector('#modalRoot #ytTlLen');
    const setSegErr = (msg) => { if (!errEl) return; errEl.hidden = !msg; errEl.textContent = msg || ''; };
    const clampRange = (a, b) => {
      let x = a, y = b;
      if (dur > 0) { x = Math.max(0, Math.min(dur, x)); y = Math.max(0, Math.min(dur, y)); }
      x = Math.max(0, Math.round(x)); y = Math.round(y);
      if (y < x + 1) {
        if (dragging === 'from') y = dur > 0 ? Math.min(dur, x + 1) : x + 1;
        else x = Math.max(0, y - 1);
      }
      if (y < x + 1) { x = Math.max(0, y - 1); }
      return [x, y];
    };
    const paint = (skip) => {
      const d = dur > 0 ? dur : Math.max(1, toSec);
      const w = track ? track.clientWidth : 0;
      let x1 = (fromSec / d) * w;
      let x2 = (toSec / d) * w;
      if (w > 0 && x2 - x1 < 20) {
        const gap = 20;
        const mid = (x1 + x2) / 2;
        x1 = Math.max(0, Math.min(w - gap, mid - gap / 2));
        x2 = x1 + gap;
      }
      const p1 = w > 0 ? (x1 / w) * 100 : Math.max(0, Math.min(100, (fromSec / d) * 100));
      const p2 = w > 0 ? (x2 / w) * 100 : Math.max(0, Math.min(100, (toSec / d) * 100));
      if (sel) { sel.style.left = p1 + '%'; sel.style.width = Math.max(0, p2 - p1) + '%'; }
      if (knobA) { knobA.style.left = p1 + '%'; knobA.setAttribute('aria-valuenow', String(Math.round(fromSec))); knobA.setAttribute('aria-valuemax', String(Math.round(dur > 0 ? dur : fromSec))); knobA.setAttribute('aria-valuetext', fmtTime(Math.round(fromSec))); }
      if (knobB) { knobB.style.left = p2 + '%'; knobB.setAttribute('aria-valuenow', String(Math.round(toSec))); knobB.setAttribute('aria-valuemax', String(Math.round(dur > 0 ? dur : toSec))); knobB.setAttribute('aria-valuetext', fmtTime(Math.round(toSec))); }
      if (fromIn && skip !== 'from') fromIn.value = fmtTime(Math.round(fromSec));
      if (toIn && skip !== 'to') toIn.value = fmtTime(Math.round(toSec));
      if (lenEl) lenEl.textContent = fmtTime(Math.max(0, Math.round(toSec - fromSec)));
    };
    const setRange = (a, b, skip) => {
      const r = clampRange(a, b);
      fromSec = r[0]; toSec = r[1];
      paint(skip);
    };
    const choose = (seg) => {
      segMode = seg;
      document.querySelectorAll('#modalRoot [data-seg-opt]').forEach((b) => {
        const on = (b.dataset.segOpt === 'seg') === seg;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      if (zone) zone.hidden = !seg;
      setSegErr('');
      if (seg) paint();
    };
    document.querySelectorAll('#modalRoot [data-seg-opt]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.segOpt === 'seg')));
    if (fromIn && toIn && dur > 0) {
      fromIn.addEventListener('input', () => {
        const v = parseYtTime(fromIn.value);
        if (isFinite(v) && v >= 0 && v < toSec) { setSegErr(''); setRange(v, toSec, 'from'); }
      });
      toIn.addEventListener('input', () => {
        const v = parseYtTime(toIn.value);
        if (isFinite(v) && v > fromSec) { setSegErr(''); setRange(fromSec, v, 'to'); }
      });
      fromIn.addEventListener('blur', () => {
        const v = parseYtTime(fromIn.value);
        if (!isFinite(v) || v < 0 || v >= toSec) { setSegErr(t('ytdl_seg_err_fmt')); paint(); return; }
        setRange(v, toSec);
      });
      toIn.addEventListener('blur', () => {
        const v = parseYtTime(toIn.value);
        if (!isFinite(v) || v <= fromSec) { setSegErr(t('ytdl_seg_err_range')); paint(); return; }
        if (dur > 0 && v > dur + 1) { setSegErr(t('ytdl_seg_err_over')); paint(); return; }
        setRange(fromSec, v);
      });
    }
    const pctAt = (e) => {
      if (!track) return 0;
      const r = track.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    };
    document.querySelectorAll('#modalRoot .tl-knob').forEach((knob) => {
      const which = knob.dataset.knob;
      knob.addEventListener('pointerdown', (e) => {
        if (dur <= 0) return;
        e.preventDefault();
        dragging = which;
        knob.classList.add('is-drag');
        try { knob.setPointerCapture(e.pointerId); } catch (err) {}
      });
      knob.addEventListener('pointermove', (e) => {
        if (dragging !== which) return;
        const t = pctAt(e) * dur;
        if (which === 'from') setRange(t, toSec, dragging === 'from' ? 'from' : '');
        else setRange(fromSec, t, dragging === 'to' ? 'to' : '');
        setSegErr('');
      });
      const stopDrag = (e) => {
        if (dragging !== which) return;
        dragging = '';
        knob.classList.remove('is-drag');
        try { knob.releasePointerCapture(e.pointerId); } catch (err) {}
        paint();
      };
      knob.addEventListener('pointerup', stopDrag);
      knob.addEventListener('pointercancel', stopDrag);
      knob.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) * (e.key === 'ArrowLeft' ? -1 : 1);
        if (which === 'from') setRange(fromSec + step, toSec);
        else setRange(fromSec, toSec + step);
      });
    });
    paint();
    const cancelBtn = document.querySelector('#modalRoot #ytSegCancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => closeModal());
    const goBtn = document.querySelector('#modalRoot #ytSegGo');
    if (goBtn) goBtn.addEventListener('click', () => {
      let range = null;
      if (segMode) {
        const a = Math.round(fromSec), b = Math.round(toSec);
        if (!isFinite(a) || !isFinite(b)) { setSegErr(t('ytdl_seg_err_fmt')); return; }
        if (b <= a) { setSegErr(t('ytdl_seg_err_range')); return; }
        if (dur > 0 && b > dur + 1) { setSegErr(t('ytdl_seg_err_over')); return; }
        range = { start: a, end: dur > 0 ? Math.min(b, dur) : b };
      }
      submitYtDownload(range);
    });
  }
  async function submitYtDownload(range) {
    const st = ytDlState;
    if (!st || !st.plan) return;
    const plan = st.plan;
    let baseName = safeYtFileName(st.title);
    if (range) {
      const tag = (x) => fmtTime(x).replace(/:/g, '.');
      baseName += ' (' + tag(range.start) + '_' + tag(range.end) + ')';
    }
    const fileName = baseName + '.' + plan.ext;
    let outPath = '';
    const dir = String(settings.downloadDir || '').trim();
    if (dir) {
      outPath = dir.replace(/[\\/]+$/, '') + '\\' + fileName;
    } else {
      outPath = await pickToolOutput(t('ytdl_title'), fileName, plan.ext);
      if (outPath === null) return;
      if (!outPath) { closeModal(); return; }
    }
    closeModal();
    const dur = range ? Math.max(1, range.end - range.start) : (st.duration || 0);
    const args = { url: st.url, mode: plan.mode, height: plan.height, bitrate: plan.bitrate, duration: dur, outPath, nativeH264: plan.nativeH264, sectionStart: range ? range.start : null, sectionEnd: range ? range.end : null };
    runToolJob('job_title_dl', 'tool_youtube_download', args);
  }
  async function runYtSearch(raw) {
    const q = String(raw || '').trim();
    if (!q) {
      ytQuery = ''; ytResults = []; ytErr = ''; ytLoading = false; ytLastRan = '';
      ytSeq++;
      renderYtResults();
      return;
    }
    if (ytChan) closeYtChannel();
    const seq = ++ytSeq;
    ytHistoryAdd(q);
    ytHistHide();
    ytQuery = q; ytLoading = true; ytErr = ''; ytLastRan = q;
    ytFilter = 'all';
    $$('#ytChips .yt-chip').forEach((c) => c.classList.toggle('is-on', c.dataset.ytFilter === 'all'));
    renderYtResults();
    if (PREVIEW) {
      await new Promise((r) => setTimeout(r, 220));
      if (seq !== ytSeq) return;
      ytLoading = false;
      ytResults = YT_PREVIEW_RESULTS.map((r, i) => Object.assign({ channel_id: 'UCdemoChannel0000000' + (i % 3), published: '2 дн. тому' }, r));
      renderYtResults();
      return;
    }
    let res = null;
    try {
      res = await invoke('ytdl_search', { query: q, limit: 24, lang: normalizeLang(settings.language) });
    } catch (e) {
      if (seq !== ytSeq) return;
      ytLoading = false; ytResults = []; ytErr = t('yt_error');
      renderYtResults();
      return;
    }
    if (seq !== ytSeq) return;
    ytLoading = false;
    ytResults = res && Array.isArray(res.results) ? res.results : [];
    renderYtResults();
  }
  function updateYtStuck() {
    const hv = $('#homeView');
    if (!hv) return;
    if (!hv.classList.contains('yt-tab')) { hv.classList.remove('yt-stuck'); return; }
    const form = $('#ytSearchForm');
    const bar = hv.querySelector('.topbar');
    const limit = (bar ? bar.getBoundingClientRect().bottom : 64) + 12;
    hv.classList.toggle('yt-stuck', !!(form && form.getBoundingClientRect().top <= limit));
  }
  function renderHome() {
    applyStaticI18n();
    $$('#tabs .tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === currentTab));
    const isYt = currentTab === 'youtube';
    const homeRoot = $('#homeView');
    if (homeRoot) homeRoot.classList.toggle('yt-tab', isYt);
    if (!isYt && homeRoot) homeRoot.classList.remove('yt-stuck');
    const ytSec = $('#ytSection');
    if (ytSec) ytSec.hidden = !isYt;
    const hc = $('#homeContent');
    if (hc) hc.classList.toggle('yt-active', isYt);
    if (isYt) { renderYtResults(); requestAnimationFrame(updateYtStuck); }
    const cont = continueList();
    const contSec = $('#continueSection');
    if (currentTab === 'home' && cont.length) {
      contSec.hidden = false;
      $('#continueCount').textContent = String(cont.length);
      renderContinue(cont);
    } else {
      contSec.hidden = true;
    }
    const rec = recentItems();
    const recSec = $('#recentSection');
    if (recSec) {
      if (currentTab === 'home' && rec.length) {
        recSec.hidden = false;
        $('#recentCount').textContent = String(rec.length);
        renderRecent(rec);
      } else {
        recSec.hidden = true;
      }
    }
    const items = filteredItems();
    const libSec = $('#librarySection');
    const empty = $('#emptyState');
    const homeCards = currentTab === 'home' && (cont.length > 0 || rec.length > 0);
    if (isYt) {
      libSec.hidden = true;
      empty.hidden = true;
    } else if (!items.length) {
      libSec.hidden = true;
      if (homeCards) {
        empty.hidden = true;
      } else {
        empty.hidden = false;
        const h1 = $('#emptyState h1'), p = $('#emptyState p');
        h1.textContent = t(currentTab === 'music' ? 'empty_music' : currentTab === 'video' ? 'empty_video' : 'empty_title');
        p.textContent = t(currentTab === 'music' ? 'empty_text_music' : currentTab === 'video' ? 'empty_text_video' : 'empty_text');
        const emptyWrap = $('#emptyState');
        if (emptyWrap) emptyWrap.dataset.tab = currentTab;
        const emptyUse = emptyWrap && emptyWrap.querySelector('.empty-mark use');
        if (emptyUse) emptyUse.setAttribute('href', currentTab === 'music' ? '#i-volume' : '#i-logo');
      }
    } else {
      libSec.hidden = false;
      empty.hidden = true;
      $('#libraryCount').textContent = items.length === 1 ? t('item', { n: 1 }) : t('items', { n: items.length });
      renderLibrary(items);
    }
    $$('#viewToggle .vt').forEach((b) => b.classList.toggle('is-on', b.dataset.view === (settings.libraryView || 'list')));
    positionHomeIndicators();
    primeHomeIndicators();
  }
  function renderContinue(list) {
    const wrap = $('#continueCards');
    clearLazyNodes(wrap);
    unindexThumbNodes(wrap);
    wrap.innerHTML = list.map((r) => {
      const item = resumeItem(r);
      const seek = r.position > 1 ? thumbTime(r.position) : 0;
      const key = thumbKey(r.path, item, seek);
      const thumb = cachedThumbFor(r.path, key);
      const total = r.duration || item.duration || 0;
      const pct = total > 0 ? Math.min(100, Math.max(0, (r.position / total) * 100)) : 0;
      const remaining = total > 0 ? Math.max(1, Math.round((total - r.position) / 60)) : 0;
      const metaParts = [];
      if (remaining) metaParts.push(t('min_left', { n: remaining }));
      const res = resLabel(item);
      if (res) metaParts.push(res);
      return `<div class="card" data-card-play="${escAttr(r.path)}" role="button" tabindex="0" draggable="true"${lazyRowAttrs(item, true, seek)}>
        <div class="art"><div class="ph"><svg class="ic"><use href="#i-${item.kind === 'audio' ? 'volume' : 'play'}"/></svg></div><img data-thumb-path="${escAttr(r.path)}" data-thumb-key="${escAttr(key)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}>
          <button class="card-x" data-card-x="${escAttr(r.path)}" title="${escAttr(t('remove'))}"><svg class="ic"><use href="#i-close"/></svg></button>
        </div>
        <div class="cbody">
          <div class="ctitle">${esc(stemOf(item.name))}</div>
          <div class="cmeta">${esc(metaParts.join(' · '))}</div>
          <div class="cprog"><i style="width:${pct.toFixed(1)}%"></i></div>
        </div>
      </div>`;
    }).join('');
    indexThumbNodes(wrap);
    observeLazyNodes(wrap);
  }
  function renderRecent(list) {
    const wrap = $('#recentCards');
    if (!wrap) return;
    clearLazyNodes(wrap);
    unindexThumbNodes(wrap);
    wrap.innerHTML = list.map((item) => {
      const key = thumbKey(item.path, item);
      const thumb = cachedThumbFor(item.path, key);
      const metaParts = [];
      const folder = item.folder ? baseName(item.folder) : '';
      if (folder) metaParts.push(folder);
      if (item.duration) metaParts.push(fmtDurShort(item.duration));
      return `<div class="card recent-card" data-recent-play="${escAttr(item.path)}" role="button" tabindex="0" draggable="true"${lazyRowAttrs(item)}>
        <div class="art"><div class="ph"><svg class="ic"><use href="#i-${item.kind === 'audio' ? 'volume' : 'play'}"/></svg></div><img data-thumb-path="${escAttr(item.path)}" data-thumb-key="${escAttr(key)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}>
          <button class="card-x" data-recent-x="${escAttr(item.path)}" title="${escAttr(t('remove'))}" aria-label="${escAttr(t('remove'))}"><svg class="ic"><use href="#i-close"/></svg></button>
        </div>
        <div class="cbody">
          <div class="ctitle">${esc(stemOf(item.name))}</div>
          <div class="cmeta">${esc(metaParts.join(' · '))}</div>
        </div>
      </div>`;
    }).join('');
    indexThumbNodes(wrap);
    observeLazyNodes(wrap);
  }
  function recentMotionReduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function flipCards(selector, attr, before) {
    if (recentMotionReduced() || !before || !before.length) return;
    const nodes = $$(selector);
    nodes.forEach((node) => {
      const prev = before.find((r) => r.path === (node.getAttribute(attr) || ''));
      if (!prev) return;
      const r = node.getBoundingClientRect();
      const dx = prev.x - r.x, dy = prev.y - r.y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      node.style.transition = 'none';
      node.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    });
    requestAnimationFrame(() => {
      nodes.forEach((node) => {
        if (!node.style.transform) return;
        node.style.transition = 'transform .24s cubic-bezier(.22,.8,.3,1)';
        node.style.transform = '';
      });
      setTimeout(() => { nodes.forEach((node) => { node.style.transition = ''; node.style.transform = ''; }); }, 280);
    });
  }
  function flipRecentCards(before) {
    flipCards('#recentCards .recent-card', 'data-recent-play', before);
  }
  function flipContinueCards(before) {
    flipCards('#continueCards .card', 'data-card-play', before);
  }
  function collapseCardsSection(secSel, cardSel, afterHide) {
    const sec = $(secSel);
    if (!sec) { if (afterHide) afterHide(); return; }
    const cards = $$(secSel + ' ' + cardSel);
    const finish = () => {
      sec.style.cssText = '';
      sec.hidden = true;
      if (afterHide) afterHide();
    };
    if (recentMotionReduced()) { finish(); return; }
    const h = sec.offsetHeight;
    sec.style.height = h + 'px';
    sec.style.overflow = 'hidden';
    cards.forEach((c, i) => {
      const d = Math.min(i * 14, 96);
      c.style.transition = 'opacity .16s ease ' + d + 'ms, transform .16s ease ' + d + 'ms';
      requestAnimationFrame(() => { c.style.opacity = '0'; c.style.transform = 'scale(.96)'; });
    });
    requestAnimationFrame(() => {
      sec.style.transition = 'height .26s cubic-bezier(.22,.8,.22,1) .04s, opacity .22s ease .04s, margin-bottom .26s ease .04s';
      sec.style.height = '0px';
      sec.style.opacity = '0';
      sec.style.marginBottom = '0px';
    });
    setTimeout(finish, 340);
  }
  function collapseRecentSection() {
    const paths = recentList.slice();
    recentList = [];
    clearThumbCacheFor(paths);
    saveRecent();
    const count = $('#recentCount'); if (count) count.textContent = '0';
    collapseCardsSection('#recentSection', '.recent-card');
  }
  function removeRecentCard(card, path) {
    if (recentList.filter((p) => p !== path).length === 0) { collapseRecentSection(); return; }
    if (!card) {
      recentList = recentList.filter((p) => p !== path);
      clearThumbCacheFor([path]);
      saveRecent();
      renderHome();
      return;
    }
    const before = $$('#recentCards .recent-card').map((n) => { const r = n.getBoundingClientRect(); return { path: n.dataset.recentPlay || '', x: r.x, y: r.y }; });
    const finish = () => {
      recentList = recentList.filter((p) => p !== path);
      clearThumbCacheFor([path]);
      saveRecent();
      card.remove();
      const count = $('#recentCount'); if (count) count.textContent = String(recentList.length);
      flipRecentCards(before);
    };
    if (recentMotionReduced()) { finish(); return; }
    card.style.pointerEvents = 'none';
    card.style.transition = 'opacity .16s ease, transform .16s ease';
    requestAnimationFrame(() => { card.style.opacity = '0'; card.style.transform = 'scale(.95)'; });
    setTimeout(finish, 170);
  }
  function collapseContinueSection() {
    const paths = Object.keys(resumeMap);
    resumeMap = {};
    clearThumbCacheFor(paths);
    saveResume();
    const count = $('#continueCount'); if (count) count.textContent = '0';
    collapseCardsSection('#continueSection', '.card');
  }
  function removeContinueCard(card, path) {
    if (continueList().filter((r) => r.path !== path).length === 0) { collapseContinueSection(); return; }
    if (!card) {
      delete resumeMap[path];
      clearThumbCacheFor([path]);
      saveResume();
      renderHome();
      return;
    }
    const before = $$('#continueCards .card').map((n) => { const r = n.getBoundingClientRect(); return { path: n.dataset.cardPlay || '', x: r.x, y: r.y }; });
    const finish = () => {
      delete resumeMap[path];
      clearThumbCacheFor([path]);
      saveResume();
      card.remove();
      const count = $('#continueCount'); if (count) count.textContent = String(continueList().length);
      flipContinueCards(before);
    };
    if (recentMotionReduced()) { finish(); return; }
    card.style.pointerEvents = 'none';
    card.style.transition = 'opacity .16s ease, transform .16s ease';
    requestAnimationFrame(() => { card.style.opacity = '0'; card.style.transform = 'scale(.95)'; });
    setTimeout(finish, 170);
  }
  function collapseLibrarySection(afterHide) {
    const sec = $('#librarySection');
    if (!sec || sec.hidden) { if (afterHide) afterHide(); return; }
    if (recentMotionReduced()) { if (afterHide) afterHide(); return; }
    const h = sec.offsetHeight;
    sec.style.height = h + 'px';
    sec.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      sec.style.transition = 'height .28s cubic-bezier(.22,.8,.22,1), opacity .22s ease, margin-bottom .28s ease';
      sec.style.height = '0px';
      sec.style.opacity = '0';
      sec.style.marginBottom = '0px';
    });
    setTimeout(() => { sec.style.cssText = ''; if (afterHide) afterHide(); }, 340);
  }
  function rowHtml(item) {
    const key = thumbKey(item.path, item);
    const thumb = cachedThumbFor(item.path, key);
    return `<div class="row" data-play="${escAttr(item.path)}" role="button" tabindex="0" draggable="true"${lazyRowAttrs(item)}>
      <div class="rthumb"><svg class="ic"><use href="#i-${item.kind === 'audio' ? 'volume' : 'play'}"/></svg><img data-thumb-path="${escAttr(item.path)}" data-thumb-key="${escAttr(key)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}><button class="row-x" type="button" data-row-remove="${escAttr(item.path)}" title="${escAttr(t('remove_library'))}" aria-label="${escAttr(t('remove_library'))}"><svg class="ic"><use href="#i-close"/></svg></button></div>
      <div class="rt"><div class="n">${esc(stemOf(item.name))}</div><div class="m" data-dur-path="${escAttr(item.path)}">${esc(itemMeta(item))}</div></div>
      <span class="rdur" data-dur-path="${escAttr(item.path)}">${item.duration ? fmtTime(item.duration) : ''}</span>
      <span class="rbtns">
        <button class="rbtn" data-row-play="${escAttr(item.path)}" title="${escAttr(t('play'))}"><svg class="ic"><use href="#i-play"/></svg></button>
        <button class="rbtn" data-row-more="${escAttr(item.path)}" title="${escAttr(t('more'))}"><svg class="ic"><use href="#i-more"/></svg></button>
      </span>
    </div>`;
  }
  function renderLibrary(items) {
    const grid = settings.libraryView === 'grid';
    const wrap = $('#libraryList');
    clearLazyNodes(wrap);
    unindexThumbNodes(wrap);
    unindexDurNodes(wrap);
    wrap.classList.toggle('as-grid', grid);
    const groups = new Map();
    for (const item of items) {
      const ch = (stemOf(item.name).trim()[0] || '#').toUpperCase();
      const key = /[A-ZА-ЯІЇЄҐ]/.test(ch) ? ch : '#';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    const letters = Array.from(groups.keys()).sort((a, b) => a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b));
    wrap.innerHTML = letters.map((letter) => `<div class="group" id="libGroup_${escAttr(letter)}" data-letter="${escAttr(letter)}">
        <div class="group-head"><b>${esc(letter)}</b><span>${groups.get(letter).length}</span></div>
        ${groups.get(letter).map(rowHtml).join('')}
      </div>`).join('');
    indexThumbNodes(wrap);
    indexDurNodes(wrap);
    observeLazyNodes(wrap);
    const idx = $('#azIndex');
    idx.innerHTML = letters.map((letter) => `<button type="button" data-letter="${escAttr(letter)}" title="${escAttr(letter)}">${esc(letter)}</button>`).join('');
    const first = idx.querySelector('button');
    if (first) first.classList.add('is-on');
  }
  function removeFromLibrary(path) {
    library = library.filter((i) => i && i.path !== path);
    clearThumbCacheFor([path]);
    saveLibrary();
    renderHome();
  }
  function showHomeMenu(path, x, y) {
    closeHomeMenu();
    const unseen = !!resumeMap[path];
    const remoteLink = /^https?:/i.test(String(path || ''));
    const topItems = [];
    if (unseen) topItems.push(`<button class="menu-item" data-hm="unseen" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-refresh"/></svg><span>${esc(t('mark_unseen'))}</span></button>`);
    if (!remoteLink) topItems.push(`<button class="menu-item" data-hm="folder" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-folder-open"/></svg><span>${esc(t('open_containing'))}</span></button>`);
    const removeBtn = remoteLink
      ? `<button class="menu-item" data-hm="delete" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-close"/></svg><span>${esc(t('remove_link'))}</span></button>`
      : `<button class="menu-item danger" data-hm="delete" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-trash"/></svg><span>${esc(t('delete_file'))}</span></button>`;
    const node = el('div', 'ctx-menu', `
      <button class="menu-item" data-hm="play" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-play"/></svg><span>${esc(t('play'))}</span></button>
      <button class="menu-item" data-hm="play-audio" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-volume"/></svg><span>${esc(t('play_as_audio'))}</span></button>
      <button class="menu-item" data-hm="enqueue" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-queue"/></svg><span>${esc(t('enqueue'))}</span></button>
      ${topItems.length ? `<div class="menu-sep"></div>${topItems.join('')}` : ''}
      <div class="menu-sep"></div>
      ${removeBtn}
      <button class="menu-item" data-hm="info" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-info"/></svg><span>${esc(t('media_info'))}</span></button>
    `);
    node.style.position = 'fixed';
    node.style.left = '0px';
    node.style.top = '0px';
    node.style.visibility = 'hidden';
    document.body.appendChild(node);
    const w = node.offsetWidth || 276, h = node.offsetHeight || 430;
    const k = uiK(); const view = layoutView();
    const rtl = document.documentElement.dir === 'rtl';
    node.style.left = Math.max(8, Math.min(rtl ? x / k - w : x / k, view.w - w - 8)) + 'px';
    node.style.right = 'auto';
    node.style.top = Math.max(8, Math.min(y / k, view.h - h - 8)) + 'px';
    node.style.visibility = '';
    libMenuNode = node;
  }
  function closeHomeMenu() {
    if (!libMenuNode) return;
    const node = libMenuNode;
    libMenuNode = null;
    if (!node.isConnected) return;
    node.classList.add('is-closing');
    setTimeout(() => node.remove(), 160);
  }
  function handleHomeMenuAction(a, path) {
    if (!path) return;
    if (a === 'play') { playPath(path); return; }
    if (a === 'play-audio') { playPath(path, undefined, { audioOnly: true }); return; }
    if (a === 'enqueue') {
      const item = library.find((i) => i.path === path) || libItem(path);
      saveLibrary();
      queueAppendItems([item]);
      return;
    }
    if (a === 'unseen') {
      delete resumeMap[path];
      saveResume();
      renderHome();
      toast(esc(t('unseen_done')));
      return;
    }
    if (a === 'folder') { invoke('open_in_explorer', { path }).catch(() => {}); return; }
    if (a === 'delete') {
      if (/^https?:/i.test(String(path || ''))) {
        library = library.filter((i) => i && i.path !== path);
        recentList = recentList.filter((p) => p !== path);
        delete resumeMap[path];
        clearThumbCacheFor([path]);
        saveLibrary();
        saveRecent();
        saveResume();
        renderHome();
        return;
      }
      showConfirm(t('delete_confirm'), t('delete_btn'), async () => {
        try {
          await invoke('delete_to_recycle_bin', { path });
          library = library.filter((i) => i.path !== path);
          delete resumeMap[path];
          clearThumbCacheFor([path]);
          saveLibrary();
          saveResume();
          renderHome();
        } catch (err) {
          toast(esc(String(err)));
        }
      }, true);
      return;
    }
    if (a === 'info') {
      const item = library.find((i) => i.path === path);
      if (item) showMediaInfo(item);
      return;
    }
  }

  // ---------------------------------------------------------------- opening files
  function addToLibrary(paths) {
    const added = [];
    for (const p of paths) {
      if (!p) continue;
      const clean = p.replace(/^"|"$/g, '');
      let item = library.find((i) => i.path === clean);
      if (!item) { item = libItem(clean); added.push(item); }
    }
    saveLibrary();
    return added;
  }
  async function expandPaths(paths) {
    const out = [];
    for (const p of paths) {
      let done = false;
      try {
        const res = await invoke('media_scan_folder', { path: p });
        if (Array.isArray(res) && res.length) { res.forEach((f) => out.push(f.path)); done = true; }
        else if (Array.isArray(res)) { done = true; }
      } catch {}
      if (!done) out.push(p);
    }
    return out;
  }
  async function focusPlayerWindow() {
    if (PREVIEW || IS_SETTINGS_WINDOW) return;
    try { await invoke('settings_to_main'); } catch {}
  }
  async function handleFiles(paths, opts = {}) {
    const clean = paths.filter((p) => p && !p.startsWith('-'));
    if (!clean.length) return;
    const items = addToLibrary(clean);
    if (opts.play) {
      const all = clean.map((p) => library.find((i) => i.path === p)).filter(Boolean);
      if (!all.length) return;
      await focusPlayerWindow();
      closeQueuePanel(true);
      if (all.length === 1) {
        audioOnlyPath = null;
        resetQueueForStandalone();
        await playItem(all[0]);
      } else {
        ytStreamCacheClear();
        queueCollapsed = true;
        P.queue = all.map(queueEntry);
        P.qIndex = 0;
        renderQueue();
        await playQueueIndex(0);
      }
    } else {
      if (opts.tab) currentTab = opts.tab;
      else {
        const hasVideo = clean.some((p) => kindOf(p) === 'video');
        if (currentTab === 'home') currentTab = hasVideo ? 'video' : 'music';
      }
      setMode('home');
      renderHome();
    }
  }
  async function openInNewWindowIfNeeded(paths) {
    if (settings.openFiles !== 'new' || !paths || !paths.length) return false;
    for (const p of paths) {
      try { await invoke('open_new_instance', { path: p }); } catch {}
    }
    return true;
  }
  async function handleForwardedFiles(paths) {
    const clean = (paths || []).filter((p) => typeof p === 'string' && p);
    if (!clean.length) return;
    if (!P.queue.length && !P.active && await openInNewWindowIfNeeded(clean)) return;
    await handleFiles(clean, { play: true });
  }
  async function openFileDialog() {
    try {
      const files = await invoke('dialog_open_media');
      if (files && files.length) {
        if (!P.queue.length && !P.active && await openInNewWindowIfNeeded(files)) return;
        await handleFiles(files, { play: true });
      }
    } catch (e) { toast(esc(String(e))); }
  }
  async function openFolderDialog() {
    try {
      const dir = await invoke('dialog_open_folder');
      if (!dir) return;
      const files = await invoke('media_scan_folder', { path: dir });
      if (!files || !files.length) { toast(esc(t('no_media'))); return; }
      const paths = files.map((f) => f.path);
      addToLibrary(paths);
      const hasVideo = files.some((f) => f.kind !== 'audio');
      currentTab = hasVideo ? 'video' : 'music';
      setMode('home');
      renderHome();
    } catch (e) { toast(esc(String(e))); }
  }
  // ---------------------------------------------------------------- player state
  const P = {
    active: false, file: null, paused: true, failed: false, time: 0, duration: 0, volume: 100, muted: false,
    speed: 1, tracks: [], sid: null, aid: null, vid: null,
    ytSubs: [], ytSubActive: '', ytSubPending: '', ytSubPath: '', ytSubLang: '', ytSubTitle: '', ytSubPaths: [],
    ytAudioTracks: [], ytAudioLang: '', ytAudioBusy: false, ytStream: null,
    ytLikes: 0, ytDislikes: null,
    queue: [], qIndex: -1, loop: 'off', shuffle: false, loading: false, ended: false, qSearch: '', qSortDir: 'asc', dropAfter: false,
    idleTimer: null, lastSave: 0, saveTimer: null, dragSrc: -1, dropTarget: -1, isFs: false,
    view: null, videoW: 0, videoH: 0, recording: null, recordingSource: null, seeking: false, seekHoldUntil: 0, buffer: 0, pausedForCache: false,
  };
  let audioOnlyPath = null;
  let playSession = 0;
  let playJob = 0;
  let lastPointerScreen = null, resizeQuietUntil = 0, miniUiGuardUntil = 0, miniPointerInside = false, miniIdleCheckTimer = 0;
  function queueEntry(item) {
    const entry = { path: item.path, name: item.name, kind: item.kind || kindOf(item.path), duration: item.duration || 0, size: item.size || 0 };
    if (item.mtime !== undefined && item.mtime !== null) entry.mtime = item.mtime;
    if (item.isUrl) entry.isUrl = true;
    if (item.quality && isValidUrlQuality(item.quality)) entry.quality = normalizeUrlQuality(item.quality);
    return entry;
  }
  function resetQueueForStandalone() {
    P.queue = [];
    P.qIndex = -1;
    queueCollapsed = true;
    ytStreamCacheClear();
    closeQueuePanel(true);
    renderQueue();
  }
  function queueAppendItems(items, quiet) {
    const list = Array.isArray(items) ? items : [items];
    const wasEmpty = P.queue.length === 0;
    const curPath = P.file && P.file.path ? P.file.path : '';
    let added = 0;
    let last = null;
    let skippedCur = false;
    for (const item of list) {
      if (!item || !item.path) continue;
      if (curPath && item.path === curPath) { skippedCur = true; continue; }
      P.queue.push(queueEntry(item));
      last = item;
      added++;
    }
    if (skippedCur && !quiet) toast(esc(t('queue_already_playing')));
    if (!added) return 0;
    if (wasEmpty) queueCollapsed = true;
    ytStreamCacheClear();
    renderQueue();
    if (!quiet) queueAddedFeedback(added, last);
    return added;
  }
  async function queueAddPaths(paths) {
    const clean = (Array.isArray(paths) ? paths : [paths]).filter((p) => typeof p === 'string' && p && !p.startsWith('-'));
    if (!clean.length) return 0;
    const media = await expandPaths(clean);
    if (!media.length) return 0;
    addToLibrary(media);
    const items = media.map((p) => library.find((i) => i.path === p)).filter(Boolean);
    return queueAppendItems(items);
  }
  function queueAddLink(url) {
    const item = libItem(url);
    item.kind = 'video';
    item.isUrl = true;
    if (isYouTubeUrl(url)) item.quality = normalizeUrlQuality(settings.urlQuality);
    saveLibrary();
    const added = queueAppendItems([item]);
    if (added && isYouTubeUrl(url)) prefetchYtInfo(url);
    return added;
  }
  const LANG_NAMES = { eng: 'English', en: 'English', ukr: 'Українська', uk: 'Українська', pol: 'Polski', deu: 'Deutsch', ger: 'Deutsch', fra: 'Français', fre: 'Français', spa: 'Español', ita: 'Italiano', por: 'Português', jpn: '日本語', kor: '한국어', zho: '中文', chi: '中文', ara: 'العربية', tur: 'Türkçe', nld: 'Nederlands', dut: 'Nederlands', ces: 'Čeština', cze: 'Čeština', swe: 'Svenska', rus: 'русский' };
  function normTrackId(v) { return (v === false || v === null || v === undefined || v === 'no' || v === 0) ? null : v; }
  function currentTrackId(info, kind) {
    const cur = info && info['current-tracks/' + kind];
    return cur && typeof cur === 'object' ? normTrackId(cur.id) : null;
  }
  function normalizeTracks(list) {
    if (!Array.isArray(list)) return [];
    return list.filter((t) => t && ['video', 'audio', 'sub'].includes(t.type)).map((t) => ({
      id: t.id, type: t.type, codec: t.codec || '', lang: t.lang || '', title: t.title || '',
      selected: !!t.selected, external: !!t.external, externalFilename: t['external-filename'] || '', default: !!t.default, forced: !!t.forced,
      image: !!t.image, channels: (typeof t['audio-channels'] === 'number' ? t['audio-channels'] : (typeof t.channels === 'number' ? t.channels : (typeof t['demux-channel-count'] === 'number' ? t['demux-channel-count'] : 0))),
      width: t['demux-w'] || 0, height: t['demux-h'] || 0,
    }));
  }
  function trackLabel(kind, trk, index) {
    let base = trk.title;
    if (!base) base = LANG_NAMES[trk.lang] || (trk.lang ? trk.lang.toUpperCase() : '');
    if (!base) base = (kind === 'sub' ? t('tracks_sub') : kind === 'audio' ? t('tracks_audio') : t('tracks_video')) + ' ' + (index + 1);
    return base;
  }
  function trackSubLabel(trk) {
    const parts = [];
    if (trk.codec) parts.push(trk.codec.toUpperCase());
    if (trk.lang) parts.push(trk.lang);
    if (trk.external) parts.push(t('track_external'));
    return parts.join(' · ');
  }
  const SUB_COLOUR_KEYS = { White: 'sub_colour_white', Cream: 'sub_colour_cream', 'Soft Yellow': 'sub_colour_yellow', Cyan: 'sub_colour_cyan', 'Soft Green': 'sub_colour_green' };
  function subColourLabel(name) { return SUB_COLOUR_KEYS[name] ? t(SUB_COLOUR_KEYS[name]) : (name || ''); }
  function codecLabel(codec) {
    const c = String(codec || '').toLowerCase();
    const map = { subrip: 'SRT', srt: 'SRT', ass: 'ASS', ssa: 'ASS', webvtt: 'WebVTT', 'hdmv_pgs_subtitle': 'PGS', pgs: 'PGS', dvd_subtitle: 'DVD', 'dvb_subtitle': 'DVB', mov_text: 'TX3G', aac: 'AAC', ac3: 'AC3', eac3: 'EAC3', flac: 'FLAC', opus: 'Opus', mp3: 'MP3', vorbis: 'Vorbis', hevc: 'HEVC', h264: 'H.264', avc1: 'H.264', vp9: 'VP9', av1: 'AV1' };
    return map[c] || (codec ? codec.toUpperCase() : '');
  }
  function channelLabel(ch) {
    if (!ch) return '';
    const map = { 1: '1.0', 2: '2.0', 3: '2.1', 4: '4.0', 5: '5.0', 6: '5.1', 7: '6.1', 8: '7.1' };
    return map[ch] || (ch + ' ' + t('channel_unit'));
  }
  function langLabel(lang) {
    return LANG_NAMES[lang] || (lang ? lang.toUpperCase() : '');
  }
  function trackMeta(kind, trk) {
    const parts = [];
    if (trk.codec) parts.push(codecLabel(trk.codec));
    if (kind === 'audio' && trk.channels) parts.push(channelLabel(trk.channels));
    if (trk.lang) parts.push(langLabel(trk.lang));
    if (trk.default) parts.push(t('default_label'));
    if (trk.external) parts.push(t('sub_external'));
    return parts.filter(Boolean).join(' · ');
  }
  function trackName(kind, trk, index) {
    if (trk.title) return trk.title;
    const lang = langLabel(trk.lang);
    if (kind === 'audio') {
      const ch = trk.channels ? channelLabel(trk.channels) : '';
      if (lang) return lang + (ch ? ' ' + ch : '');
      return t('tracks_audio') + ' ' + (index + 1);
    }
    if (kind === 'video') {
      if (trk.height) return trk.height + 'p';
      return lang || (t('tracks_video') + ' ' + (index + 1));
    }
    return lang || (t('tracks_sub') + ' ' + (index + 1));
  }
  function ytAudioLabel(tr) {
    let base = '';
    try {
      const dn = new Intl.DisplayNames([normalizeLang(settings.language) || 'en', 'en'], { type: 'language' });
      base = dn.of(tr.lang) || '';
    } catch { base = ''; }
    if (!base) {
      try { base = new Intl.DisplayNames(['en'], { type: 'language' }).of(tr.lang) || ''; } catch {}
    }
    if (!base) base = LANG_NAMES[tr.lang] || tr.name || tr.lang;
    if (base) base = base.charAt(0).toUpperCase() + base.slice(1);
    if (tr.original) base += ' (' + t('audio_original') + ')';
    return base;
  }
  function ytAudioMeta(tr) {
    const parts = [];
    if (tr.codec) parts.push(codecLabel(tr.codec));
    if (tr.abr) parts.push(Math.round(tr.abr) + ' kbps');
    if (tr.channels) parts.push(channelLabel(tr.channels));
    return parts.filter(Boolean).join(' · ');
  }
  function fmtDelayPlain(d) {
    const v = Number(d) || 0;
    return (v > 0 ? '+' : '') + t('sec_short', { n: v.toFixed(1) });
  }
  function ccOn() {
    if (P.sid !== null && P.sid !== undefined) return true;
    return P.tracks.some((tr) => tr.type === 'sub' && tr.selected);
  }
  function hasSubs() { return P.tracks.some((tr) => tr.type === 'sub'); }

  function resumeSavedFor(item) {
    if (isGifPath(item.path)) return null;
    const r = resumeMap[item.path];
    if (!r) return null;
    const dur = r.duration || item.duration || 0;
    if (r.position <= 5) return null;
    if (dur > 0 && continueFinished(r.position, dur)) return null;
    return r;
  }
  async function playItem(item, explicitStart) {
    if (!item) return;
    if (item.isUrl || /^https?:/i.test(item.path || '')) {
      if (typeof explicitStart === 'number' && explicitStart > 4) { await doPlay(item, explicitStart); return; }
      const savedUrl = settings.resume === 'never' ? null : resumeSavedFor(item);
      await doPlay(item, savedUrl ? savedUrl.position : 0);
      return;
    }
    const saved = resumeSavedFor(item);
    if (explicitStart !== undefined) { await doPlay(item, explicitStart); return; }
    if (settings.resume === 'never' || !saved) { await doPlay(item, 0); return; }
    await doPlay(item, saved.position);
  }
  async function doPlay(item, startAt, opts) {
    const navFromHome = !NAV.applying && currentMode !== 'player';
    if (navFromHome) navSync();
    if (currentMode !== 'player') enterPlayer();
    const job = ++playJob;
    const session = playSession;
    const alive = () => job === playJob && session === playSession && P.active && currentMode === 'player';
    const cancel = () => {
      if (job === playJob && (session !== playSession || !P.active || currentMode !== 'player')) {
        invoke('mpv_stop').catch(() => {});
      }
    };
    const pausedStart = !!(opts && opts.paused);
    P.file = item;
    if (navFromHome) navPush({ reynaNav: 1, mode: 'player', path: item.path, t: Math.round(startAt || 0) });
    else if (!NAV.applying && currentMode === 'player' && history.state && history.state.mode === 'player') navSync();
    pushRecent(item.path);
    P.ended = false;
    P.failed = false;
    P.loading = true;
    P.loadingSilent = !!(opts && opts.qualityChange);
    P.buffer = 0;
    P.pausedForCache = false;
    P.paused = pausedStart;
    const isRemote = /^https?:/i.test(item.path || '');
    P.time = startAt || 0;
    P.duration = item.duration || 0;
    P.tracks = [];
    P.sid = null; P.aid = null; P.vid = null;
    const keepYtAudio = opts && opts.keepYtAudio ? opts.keepYtAudio : null;
    const keepYtSub = opts && opts.keepYtSub ? opts.keepYtSub : null;
    P.ytSubs = []; P.ytSubActive = ''; P.ytSubPending = ''; P.ytSubPath = ''; P.ytSubLang = ''; P.ytSubTitle = ''; P.ytSubPaths = [];
    P.ytAudioTracks = keepYtAudio && Array.isArray(keepYtAudio.tracks) ? keepYtAudio.tracks : [];
    P.ytAudioLang = keepYtAudio ? String(keepYtAudio.lang || '') : '';
    P.ytAudioBusy = false;
    P.ytStream = null;
    P.ytLikes = 0; P.ytDislikes = null;
    P.nextYtPrefetchDone = '';
    P.speed = 1;
    P.view = null; P.videoW = 0; P.videoH = 0;
    subStyle.delay = 0;
    if (isRemote) showPlayerSpinner(P.loadingSilent ? '' : t('url_opening'), 0, { timer: !P.loadingSilent, restartTimer: true });
    else showPlayerSpinner('', 160);
    if (!mediaIsGif(item)) showPlayerBlack();
    $('#pEmpty').hidden = true;
    updatePlayerChrome();
    updatePlayIcon();
    updateTimes();
    updateSeek();
    updateCC();
    renderTracksPop();
    closePopovers();
    try {
      await invoke('mpv_start');
      if (!alive()) { cancel(); return; }
      const yt = isYouTubeUrl(item.path);
      const quality = yt ? normalizeUrlQuality(item.quality || settings.urlQuality) : null;
      let stream = null;
      if (yt) {
        const override = opts && opts.ytStream ? opts.ytStream : null;
        stream = override || await resolveYtStream(item.path, quality).catch(() => null);
        if (!alive()) { cancel(); return; }
        P.ytStream = stream || null;
        if (stream && !keepYtAudio) {
          P.ytAudioTracks = Array.isArray(stream.audioTracks) ? stream.audioTracks : [];
          P.ytAudioLang = stream.audioLang || '';
        }
        P.ytSubs = stream && Array.isArray(stream.subtitles) ? stream.subtitles : [];
        P.ytLikes = stream && Number(stream.likes) > 0 ? Number(stream.likes) : 0;
        P.ytDislikes = null;
        updatePlayerChrome();
        if (!$('#tracksPop').hidden) renderTracksPop();
        loadYtRatings(item.path);
      }
      await invoke('mpv_load', { file: item.path, start: startAt && startAt > 4 ? startAt : null, paused: pausedStart, quality, stream });
      if (!alive()) { cancel(); return; }
      if (yt) prefetchYtInfo(item.path);
      if (yt && Array.isArray(P.ytSubs) && P.ytSubs.length) prefetchYtSubtitles(item.path, P.ytSubs);
      if (yt && keepYtSub && keepYtSub.path) {
        // An audio or quality switch reloads mpv, so bring the chosen YouTube subtitle back.
        P.ytSubPaths = [keepYtSub.path];
        P.ytSubActive = keepYtSub.key || '';
        P.ytSubLang = keepYtSub.lang || '';
        P.ytSubTitle = keepYtSub.title || '';
        P.ytSubPath = keepYtSub.path;
        invoke('mpv_add_subtitle', { path: keepYtSub.path, title: keepYtSub.title, lang: keepYtSub.lang }).catch(() => {});
        setTimeout(refreshTracks, 450);
      }
      await invoke('mpv_set_speed', { speed: P.speed || 1 });
      if (!alive()) { cancel(); return; }
      resetSubStyleIpcCache();
      applySubStyle();
      applyDisplayView();
    } catch (e) {
      if (!alive()) { cancel(); return; }
      if (isYouTubeUrl(item.path)) ytStreamCacheDrop(item.path, item.quality || settings.urlQuality);
      P.loading = false;
      P.loadingSilent = false;
      P.failed = true;
      P.paused = true;
      hidePlayerSpinner(true);
      updatePlayIcon();
      revealPlayerFrame();
      toast(esc(t('play_failed') + ': ' + String(e)));
    }
  }
  async function playQueueIndex(idx, explicitStart) {
    if (idx < 0 || idx >= P.queue.length) return;
    audioOnlyPath = null;
    P.qIndex = idx;
    updatePrevNextState();
    const entry = P.queue[idx];
    let item = library.find((i) => i.path === entry.path);
    if (!item) { item = libItem(entry.path, entry.name); saveLibrary(); }
    if (entry.isUrl) { item.isUrl = true; if (entry.quality) item.quality = entry.quality; }
    if (!$('#queuePanel').hidden) renderQueue();
    await playItem(item, explicitStart);
  }
  async function startQueuePlayback() {
    if (!P.queue.length) return;
    closeQueuePanel(true);
    const pill = $('#queuePill');
    if (pill) pill.hidden = true;
    await focusPlayerWindow();
    await playQueueIndex(0);
  }
  function playFromList(items, index) {
    const clicked = items && items[index];
    if (!clicked) return;
    playPath(clicked.path);
  }
  function playPath(path, explicitStart, opts) {
    let item = library.find((i) => i.path === path);
    if (!item) { item = libItem(path); saveLibrary(); }
    audioOnlyPath = opts && opts.audioOnly ? path : null;
    resetQueueForStandalone();
    focusPlayerWindow();
    playItem(item, explicitStart);
  }

  function enterPlayer() {
    closeHomeMenu();
    closePopovers();
    closeLangMenu();
    setMode('player');
    P.active = true;
    $('#playerView').classList.remove('ui-idle');
    updateSkipLabels();
    applyControlStyle();
    scheduleIdle();
    requestAnimationFrame(() => { syncFullscreenState(); fitToolbarClusters(); });
  }
  let winMode = 'normal';
  let normalMinApplied = 0;
  let windowTransitionUntil = 0;
  let savedNormalBounds = null;
  let customWindowSize = false;
  const WIN_MIN_W = 960, WIN_MIN_H = 600;
  let miniAspectApplied = 0;
  let miniAnimTimer = 0;
  function miniVideoAspect() {
    const w = P.videoW || (P.file && P.file.width) || 0;
    const h = P.videoH || (P.file && P.file.height) || 0;
    return w > 0 && h > 0 ? w / h : 16 / 9;
  }
  function miniWindowSizeForAspect(aspect) {
    aspect = Math.max(0.3, Math.min(4, aspect));
    const k = uiK() || 1;
    const big = Math.round(520 * k), small = Math.round(360 * k), low = Math.round(230 * k);
    let w = big, h = Math.round(w / aspect);
    if (h > big) { h = big; w = Math.round(h * aspect); }
    if (w < small) { w = small; h = Math.round(w / aspect); }
    if (h < low) { h = low; w = Math.round(h * aspect); }
    return { w, h };
  }
  function miniMinSizeForAspect(aspect) {
    aspect = Math.max(0.3, Math.min(4, aspect));
    const k = uiK() || 1;
    const small = Math.round(360 * k), low = Math.round(230 * k);
    if (small / aspect >= low) return { w: small, h: Math.round(small / aspect) };
    return { w: Math.round(low * aspect), h: low };
  }
  async function applyMiniAspect(forceSize) {
    if (winMode !== 'mini') return;
    const aspect = miniVideoAspect();
    const changed = Math.abs(aspect - miniAspectApplied) > 0.002;
    miniAspectApplied = aspect;
    try { await invoke('set_window_aspect', { ratio: aspect }); } catch {}
    if (!forceSize && !changed) return;
    const min = miniMinSizeForAspect(aspect);
    await setWindowMinSize(min.w, min.h);
    const size = miniWindowSizeForAspect(aspect);
    await setLogicalWindowSize(size.w, size.h);
    await fitVideoChild();
  }
  async function fitVideoChild() {
    if (PREVIEW) return;
    try { await invoke('fit_video_child'); } catch {}
  }
  function screenPhysicalSize() {
    const dpr = Number(window.devicePixelRatio) || 1;
    const s = window.screen || {};
    return { w: (Number(s.width) || 0) * dpr, h: (Number(s.height) || 0) * dpr };
  }
  function validNormalBounds(b) {
    if (!(b && Number.isFinite(b.w) && Number.isFinite(b.h) && b.w >= WIN_MIN_W && b.h >= WIN_MIN_H)) return false;
    if (Number.isFinite(b.x) && Math.abs(b.x) > 32000) return false;
    if (Number.isFinite(b.y) && Math.abs(b.y) > 32000) return false;
    const scr = screenPhysicalSize();
    if (scr.w > 0 && b.w > scr.w - 4) return false;
    if (scr.h > 0 && b.h > scr.h - 4) return false;
    return true;
  }
  async function readWindowBounds() {
    if (!appWindow) return null;
    try {
      const s = await appWindow.outerSize();
      const p = await appWindow.outerPosition();
      return { w: s.width, h: s.height, x: p.x, y: p.y };
    } catch { return null; }
  }
  async function setWindowMinSize(w, h) {
    if (!appWindow || !tauri || !tauri.window) return false;
    try {
      // Tauri's setMinSize re-applies the inner size through tao, which clears the
      // maximized flag and restores the window. Never call it while maximized.
      if (typeof appWindow.isMaximized === 'function' && await appWindow.isMaximized().catch(() => false)) return false;
      if (tauri.window.LogicalSize && appWindow.setMinSize) {
        await appWindow.setMinSize(new tauri.window.LogicalSize(w, h));
        return true;
      }
    } catch {}
    return false;
  }
  async function setLogicalWindowSize(w, h) {
    if (!appWindow) return;
    try {
      if (tauri.window.LogicalSize) await appWindow.setSize(new tauri.window.LogicalSize(w, h));
      else if (tauri.window.PhysicalSize) await appWindow.setSize(new tauri.window.PhysicalSize(w, h));
    } catch {}
  }
  async function setPhysicalWindowBounds(b) {
    if (!appWindow || !b) return;
    try {
      if (tauri.window.PhysicalSize) await appWindow.setSize(new tauri.window.PhysicalSize(b.w, b.h));
      if (typeof b.x === 'number' && typeof b.y === 'number' && tauri.window.PhysicalPosition) await appWindow.setPosition(new tauri.window.PhysicalPosition(b.x, b.y));
    } catch {}
  }
  async function resetWindowToNormalBounds() {
    if (!appWindow) return;
    normalMinApplied = 0;
    await setWindowMinSize(WIN_MIN_W, WIN_MIN_H);
    if (validNormalBounds(savedNormalBounds)) { await setPhysicalWindowBounds(savedNormalBounds); return; }
    const stored = store.get('reyna.window.v2', null);
    if (validNormalBounds(stored)) { await setPhysicalWindowBounds(stored); return; }
    await setLogicalWindowSize(1280, 800);
    try { if (typeof appWindow.center === 'function') await appWindow.center(); } catch {}
  }
  async function exitFullscreenForWindowChange() {
    let maxed = false;
    try {
      if (appWindow && typeof appWindow.isMaximized === 'function') maxed = !!(await appWindow.isMaximized());
    } catch { maxed = !!mainWindowMaximized; }
    if (!maxed && !P.isFs) return true;
    await toggleFullscreen(false);
    await new Promise((r) => setTimeout(r, 180));
    await syncFullscreenState();
    return true;
  }
  async function enterMiniPlayer() {
    if (!P.active || !P.file) return;
    if (winMode !== 'normal') await restoreWindowMode();
    if (!(await exitFullscreenForWindowChange())) return;
    const cur = await readWindowBounds();
    if (validNormalBounds(cur)) savedNormalBounds = cur;
    customWindowSize = false;
    winMode = 'mini';
    const pv = $('#playerView');
    clearTimeout(miniAnimTimer); miniAnimTimer = 0;
    pv.classList.remove('ui-idle', 'mini-entering', 'mini-restoring');
    // Every interface layer and the page behind the player stay hidden while the window
    // takes its mini size, so nothing shows through or flashes during the switch.
    pv.classList.add('mini-switching');
    document.documentElement.classList.add('mini-switching');
    const mini = $('#miniUi');
    if (mini) { mini.hidden = false; mini.classList.add('mini-idle'); }
    closePopovers();
    closeQueuePanel(true);
    renderMiniUi();
    miniAspectApplied = 0;
    miniUiGuardUntil = performance.now() + 520;
    miniPointerInside = false;
    await new Promise((r) => requestAnimationFrame(r));
    await applyMiniAspect(true);
    await syncMainTopmost();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    pv.classList.add('mini-mode');
    updateMiniIdleGeometry();
    await new Promise((r) => requestAnimationFrame(r));
    if (mini && !miniPointerInside) mini.classList.add('mini-idle');
    pv.classList.remove('mini-switching');
    document.documentElement.classList.remove('mini-switching');
    pv.classList.add('mini-entering');
    miniAnimTimer = setTimeout(() => { pv.classList.remove('mini-entering'); miniAnimTimer = 0; updateMiniIdleGeometry(); }, 260);
    clearTimeout(miniIdleCheckTimer);
    miniIdleCheckTimer = setTimeout(() => { if (winMode === 'mini' && !miniPointerInside) idleMiniUi(); }, 540);
    requestAnimationFrame(updateMiniIdleGeometry);
  }
  async function restoreWindowMode(fromEvent) {
    if (winMode === 'normal') return;
    const prev = winMode;
    winMode = 'normal';
    const pv = $('#playerView');
    clearTimeout(miniAnimTimer); miniAnimTimer = 0;
    clearTimeout(miniIdleCheckTimer); miniIdleCheckTimer = 0;
    miniUiGuardUntil = performance.now() + 520;
    const mini = $('#miniUi');
    if (prev === 'mini') {
      // Freeze the whole interface and the page behind the player until the window
      // has its normal size and position, so no layer is seen mid-resize.
      if (pv) pv.classList.add('mini-switching');
      document.documentElement.classList.add('mini-switching');
      await new Promise((r) => requestAnimationFrame(r));
    }
    await syncMainTopmost();
    customWindowSize = false;
    await exitFullscreenForWindowChange();
    if (prev === 'mini') {
      try { await invoke('set_window_aspect', { ratio: null }); } catch {}
      miniAspectApplied = 0;
      try { await invoke('set_main_backdrop', { enabled: true }); } catch {}
      normalMinApplied = 0;
      if (validNormalBounds(savedNormalBounds)) {
        await setPhysicalWindowBounds(savedNormalBounds);
        await setWindowMinSize(WIN_MIN_W, WIN_MIN_H);
      } else {
        await resetWindowToNormalBounds();
      }
      await fitVideoChild();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    if (pv) {
      if (mini) { mini.hidden = true; mini.classList.remove('mini-idle'); }
      miniPointerInside = false;
      pv.classList.remove('mini-entering', 'mini-mode', 'mini-restoring');
      if (prev === 'mini') {
        syncIdleAfterModeChange();
        if (!pv.classList.contains('ui-idle')) {
          void pv.offsetWidth;
          pv.classList.add('mini-restoring');
          clearTimeout(miniAnimTimer);
          miniAnimTimer = setTimeout(() => { pv.classList.remove('mini-restoring'); miniAnimTimer = 0; }, 260);
        }
      }
    }
    if (prev === 'mini') {
      if (pv) pv.classList.remove('mini-switching');
      document.documentElement.classList.remove('mini-switching');
      document.documentElement.classList.remove('is-resizing');
    }
    await syncFullscreenState();
    applyAudioLayout();
  }
  function playerBack() {
    if (NAV.ready && !NAV.applying && currentMode === 'player' && history.state && history.state.mode === 'player') {
      navGoBack();
      return;
    }
    leavePlayer();
  }
  async function leavePlayer() {
    playSession++;
    closePopovers();
    closeQueuePanel(true);
    P.loading = false;
    hidePlayerSpinner(true);
    if (P.file && P.active) {
      try {
        const info = await invoke('mpv_get_info');
        if (info && typeof info === 'object' && typeof info['time-pos'] === 'number' && Number.isFinite(info['time-pos'])) P.time = info['time-pos'];
      } catch {}
    }
    saveProgress(true);
    if (P.active) invoke('mpv_stop').catch(() => {});
    P.recording = null;
    P.recordingSource = null;
    updateRecordingUi();
    clearTimeout(P.idleTimer);
    if (winMode !== 'normal') await restoreWindowMode();
    if (customWindowSize) {
      customWindowSize = false;
      await resetWindowToNormalBounds();
    }
    P.active = false;
    P.paused = true;
    P.failed = false;
    P.file = null;
    setMode('home');
    document.title = 'Reyna';
    renderHome();
    await syncFullscreenState();
    pruneMissingFiles().then((changed) => { if (changed && currentMode === 'home') renderHome(); });
  }
  function updatePlayerChrome() {
    if (!P.file) return;
    const name = stemOf(P.file.name);
    $('#pTitle').textContent = name;
    const parts = [];
    const res = resLabel(P.file);
    if (res) parts.push(res);
    if (P.file.year) parts.push(String(P.file.year));
    const dur = P.duration || P.file.duration;
    if (dur) parts.push(fmtDurShort(dur));
    const ext = (P.file.name.match(/\.([^.]+)$/) || [])[1];
    if (ext && !mediaIsYouTube(P.file)) parts.push(ext.toUpperCase());
    const metaEl = $('#pMeta');
    if (metaEl && mediaIsYouTube(P.file)) {
      const bits = parts.map((x) => esc(x));
      if (P.ytLikes > 0) bits.push('<span class="p-rate"><svg class="ic ic-xs"><use href="#i-like"/></svg>' + esc(fmtCompactCount(P.ytLikes)) + '</span>');
      if (P.ytDislikes !== null && P.ytDislikes !== undefined) bits.push('<span class="p-rate is-dis"><svg class="ic ic-xs"><use href="#i-dislike"/></svg>' + esc(fmtCompactCount(P.ytDislikes)) + '</span>');
      metaEl.innerHTML = bits.join('<span class="p-sep"> · </span>');
      metaEl.title = P.ytDislikes !== null && P.ytDislikes !== undefined ? t('yt_dislikes_est') : '';
    } else if (metaEl) {
      metaEl.textContent = parts.join(' · ');
      metaEl.title = '';
    }
    const isAudio = P.file.kind === 'audio' || audioOnlyPath === P.file.path;
    $('#playerView').classList.toggle('audio-mode', isAudio);
    $('#playerView').classList.toggle('is-gif', !isAudio && mediaIsGif(P.file));
    const ao = $('#audioOnly');
    if (ao) ao.hidden = true;
    if (isAudio) renderAudioOnly();
    updateToolbarAvailability();
    updateRecordingUi();
    document.title = name + ' · Reyna';
  }
  function updatePlayIcon() {
    const use = $('#playIcon use');
    const playIcon = use ? use.parentElement : $('#playIcon');
    if (!playIcon) return;
    const href = P.paused ? '#i-play' : '#i-pause';
    const label = P.paused ? t('play') : t('pause');
    if (use) use.setAttribute('href', href);
    else playIcon.innerHTML = `<use href="${href}"/>`;
    $('#playBtn').title = label;
    $$('[data-aicon="play"] use').forEach((n) => n.setAttribute('href', href));
    $$('[data-aact="play"]').forEach((b) => { b.title = label; b.setAttribute('aria-label', label); });
    const miniUse = $('#miniPlayIcon use');
    if (miniUse) miniUse.setAttribute('href', href);
    const miniPlay = $('#miniPlay');
    if (miniPlay) { miniPlay.title = label; miniPlay.setAttribute('aria-label', label); }
  }
  function updateTimes() {
    $('#timePos').textContent = fmtTime(P.time);
    const total = P.duration ? (showRemaining ? Math.max(0, P.duration - P.time) : P.duration) : 0;
    $('#timeDur').textContent = P.duration ? (showRemaining ? '−' + fmtTime(total) : fmtTime(total)) : '00:00';
    const posTxt = fmtTime(P.time), durTxt = P.duration ? fmtTime(P.duration) : '00:00';
    $$('[data-atime="pos"]').forEach((n) => { n.textContent = posTxt; });
    $$('[data-atime="dur"]').forEach((n) => { n.textContent = durTxt; });
    const miniPos = $('#miniTimePos'), miniDur = $('#miniTimeDur');
    if (miniPos) miniPos.textContent = posTxt;
    if (miniDur) miniDur.textContent = durTxt;
  }
  let showRemaining = false;
  function updateSeek() {
    const pct = P.duration > 0 ? Math.max(0, Math.min(100, (P.time / P.duration) * 100)) : 0;
    $('#seekPlayed').style.width = pct + '%';
    $('#seekThumb').style.left = pct + '%';
    $$('[data-aseek="played"]').forEach((n) => { n.style.width = pct + '%'; });
    $$('[data-aseek="thumb"]').forEach((n) => { n.style.left = pct + '%'; });
    const miniPlayed = $('#miniPlayed'), miniThumb = $('#miniThumb');
    if (miniPlayed) miniPlayed.style.width = pct + '%';
    if (miniThumb) miniThumb.style.left = pct + '%';
    const miniIdleFill = $('#miniIdleFill');
    if (miniIdleFill) miniIdleFill.style.width = pct + '%';
  }
  function updateVolumeUI() {
    const level = Math.max(0, Math.min(200, Number(P.volume) || 0));
    const mutedVisual = !!P.muted || level === 0;
    const shown = mutedVisual ? 0 : level;
    const pct = shown / 2;
    $('#volFill').style.width = pct + '%';
    $('#volKnob').style.left = pct + '%';
    const href = mutedVisual ? '#i-mute' : '#i-volume';
    const use = $('#volIcon use');
    if (use) use.setAttribute('href', href);
    const volBtn = $('#volBtn');
    if (volBtn) { volBtn.classList.toggle('is-muted', mutedVisual); volBtn.setAttribute('aria-pressed', mutedVisual ? 'true' : 'false'); }
    $$('[data-avol="fill"]').forEach((n) => { n.style.width = pct + '%'; });
    $$('[data-avol="knob"]').forEach((n) => { n.style.left = pct + '%'; });
    $$('[data-aicon="vol"] use').forEach((n) => n.setAttribute('href', href));
    $$('[data-aact="mute"]').forEach((n) => n.classList.toggle('is-muted', mutedVisual));
    const mv = $('#miniVolFill'), mk = $('#miniVolKnob'), mvu = $('#miniVolIcon use');
    if (mv) mv.style.width = pct + '%';
    if (mk) mk.style.left = pct + '%';
    if (mvu) mvu.setAttribute('href', href);
    const mainVol = document.querySelector('#playerView .controls .vol');
    if (mainVol) mainVol.classList.toggle('is-muted', mutedVisual);
    const miniVol = document.querySelector('.mini-vol');
    if (miniVol) miniVol.classList.toggle('is-muted', mutedVisual);
    const miniMuteBtn = document.querySelector('#miniMute');
    if (miniMuteBtn) miniMuteBtn.classList.toggle('is-muted', mutedVisual);
  }
  function updateSpeedUI() {
    const node = $('#speedBtn');
    if (node) node.textContent = fmtSpeed(P.speed || 1);
  }
  function stepSpeed(delta) {
    const cur = Number(P.speed) || 1;
    let idx = SPEEDS.findIndex((s) => Math.abs(s - cur) < 0.001);
    let target;
    if (idx >= 0) target = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, idx + delta))];
    else if (delta > 0) target = SPEEDS.find((s) => s > cur) || SPEEDS[SPEEDS.length - 1];
    else target = SPEEDS.slice().reverse().find((s) => s < cur) || SPEEDS[0];
    if (target !== cur) { setSpeed(target); osd(t('osd_speed', { v: fmtSpeed(target) })); wakeUi(); }
  }
  function canStepQueue(dir) {
    const len = P.queue.length;
    if (len < 2) return false;
    if (dir < 0) return P.qIndex > 0 || P.loop === 'all';
    return P.qIndex < len - 1 || P.loop === 'all';
  }
  function updatePrevNextState() {
    const prevOn = canStepQueue(-1), nextOn = canStepQueue(1);
    const mark = (sel, on) => $$(sel).forEach((b) => {
      b.disabled = !on;
      b.classList.toggle('is-disabled', !on);
      b.setAttribute('aria-disabled', on ? 'false' : 'true');
    });
    mark('#prevBtn, [data-aact="prev"]', prevOn);
    mark('#nextBtn, [data-aact="next"]', nextOn);
  }
  function updateCC() {
    const btn = $('#ccBtn');
    const show = !!P.file && P.file.kind !== 'audio' && audioOnlyPath !== P.file.path;
    btn.hidden = !show;
    btn.classList.toggle('is-on', show && ccOn());
  }
  function updateSkipLabels() {
    const step = String(settings.skipStep || 10);
    ['skipBackNum', 'skipFwdNum'].forEach((id) => {
      const node = document.getElementById(id);
      if (!node) return;
      node.textContent = step;
      node.setAttribute('font-size', step.length >= 3 ? '5.4' : '6.9');
    });
    $('#skipBackBtn').title = t('skip_back_title', { n: step });
    $('#skipFwdBtn').title = t('skip_fwd_title', { n: step });
    const miniBack = $('#miniBack'), miniFwd = $('#miniFwd');
    if (miniBack) { miniBack.title = t('skip_back_title', { n: step }); miniBack.setAttribute('aria-label', miniBack.title); }
    if (miniFwd) { miniFwd.title = t('skip_fwd_title', { n: step }); miniFwd.setAttribute('aria-label', miniFwd.title); }
  }
  function applyControlStyle() {
    const pv = $('#playerView');
    pv.classList.toggle('style-glass', settings.controlStyle === 'glass');
    invalidateToolbarNaturals();
  }

  // ---------------------------------------------------------------- mpv events
  function setupMpvEvents() {
    listen('mpv-event', (evt) => {
      const p = (evt && evt.payload) || {};
      if (p.event === 'property-change') handleProp(p.name, p.data);
      else if (p.event === 'file-loaded') onFileLoaded();
      else if (p.event === 'end-file' && p.reason === 'eof') onEndFile();
      else if (p.event === 'end-file' && p.reason === 'error') {
        if (P.file && isYouTubeUrl(P.file.path)) ytStreamCacheDrop(P.file.path, P.file.quality || settings.urlQuality);
        P.loading = false;
        P.loadingSilent = false;
        P.failed = true;
        P.paused = true;
        hidePlayerSpinner(true);
        updatePlayIcon();
        revealPlayerFrame();
        toast(esc(t('play_failed')));
      }
    }).catch(() => {});
    listen('mpv-disconnected', () => { resetSubStyleIpcCache(); toast(esc(t('mpv_disconnected'))); }).catch(() => {});
  }
  function handleProp(name, data) {
    switch (name) {
      case 'pause':
        P.paused = !!data;
        updatePlayIcon();
        if (P.paused) { clearTimeout(P.idleTimer); $('#playerView').classList.remove('ui-idle'); wakeMiniUi(); saveProgress(true); }
        else scheduleIdle();
        break;
      case 'time-pos':
        if (typeof data === 'number' && isFinite(data)) {
          if (P.seeking || Date.now() < (P.seekHoldUntil || 0)) break;
          P.time = data; P.ended = false;
          updateTimes(); updateSeek(); maybeSaveProgress(); maybePrefetchNextYoutube();
        }
        break;
      case 'duration':
        if (typeof data === 'number' && isFinite(data) && data > 0) {
          P.duration = data;
          if (P.file && (!P.file.duration || Math.abs(P.file.duration - data) > 1)) { P.file.duration = data; saveLibrary(); }
          if (P.qIndex >= 0 && P.queue[P.qIndex]) P.queue[P.qIndex].duration = data;
          updateTimes(); updateSeek(); updatePlayerChrome(); maybePrefetchNextYoutube();
        }
        break;
      case 'volume': if (typeof data === 'number') { P.volume = data; updateVolumeUI(); } break;
      case 'mute': P.muted = !!data; updateVolumeUI(); break;
      case 'speed': if (typeof data === 'number') { P.speed = data; updateSpeedUI(); } break;
      case 'sid': P.sid = normTrackId(data); updateCC(); syncSubDelayForCurrent(); break;
      case 'aid': P.aid = normTrackId(data); break;
      case 'vid': P.vid = normTrackId(data); break;
      case 'width':
      case 'height':
        if (typeof data === 'number' && data > 0 && P.file && P.file.kind !== 'audio') {
          if (name === 'width') P.videoW = data; else P.videoH = data;
          if (P.videoW > 0 && P.videoH > 0 && (P.file.width !== P.videoW || P.file.height !== P.videoH)) {
            P.file.width = P.videoW; P.file.height = P.videoH; saveLibrary();
          }
          if (winMode === 'mini' && P.videoW > 0 && P.videoH > 0) applyMiniAspect(false);
        }
        break;
      case 'track-list':
        P.tracks = normalizeTracks(data);
        const selSub = P.tracks.find((tr) => tr.type === 'sub' && tr.selected);
        if (selSub) P.sid = selSub.id;
        updateCC();
        syncSubDelayForCurrent();
        if (!$('#tracksPop').hidden) renderTracksPop();
        break;
      case 'current-tracks/sub': { const prevSid = P.sid; P.sid = data && data.id ? data.id : null; updateCC(); if (prevSid !== P.sid) syncSubDelayForCurrent(); break; }
      case 'paused-for-cache':
        P.pausedForCache = !!data;
        if (data) {
          if (P.loading) showPlayerSpinner(P.loadingSilent ? '' : t('url_opening'), 0, { timer: !P.loadingSilent });
          else showPlayerSpinner('', 0, { buffer: true });
        } else if (!P.loading) hidePlayerSpinner(false);
        break;
      case 'cache-buffering-state':
        if (typeof data === 'number' && isFinite(data)) {
          P.buffer = Math.max(0, Math.min(100, data));
          const sp = $('#pSpinner');
          if (sp && !sp.hidden && sp.classList.contains('is-buffer')) updatePlayerSpinnerBuffer(P.buffer);
        }
        break;
      default: break;
    }
  }
  async function onFileLoaded() {
    if (!P.active || currentMode !== 'player') return;
    P.loading = false;
    P.loadingSilent = false;
    P.failed = false;
    if (P.pausedForCache) showPlayerSpinner('', 0, { buffer: true });
    else hidePlayerSpinner(false);
    setTimeout(revealPlayerFrame, 50);
    try {
      const info = await invoke('mpv_get_info');
      if (info && typeof info === 'object') {
        if (typeof info.duration === 'number' && info.duration > 0) { P.duration = info.duration; }
        if (typeof info['time-pos'] === 'number') P.time = info['time-pos'];
        if (typeof info.pause === 'boolean') P.paused = info.pause;
        if (typeof info.volume === 'number') P.volume = info.volume;
        if (typeof info.mute === 'boolean') P.muted = info.mute;
        if (typeof info.speed === 'number') P.speed = info.speed;
        if (Array.isArray(info['track-list'])) P.tracks = normalizeTracks(info['track-list']);
        P.sid = currentTrackId(info, 'sub');
        P.aid = currentTrackId(info, 'audio');
        P.vid = currentTrackId(info, 'video');
        if (P.file) {
          const knownTitle = (isRemotePath(P.file.path) && urlMetaFor(P.file.path) && urlMetaFor(P.file.path).title) || '';
          if (P.file.isUrl && P.file.kind !== 'audio' && (knownTitle || (typeof info['media-title'] === 'string' && info['media-title'].trim()))) {
            P.file.name = (knownTitle || info['media-title'].trim()).slice(0, 120) + '.url';
          }
          const vw = Number(info.width) || 0, vh = Number(info.height) || 0;
          if (vw && vh) {
            P.videoW = vw;
            P.videoH = vh;
            if (P.file.kind !== 'audio' && (P.file.width !== vw || P.file.height !== vh)) {
              P.file.width = vw;
              P.file.height = vh;
              saveLibrary();
            }
            if (winMode === 'mini') applyMiniAspect(false);
          }
          if (!P.file.duration && P.duration) { P.file.duration = P.duration; saveLibrary(); }
        }
        if (P.qIndex >= 0 && P.queue[P.qIndex] && P.duration) P.queue[P.qIndex].duration = P.duration;
      }
    } catch {}
    P.ended = false;
    syncSubDelayForCurrent();
    updatePlayerChrome(); updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI(); updateSpeedUI(); updateCC();
    renderTracksPop(); renderQueue();
    const item = P.file;
    if (item && !P.paused) saveProgress(true);
    scheduleIdle();
  }
  function onEndFile() {
    if (!P.file) return;
    P.ended = true;
    P.paused = true;
    updatePlayIcon();
    if (P.file) { delete resumeMap[P.file.path]; saveResume(); }
    if (mediaIsGif(P.file)) { doPlay(P.file, 0); return; }
    if (P.loop === 'one') { doPlay(P.file, 0); return; }
    const len = P.queue.length;
    if (P.loop === 'all' && len <= 1) {
      if (len === 1 && P.qIndex !== 0) { playQueueIndex(0); return; }
      doPlay(P.file, 0);
      return;
    }
    let next = P.qIndex + 1;
    if (next >= len) {
      if (P.loop === 'all') next = 0;
      else {
        if (settings.quitWhenQueueEnds) { setTimeout(quitApp, 400); }
        return;
      }
    }
    playQueueIndex(next);
  }
  async function quitApp() {
    try { if (!PREVIEW) await invoke('quit_app'); else if (appWindow) await appWindow.close(); } catch { try { if (appWindow) await appWindow.close(); } catch {} }
  }

  // ---------------------------------------------------------------- progress memory
  const CONTINUE_BAND_MIN = 40 * 60;
  const CONTINUE_BAND_MAX = 80 * 60;
  const CONTINUE_PCT_DEFAULT = 0.9;
  const CONTINUE_PCT_BAND = 0.95;
  function continueFinished(pos, dur) {
    const p = Number(pos) || 0;
    const d = Number(dur) || 0;
    if (p <= 0 || d <= 0) return false;
    const pct = (d >= CONTINUE_BAND_MIN && d <= CONTINUE_BAND_MAX) ? CONTINUE_PCT_BAND : CONTINUE_PCT_DEFAULT;
    return (p / d) >= pct;
  }
  function pruneFinishedResume() {
    let changed = false;
    Object.keys(resumeMap).forEach((key) => {
      const r = resumeMap[key];
      if (!r) return;
      if (continueFinished(r.position, r.duration)) { delete resumeMap[key]; changed = true; }
    });
    if (changed) saveResume();
  }
  function maybeSaveProgress() {
    const now = Date.now();
    if (now - P.lastSave < 1000) return;
    saveProgress(false);
  }
  function saveProgress(force) {
    if (!P.file || mediaIsGif(P.file) || !P.duration || P.duration <= 0) return;
    if (force ? false : !(P.time > 5)) return;
    if (P.time <= 5) return;
    if (continueFinished(P.time, P.duration)) {
      if (resumeMap[P.file.path]) { delete resumeMap[P.file.path]; saveResume(); }
      return;
    }
    if (!force && Date.now() - P.lastSave < 900) return;
    P.lastSave = Date.now();
    resumeMap[P.file.path] = {
      path: P.file.path, name: P.file.name, position: P.time, duration: P.duration, updated: Date.now(),
    };
    saveResume();
  }
  // ---------------------------------------------------------------- player popups and actions
  const CHECK = '<svg class="mi-check"><use href="#i-check"/></svg>';
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 3, 4];
  let osdTimer = null;
  let osdOutTimer = 0;
  function hideOsd() {
    const node = $('#pOsd');
    if (!node || node.hidden) return;
    node.classList.add('is-out');
    clearTimeout(osdOutTimer);
    osdOutTimer = setTimeout(() => {
      node.hidden = true;
      node.classList.remove('is-out');
      osdOutTimer = 0;
    }, 170);
  }
  function osd(text) {
    const node = $('#pOsd');
    node.textContent = text;
    clearTimeout(osdOutTimer);
    node.classList.remove('is-out');
    node.hidden = false;
    clearTimeout(osdTimer);
    osdTimer = setTimeout(hideOsd, 1200);
  }
  let playerOsdIconTimer = 0;
  function showPlayerOsdIcon(symbol) {
    const node = $('#pOsdIcon');
    if (!node) return;
    const use = node.querySelector('use');
    if (use) use.setAttribute('href', '#' + symbol);
    clearTimeout(playerOsdIconTimer);
    node.classList.add('is-on');
    playerOsdIconTimer = setTimeout(() => {
      node.classList.remove('is-on');
      playerOsdIconTimer = 0;
    }, 570);
  }
  let playerSpinnerTimer = 0;
  let playerSpinnerClock = 0;
  let playerSpinnerStartedAt = 0;
  function showPlayerBlack() {
    const fade = $('#playerFade');
    if (!fade) return;
    fade.classList.add('is-black');
  }
  function revealPlayerFrame() {
    const fade = $('#playerFade');
    if (!fade || !fade.classList.contains('is-black')) return;
    requestAnimationFrame(() => fade.classList.remove('is-black'));
  }
  function resetPlayerSpinnerModes() {
    clearInterval(playerSpinnerClock);
    playerSpinnerClock = 0;
    playerSpinnerStartedAt = 0;
    const node = $('#pSpinner');
    if (node) {
      node.classList.remove('is-buffer');
      node.removeAttribute('aria-valuenow');
    }
    const pct = $('#pSpinnerPct');
    if (pct) pct.hidden = true;
    const tm = $('#pSpinnerTime');
    if (tm) { tm.hidden = true; tm.textContent = ''; }
    const arc = node && node.querySelector('.p-spinner-arc');
    if (arc) { arc.style.strokeDasharray = ''; arc.style.strokeDashoffset = ''; }
  }
  function startPlayerSpinnerClock() {
    const tm = $('#pSpinnerTime');
    if (!tm) return;
    if (!playerSpinnerStartedAt) playerSpinnerStartedAt = Date.now();
    const tick = () => {
      if (!playerSpinnerStartedAt) return;
      const sec = Math.max(0, Math.floor((Date.now() - playerSpinnerStartedAt) / 1000));
      tm.textContent = t('sec_short', { n: sec });
      tm.hidden = false;
    };
    tick();
    if (!playerSpinnerClock) playerSpinnerClock = setInterval(tick, 250);
  }
  function updatePlayerSpinnerBuffer(pct) {
    const node = $('#pSpinner');
    if (!node) return;
    const p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    const pe = $('#pSpinnerPct');
    if (pe) { pe.textContent = p + '%'; pe.hidden = false; }
    const arc = node.querySelector('.p-spinner-arc');
    if (arc) {
      const len = 169.65;
      arc.style.strokeDasharray = String(len);
      arc.style.strokeDashoffset = String(len * (1 - p / 100));
    }
    node.setAttribute('aria-valuenow', String(p));
    node.setAttribute('aria-valuetext', p + '%');
  }
  function showPlayerSpinner(label, delay = 0, opts = {}) {
    const node = $('#pSpinner');
    if (!node) return;
    const text = String(label || '');
    const bufferMode = !!opts.buffer;
    const useTimer = !!opts.timer && !bufferMode;
    if (opts.restartTimer) playerSpinnerStartedAt = 0;
    clearTimeout(playerSpinnerTimer);
    const show = () => {
      const tx = $('#pSpinnerText');
      if (tx) { tx.textContent = text; tx.hidden = !text; }
      node.classList.toggle('is-buffer', bufferMode);
      if (bufferMode) {
        clearInterval(playerSpinnerClock);
        playerSpinnerClock = 0;
        playerSpinnerStartedAt = 0;
        const tm = $('#pSpinnerTime');
        if (tm) { tm.hidden = true; tm.textContent = ''; }
        node.setAttribute('aria-label', t('about_downloading'));
        updatePlayerSpinnerBuffer(P.buffer || 0);
      } else {
        const pe = $('#pSpinnerPct');
        if (pe) pe.hidden = true;
        node.removeAttribute('aria-valuenow');
        const arc = node.querySelector('.p-spinner-arc');
        if (arc) { arc.style.strokeDasharray = ''; arc.style.strokeDashoffset = ''; }
        const aria = text || t('url_opening');
        node.setAttribute('aria-label', aria);
        node.setAttribute('aria-valuetext', aria);
        if (useTimer) startPlayerSpinnerClock();
        else {
          clearInterval(playerSpinnerClock);
          playerSpinnerClock = 0;
          playerSpinnerStartedAt = 0;
          const tm = $('#pSpinnerTime');
          if (tm) { tm.hidden = true; tm.textContent = ''; }
        }
      }
      node.classList.remove('is-out');
      node.hidden = false;
    };
    if (delay > 0) playerSpinnerTimer = setTimeout(show, delay);
    else show();
  }
  function hidePlayerSpinner(immediate = true) {
    clearTimeout(playerSpinnerTimer);
    clearInterval(playerSpinnerClock);
    playerSpinnerClock = 0;
    playerSpinnerStartedAt = 0;
    const node = $('#pSpinner');
    if (!node) return;
    const tm = $('#pSpinnerTime');
    if (tm) { tm.hidden = true; tm.textContent = ''; }
    if (immediate) { node.hidden = true; node.classList.remove('is-out'); resetPlayerSpinnerModes(); return; }
    node.classList.add('is-out');
    playerSpinnerTimer = setTimeout(() => { node.hidden = true; node.classList.remove('is-out'); resetPlayerSpinnerModes(); }, 170);
  }
  function anyOverlayOpen() {
    return !$('#queuePanel').hidden || !$('#tracksPop').hidden || !$('#speedMenu').hidden || !$('#ccMenu').hidden || !$('#moreMenu').hidden || !$('#ctxMenu').hidden || !$('#qItemMenu').hidden || !$('#snapMenu').hidden || !$('#qualityPop').hidden || $('#modalRoot').children.length > 0;
  }
  function playerIdleAllowed() {
    return P.active && !P.paused && !P.loading && !P.seeking && !anyOverlayOpen();
  }
  function wakeUi() {
    const pv = $('#playerView');
    pv.classList.remove('ui-idle');
    clearTimeout(P.idleTimer);
    P.idleTimer = null;
    if (!playerIdleAllowed()) return;
    armIdle(650);
  }
  // Hides the player chrome once idle, but never in the middle of an edge resize: the
  // countdown pauses while the window is dragged, then finishes once the resize settles.
  function armIdle(delay) {
    clearTimeout(P.idleTimer);
    P.idleTimer = setTimeout(() => {
      P.idleTimer = null;
      if (!playerIdleAllowed()) return;
      const quiet = Math.round(resizeQuietUntil - performance.now());
      if (quiet > 0) { armIdle(quiet + 40); return; }
      $('#playerView').classList.add('ui-idle');
    }, delay);
  }
  function syncIdleAfterModeChange() {
    const pv = $('#playerView');
    clearTimeout(P.idleTimer);
    P.idleTimer = null;
    if (playerIdleAllowed()) pv.classList.add('ui-idle');
    else pv.classList.remove('ui-idle');
  }
  function scheduleIdle() { wakeUi(); }
  function openPopoverNode(n) {
    if (!n) return;
    if (n._closeTimer) { clearTimeout(n._closeTimer); n._closeTimer = null; }
    n.classList.remove('is-closing');
    n.hidden = false;
  }
  function closePopoverNode(n, instant) {
    if (!n) return;
    if (n._closeTimer) { clearTimeout(n._closeTimer); n._closeTimer = null; }
    if (n.hidden) { n.classList.remove('is-closing'); return; }
    if (instant) { n.classList.remove('is-closing'); n.hidden = true; return; }
    n.classList.add('is-closing');
    n._closeTimer = setTimeout(() => {
      n.classList.remove('is-closing');
      n.hidden = true;
      n._closeTimer = null;
    }, 140);
  }
  function closePopovers(exceptId) {
    ['tracksPop', 'speedMenu', 'ccMenu', 'moreMenu', 'ctxMenu', 'qItemMenu', 'snapMenu', 'qualityPop'].forEach((id) => {
      if (id !== exceptId) { const n = document.getElementById(id); if (n) closePopoverNode(n); }
    });
  }
  function uiK() { return uiScale() / 100; }
  function layoutView() {
    const k = uiK();
    return { w: window.innerWidth / k, h: window.innerHeight / k };
  }
  function placePop(node, anchor) {
    if (!anchor) return;
    const k = uiK();
    const r = anchor.getBoundingClientRect();
    const view = layoutView();
    const w = node.offsetWidth, h = node.offsetHeight;
    const ar = { left: r.left / k, right: r.right / k, top: r.top / k, bottom: r.bottom / k };
    const rtl = document.documentElement.dir === 'rtl';
    let left = rtl ? ar.left : ar.right - w;
    if (left < 10) left = 10;
    if (left + w > view.w - 10) left = Math.max(10, view.w - w - 10);
    let top = ar.top - h - 12;
    if (top < 10) top = Math.min(ar.bottom + 10, view.h - h - 10);
    if (top + h > view.h - 10) top = Math.max(10, view.h - h - 10);
    node.style.left = Math.max(10, left) + 'px';
    node.style.right = 'auto';
    node.style.top = Math.max(10, top) + 'px';
  }
  function repositionOpenPopovers() {
    ['tracksPop', 'speedMenu', 'ccMenu', 'moreMenu', 'snapMenu', 'qualityPop'].forEach((id) => {
      const node = document.getElementById(id);
      if (!node || node.hidden) return;
      if (id === 'tracksPop') return;
      const anchor = node._anchor || (node.dataset.anchorId ? document.getElementById(node.dataset.anchorId) : null);
      if (anchor && anchor.isConnected) placePop(node, anchor);
    });
  }
  let qualityPopMode = 'menu';
  let qualityPopOrigin = 'gear';
  let qualityPopProbeKey = '';
  let qualityPopProbeState = 'idle';
  function loadQualityPopHeights(url, key) {
    if (qualityPopProbeState !== 'idle') return;
    qualityPopProbeState = 'loading';
    getYtQualities(url).then(() => {
      if (!P.file || youtubeVideoKey(P.file.path) !== key) return;
      qualityPopProbeState = 'idle';
      const nd = $('#qualityPop');
      if (nd && !nd.hidden && qualityPopMode === 'quality') renderQualityPopover();
    }).catch(() => {
      if (!P.file || youtubeVideoKey(P.file.path) !== key) return;
      qualityPopProbeState = 'error';
      const nd = $('#qualityPop');
      if (nd && !nd.hidden && qualityPopMode === 'quality') renderQualityPopover();
    });
  }
  function renderQualityPopover() {
    const node = $('#qualityPop');
    if (!node) return;
    const cur = normalizeUrlQuality(P.file && P.file.quality ? P.file.quality : settings.urlQuality);
    let html = '';
    if (qualityPopMode === 'quality') {
      const head = qualityPopOrigin === 'gear'
        ? `<button class="qg-back" type="button" data-qact="back" aria-label="${escAttr(t('back'))}">‹</button>`
        : '';
      const ytNow = !!(P.file && mediaIsYouTube(P.file));
      const heights = ytNow ? ytQualityCacheGet(P.file.path) : null;
      if (ytNow && !heights) {
        const key = youtubeVideoKey(P.file.path);
        if (qualityPopProbeKey !== key) { qualityPopProbeKey = key; qualityPopProbeState = 'idle'; }
        if (qualityPopProbeState === 'idle') loadQualityPopHeights(P.file.path, key);
        if (qualityPopProbeState === 'error') {
          html = `<div class="qg-head">${head}<span>${esc(t('compress_quality'))}</span></div><div class="qg-msg qg-err">${esc(t('quality_probe_failed'))}</div>`;
        } else {
          html = `<div class="qg-head">${head}<span>${esc(t('compress_quality'))}</span></div><div class="qg-msg"><span class="url-qspin" aria-hidden="true"></span></div>`;
        }
      } else {
        const values = heights ? qualityValuesForHeights(heights) : [normalizeUrlQuality(settings.urlQuality), 'audio'];
        let rows = '';
        values.forEach((v) => {
          if (v === 'audio') rows += '<div class="qg-sep"></div>';
          const on = v === cur;
          rows += `<button class="qg-row${on ? ' is-on' : ''}" type="button" data-qact="pick" data-qval="${v}"><span class="qg-opt">${urlQualityHtml(v)}</span>${on ? '<svg class="mi-check"><use href="#i-check"/></svg>' : ''}</button>`;
        });
        html = `<div class="qg-head">${head}<span>${esc(t('compress_quality'))}</span></div>${rows}`;
      }
    } else {
      html = `<button class="qg-row" type="button" data-qact="quality"><svg class="ic qg-ic"><use href="#i-quality"/></svg><span>${esc(t('compress_quality'))}</span><span class="qg-val">${urlQualityHtml(cur)}</span><span class="qg-chev">›</span></button><div class="qg-sep"></div><button class="qg-row" type="button" data-qact="settings"><svg class="ic qg-ic"><use href="#i-gear"/></svg><span>${esc(t('settings'))}</span></button>`;
    }
    node.innerHTML = html;
    node.classList.toggle('qlist', qualityPopMode === 'quality');
    const anchor = node._anchor;
    if (!node.hidden && anchor && anchor.isConnected) placePop(node, anchor);
  }
  function toggleQualityPopover(anchor) {
    const node = $('#qualityPop');
    if (!node || !anchor) return;
    if (!node.hidden && !node.classList.contains('is-closing') && node._anchor === anchor) { closePopoverNode(node); wakeUi(); return; }
    closePopovers('qualityPop');
    qualityPopMode = 'menu';
    qualityPopOrigin = 'gear';
    if (qualityPopProbeState === 'error') qualityPopProbeState = 'idle';
    node._anchor = anchor;
    node.dataset.anchorId = anchor.id || '';
    renderQualityPopover();
    openPopoverNode(node);
    placePop(node, anchor);
    wakeUi();
  }
  function openQualityPopoverAt(x, y) {
    const node = $('#qualityPop');
    if (!node) return;
    closePopovers('qualityPop');
    qualityPopMode = 'quality';
    qualityPopOrigin = 'ctx';
    if (qualityPopProbeState === 'error') qualityPopProbeState = 'idle';
    node._anchor = null;
    delete node.dataset.anchorId;
    renderQualityPopover();
    openPopoverNode(node);
    const k = uiK(), view = layoutView();
    node.style.right = 'auto';
    node.style.left = Math.max(8, Math.min(x / k, view.w - node.offsetWidth - 8)) + 'px';
    node.style.top = Math.max(8, Math.min(y / k, view.h - node.offsetHeight - 8)) + 'px';
    wakeUi();
  }
  function handleQualityPopAction(act, val) {
    if (act === 'quality') { qualityPopMode = 'quality'; renderQualityPopover(); wakeUi(); return; }
    if (act === 'back') { qualityPopMode = 'menu'; renderQualityPopover(); wakeUi(); return; }
    if (act === 'settings') { closePopovers(); openSettings('general'); return; }
    if (act === 'pick') { closePopovers(); changeUrlQuality(val); }
  }
  function togglePopover(id, anchor, renderFn) {
    const node = document.getElementById(id);
    if (!node.hidden && !node.classList.contains('is-closing')) { closePopoverNode(node); wakeUi(); return; }
    closePopovers(id);
    renderFn();
    openPopoverNode(node);
    if (id === 'tracksPop') { node.style.left = ''; node.style.top = ''; }
    else { node._anchor = anchor; if (anchor && anchor.id) node.dataset.anchorId = anchor.id; placePop(node, anchor); }
    wakeUi();
  }
  function renderSpeedMenu() {
    $('#speedMenu').innerHTML = SPEEDS.map((s) => `<button class="menu-item ${Math.abs((P.speed || 1) - s) < 0.001 ? 'is-on' : ''}" data-act="set-speed" data-val="${s}"><span>${fmtSpeed(s)}</span>${CHECK}</button>`).join('');
  }
  function fmtDelay(d) { const v = Number(d) || 0; return (v >= 0 ? '+' : '−') + t('sec_short', { n: Math.abs(v).toFixed(1) }); }
  function updateSubDelayUI(d) {
    const mid = document.querySelector('#ccMenu .sp-mid span');
    if (mid) mid.textContent = fmtDelay(d);
    const valNode = document.getElementById('trkDelayVal');
    if (valNode) valNode.textContent = fmtDelayPlain(d);
  }
  function applySubDelayValue(d, persist) {
    const val = Math.max(-30, Math.min(30, Math.round((Number(d) || 0) * 10) / 10));
    subStyle.delay = val;
    if (persist) persistSubDelay();
    applySubStyle();
    updateSubDelayUI(val);
    return val;
  }
  function syncSubDelayForCurrent() {
    if (!P.file) { subStyle.delay = 0; updateSubDelayUI(0); return 0; }
    const d = loadSubDelayForCurrent();
    applySubStyle();
    updateSubDelayUI(d);
    return d;
  }
  function subStyleSubset(patch) {
    Object.assign(subStyle, patch);
    saveSubStyle();
    applySubStyle();
  }
  let subPreviewDrag = null;
  function bindPreviewDrag() {
    const preview = document.querySelector('#ccMenu .sp-preview');
    if (!preview) return;
    preview.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const rect = preview.getBoundingClientRect();
      subPreviewDrag = { id: e.pointerId, startY: e.clientY, startLift: Number(subStyle.lift) || 0, h: rect.height || 92, moved: false };
      try { preview.setPointerCapture(e.pointerId); } catch {}
    });
    preview.addEventListener('pointermove', (e) => {
      const drag = subPreviewDrag;
      if (!drag || e.pointerId !== drag.id) return;
      const dy = drag.startY - e.clientY;
      if (!drag.moved && Math.abs(dy) < 4) return;
      drag.moved = true;
      const delta = (dy / Math.max(48, drag.h)) * 70;
      const next = Math.max(0, Math.min(70, Math.round((drag.startLift + delta) / 2) * 2));
      if (next === subStyle.lift) return;
      subStyle.lift = next;
      subStyle.preset = null;
      applySubStyle();
      const range = document.querySelector('#ccMenu input[data-sub="lift"]');
      if (range) {
        range.value = String(next);
        const wrap = range.closest('.sp-slider');
        const val = wrap && wrap.querySelector('.sp-val');
        if (val) val.textContent = next + ' %';
      }
    });
    const endDrag = (e) => {
      const drag = subPreviewDrag;
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      subPreviewDrag = null;
      if (drag.moved) {
        saveSubStyle();
        osd(t('sub_position') + ': ' + subStyle.lift + ' %');
      }
    };
    preview.addEventListener('pointerup', endDrag);
    preview.addEventListener('pointercancel', endDrag);
  }
  function isYtSubTrack(tr) {
    if (!tr || !tr.external) return false;
    if (Array.isArray(P.ytSubPaths) && P.ytSubPaths.length && P.ytSubPaths.includes(tr.externalFilename)) return true;
    return !!(P.ytSubLang && tr.lang === P.ytSubLang && P.ytSubTitle && tr.title === P.ytSubTitle);
  }
  function ytSubLabel(sub) {
    return sub.lang.includes('-') ? (sub.name || sub.lang) : (langLabel(sub.lang) || sub.name || sub.lang);
  }
  function renderCCMenu() {
    const ytActive = mediaIsYouTube(P.file) && P.ytSubActive ? P.ytSubActive : '';
    const isYtLoaded = isYtSubTrack;
    const subs = P.tracks.filter((tr) => tr.type === 'sub' && !isYtLoaded(tr));
    const selSub = P.tracks.find((tr) => tr.type === 'sub' && (P.sid === tr.id || (!P.sid && tr.selected)));
    const activeSub = ccOn() ? selSub : null;
    const isImage = !!(selSub && /(pgs|dvd_sub|dvb_sub|hdmv|vobsub)/i.test(selSub.codec || ''));
    const isAss = !!(selSub && /(ass|ssa)/i.test(selSub.codec || ''));
    let chipText = t('off');
    if (activeSub) {
      const lang = langLabel(activeSub.lang) || trackLabel('sub', activeSub, subs.indexOf(activeSub));
      const codec = codecLabel(activeSub.codec);
      chipText = [lang, codec].filter(Boolean).join(' · ');
    }
    const tracksHtml = subs.map((tr, i) => {
      const on = ccOn() && (P.sid === tr.id || (!P.sid && tr.selected));
      const meta = [codecLabel(tr.codec), tr.external ? t('sub_external') : ''].filter(Boolean).join(' · ');
      const metaLock = /(pgs|dvd_sub|dvb_sub|hdmv|vobsub)/i.test(tr.codec || '') ? ' · ' + t('sub_style_locked') : '';
      return `<button class="sp-track ${on ? 'is-sel' : ''}" data-act="cc-pick" data-id="${tr.id}"><span class="sp-radio"></span><span class="sp-tname">${esc(trackLabel('sub', tr, i))}</span><span class="sp-tmeta">${esc(meta + metaLock)}</span></button>`;
    }).join('');
    const ytSubs = mediaIsYouTube(P.file) && Array.isArray(P.ytSubs) ? P.ytSubs : [];
    const ytHtml = ytSubs.length ? `<section class="sp-sec"><h3>YouTube</h3><div class="sp-tracks">${ytSubs.map((sub) => {
      const key = (sub.auto ? 'a:' : 'm:') + sub.lang;
      const on = ccOn() && ytActive === key;
      const busy = P.ytSubPending === key;
      const nm = ytSubLabel(sub);
      const meta = [sub.auto ? t('sub_auto_badge') : '', busy ? '…' : ''].filter(Boolean).join(' ');
      return `<button class="sp-track ${on ? 'is-sel' : ''}" data-act="cc-yt" data-lang="${escAttr(sub.lang)}" data-auto="${sub.auto ? '1' : '0'}"${busy ? ' disabled' : ''}><span class="sp-radio"></span><span class="sp-tname">${esc(nm)}</span><span class="sp-tmeta">${esc(meta)}</span></button>`;
    }).join('')}</div></section>` : '';
    const html = `<div class="sp-wrap">
      <header class="sp-head"><div class="sp-title">${esc(t('subtitles'))}</div><button class="sp-x" data-act="cc-close" aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="sp-scroll">
        <section class="sp-sec"><h3>${esc(t('sub_track'))}</h3><div class="sp-tracks">
          <button class="sp-track ${!ccOn() ? 'is-sel' : ''}" data-act="cc-off"><span class="sp-radio"></span><span class="sp-tname">${esc(t('off'))}</span>${!ccOn() ? '<svg class="ic sp-tcheck" aria-hidden="true"><use href="#i-check"/></svg>' : ''}</button>
          ${tracksHtml}
          <button class="sp-load" data-act="cc-add"><span class="sp-plus">+</span><span>${esc(t('load_subtitle'))}...</span></button>
        </div>${(isImage || isAss) ? `<div class="sp-note">${esc(t(isImage ? 'sub_locked_image' : 'sub_locked_ass'))}</div>` : ''}</section>
        ${ytHtml}
      </div>
      <footer class="sp-foot"><button class="sp-fbtn primary" data-act="cc-style"><svg class="ic" aria-hidden="true"><use href="#i-sliders"/></svg><span>${esc(t('subs_customize'))}</span></button></footer>
    </div>`;
    const menu = $('#ccMenu');
    menu.classList.add('cc-compact');
    menu.innerHTML = html;
    initSegIndicators(menu);
  }
    function renderTracksPop() {
    const ytSubs = mediaIsYouTube(P.file) && Array.isArray(P.ytSubs) ? P.ytSubs : [];
    const subList = P.tracks.filter((tr) => tr.type === 'sub' && !(ytSubs.length && isYtSubTrack(tr)));
    const audioList = P.tracks.filter((tr) => tr.type === 'audio');
    const videoList = P.tracks.filter((tr) => tr.type === 'video');
    const fname = P.file ? P.file.name : '';
    const subOff = !ccOn();
    const selAudioId = P.aid !== null && P.aid !== undefined ? P.aid : ((audioList.find((tr) => tr.selected) || {}).id ?? null);
    const selVideoId = P.vid !== null && P.vid !== undefined ? P.vid : ((videoList.find((tr) => tr.selected) || {}).id ?? null);
    const row = (kind, id, primary, secondary, on) => `<button class="trow${on ? ' sel' : ''}" type="button" role="radio" aria-checked="${on ? 'true' : 'false'}" data-act="track" data-kind="${kind}" data-id="${id}"><div class="tx"><div class="p">${esc(primary)}</div><div class="s">${esc(secondary)}</div></div><span class="ck" aria-hidden="true"><svg class="ic"><use href="#i-check"/></svg></span></button>`;
    const ytSubRows = ytSubs.map((sub) => {
      const key = (sub.auto ? 'a:' : 'm:') + sub.lang;
      const on = ccOn() && P.ytSubActive === key;
      const busy = P.ytSubPending === key;
      const meta = [sub.auto ? t('sub_auto_badge') : '', busy ? '\u2026' : ''].filter(Boolean).join(' ');
      return `<button class="trow${on ? ' sel' : ''}" type="button" role="radio" aria-checked="${on ? 'true' : 'false'}" data-act="yt-sub" data-lang="${escAttr(sub.lang)}" data-auto="${sub.auto ? '1' : '0'}"${busy ? ' disabled' : ''}><div class="tx"><div class="p">${esc(ytSubLabel(sub))}</div><div class="s">${esc(meta)}</div></div><span class="ck" aria-hidden="true"><svg class="ic"><use href="#i-check"/></svg></span></button>`;
    });
    const subRows = [row('sub', 'no', t('off'), t('subtitles_hidden'), subOff)]
      .concat(subList.map((tr, i) => row('sub', tr.id, trackName('sub', tr, i), trackMeta('sub', tr), ccOn() && (P.sid === tr.id || (!P.sid && tr.selected)))))
      .concat(ytSubRows);
    const ytAudio = mediaIsYouTube(P.file) && Array.isArray(P.ytAudioTracks) ? P.ytAudioTracks : [];
    const ytAudioRows = ytAudio.map((tr) => {
      const on = tr.lang === P.ytAudioLang;
      return `<button class="trow${on ? ' sel' : ''}" type="button" role="radio" aria-checked="${on ? 'true' : 'false'}" data-act="yt-audio" data-lang="${escAttr(tr.lang)}"${P.ytAudioBusy ? ' disabled' : ''}><div class="tx"><div class="p">${esc(ytAudioLabel(tr))}</div><div class="s">${esc(ytAudioMeta(tr))}</div></div><span class="ck" aria-hidden="true"><svg class="ic"><use href="#i-check"/></svg></span></button>`;
    });
    const audioRows = ytAudioRows.length
      ? ytAudioRows
      : audioList.length
      ? audioList.map((tr, i) => row('audio', tr.id, trackName('audio', tr, i), trackMeta('audio', tr), selAudioId === tr.id))
      : [`<div class="track-empty">${esc(t('none'))}</div>`];
    const videoRows = videoList.map((tr, i) => row('video', tr.id, trackName('video', tr, i), trackMeta('video', tr), selVideoId === tr.id))
      .concat([row('video', 'no', t('off_audio_only'), t('background_playback'), selVideoId === null)]);
    $('#tracksPop').innerHTML = `<div class="drawer-head tracks-head">
        <h2>${esc(t('tracks'))}</h2>
        <div class="fname">${esc(fname)}</div>
        <button class="bare-btn" type="button" data-act="tracks-close" aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button>
      </div>
      <div class="cols">
        <section class="col" role="radiogroup" aria-label="${escAttr(t('aria_sub_tracks'))}">
          <div class="col-head"><span class="lbl">${esc(t('tracks_sub'))}</span><span class="tcount">${subRows.length}</span></div>
          <div class="rows">${subRows.join('')}</div>
          <button class="loadbtn" type="button" data-act="cc-add"><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg><span>${esc(t('load_subtitle'))}</span></button>
          <button class="loadbtn sub-style-btn" type="button" data-act="tracks-style"><svg class="ic" aria-hidden="true"><use href="#i-sliders"/></svg><span>${esc(t('subs_customize'))}</span></button>
        </section>
        <section class="col" role="radiogroup" aria-label="${escAttr(t('aria_audio_tracks'))}">
          <div class="col-head"><span class="lbl">${esc(t('tracks_audio'))}</span><span class="tcount">${ytAudioRows.length || audioList.length}</span></div>
          <div class="rows">${audioRows.join('')}</div>
        </section>
        <section class="col" role="radiogroup" aria-label="${escAttr(t('aria_video_tracks'))}">
          <div class="col-head"><span class="lbl">${esc(t('tracks_video'))}</span><span class="tcount">${videoRows.length}</span></div>
          <div class="rows">${videoRows.join('')}</div>
        </section>
      </div>`;
  }
  function renderMoreMenu() {
    const loopOn = P.loop !== 'off';
    $('#moreMenu').innerHTML = `
      <button class="menu-item" data-act="more-mini"><svg class="mi-ic"><use href="#i-mini"/></svg><span>${esc(t('mini_player'))}</span></button>
      <button class="menu-item" data-act="more-loop"><svg class="mi-ic"><use href="#i-loop"/></svg><span>${esc(t('loop'))}</span>${loopOn ? '<svg class="mi-check"><use href="#i-check"/></svg>' : ''}</button>
      <button class="menu-item" data-act="more-info"><svg class="mi-ic"><use href="#i-info"/></svg><span>${esc(t('media_info'))}</span></button>
      <div class="menu-sep"></div>
      <button class="menu-item" data-act="more-tools"><svg class="mi-ic"><use href="#i-sliders"/></svg><span>${esc(t('extras_menu'))}</span></button>
      <button class="menu-item" data-act="more-settings"><svg class="mi-ic"><use href="#i-gear"/></svg><span>${esc(t('settings'))}</span></button>`;
  }
  let ctxMenuPoint = { x: 0, y: 0 };
  function showContextMenu(x, y) {
    closePopovers('ctxMenu');
    ctxMenuPoint = { x, y };
    const node = $('#ctxMenu');
    const k = uiK();
    const view = layoutView();
    const loopOn = P.loop !== 'off';
    const pausedNow = P.paused || P.ended;
    const audioNow = mediaIsAudio(P.file);
    const remoteNow = mediaIsRemote(P.file);
    const ytNow = mediaIsYouTube(P.file);
    const gifNow = !audioNow && mediaIsGif(P.file);
    const qLabel = urlQualityShortLabel((P.file && P.file.quality) || settings.urlQuality);
    const canRecord = !!P.file && !audioNow && !gifNow && (!remoteNow || !!P.recording);
    const canFrame = !!P.file && !audioNow;
    const mi = (icon, label, act, cls = '', key = '', disabled = false) => `<button class="menu-item${disabled ? ' is-disabled' : ''}" type="button" data-act="${act}" ${disabled ? 'disabled aria-disabled="true"' : ''}><svg class="mi-ic${cls ? ' ' + cls : ''}"><use href="#${icon}"/></svg><span>${esc(label)}</span>${key ? `<span class="mi-key">${esc(key)}</span>` : ''}</button>`;
    node.innerHTML = `
      ${mi(pausedNow ? 'i-play' : 'i-pause', pausedNow ? t('play') : t('pause'), 'ctx-play', '', 'Space')}
      ${mi('i-prev', t('previous'), 'ctx-prev', '', 'Shift + P', !canStepQueue(-1))}
      ${mi('i-next', t('next'), 'ctx-next', '', 'Shift + N', !canStepQueue(1))}
      <div class="menu-sep"></div>
      ${mi(P.recording ? 'i-stop' : 'i-record', P.recording ? t('record_stop') : t('record_start'), 'ctx-record', 'rec', '', !canRecord)}
      ${mi(P.isFs ? 'i-fs-exit' : 'i-fullscreen', P.isFs ? t('restore_window') : t('fullscreen'), 'ctx-fs', '', 'F')}
      ${mi('i-spot-in', t('original_size'), 'ctx-orig', '', '', audioNow)}
      <div class="menu-sep"></div>
      ${mi('i-volume', t('tracks'), 'ctx-tracks', '', 'T')}
      ${mi('i-cc', t('subtitles'), 'ctx-cc', '', 'C', audioNow || gifNow)}
      ${mi('i-sliders', t('extras_menu'), 'ctx-tools')}
      ${ytNow ? `<button class="menu-item" type="button" data-act="ctx-quality"><svg class="mi-ic"><use href="#i-quality"/></svg><span>${esc(t('compress_quality') + ': ' + qLabel)}</span></button>` : ''}
      ${mi('i-gear', t('settings'), 'ctx-settings')}
      <div class="menu-sep"></div>
      <button class="menu-item${loopOn ? ' is-on' : ''}" type="button" data-act="ctx-loop-toggle"><svg class="mi-ic"><use href="#i-loop"/></svg><span>${esc(t('loop'))}</span><svg class="mi-check"><use href="#i-check"/></svg><span class="mi-key">R</span></button>
      ${mi('i-copy', t('copy_frame'), 'ctx-copy', '', 'Ctrl + C', !canFrame)}
      ${mi('i-camera', t('save_frame'), 'ctx-snap', '', 'Ctrl + S', !canFrame)}
      <div class="menu-sep"></div>
      ${mi('i-mini', t('mini_player'), 'ctx-mini')}
      ${mi('i-info', t('media_info'), 'ctx-info')}
      <div class="menu-sep"></div>
      ${mi('i-open-file', t('open_file'), 'ctx-open', '', 'Ctrl + O')}
      ${mi('i-close', t('close_player'), 'ctx-leave', '', 'Esc')}`;
    node.hidden = false;
    const w = node.offsetWidth, h = node.offsetHeight;
    const rtl = document.documentElement.dir === 'rtl';
    node.style.left = Math.max(8, Math.min(rtl ? x / k - w : x / k, view.w - w - 8)) + 'px';
    node.style.right = 'auto';
    node.style.top = Math.max(8, Math.min(y / k - Math.min(h, 80), view.h - h - 8)) + 'px';
    if (parseFloat(node.style.top) < 8) node.style.top = '8px';
    openPopoverNode(node);
    wakeUi();
  }
  function stopPlayback() {
    if (!P.file) return;
    playSession++;
    invoke('mpv_stop').catch(() => {});
    P.paused = true; P.ended = true; P.time = 0;
    updatePlayIcon(); updateTimes(); updateSeek();
    osd(t('stopped'));
    wakeUi();
  }
  function togglePlay() {
    if (!P.file) return;
    if (P.failed) {
      P.failed = false;
      P.ended = false;
      const pos = Number(P.time) > 4 ? Number(P.time) : 0;
      doPlay(P.file, pos).catch(() => {});
      return;
    }
    if (P.ended) { doPlay(P.file, 0); return; }
    P.paused = !P.paused;
    updatePlayIcon();
    showPlayerOsdIcon(P.paused ? 'i-pause' : 'i-play');
    invoke('mpv_toggle_pause').catch(() => {});
    wakeUi();
    wakeMiniUi();
  }
  function skipBy(sec) {
    if (!P.file || !P.duration) return;
    const target = Math.max(0, Math.min(P.duration - 0.2, P.time + sec));
    P.time = target;
    P.seekHoldUntil = Date.now() + 320;
    updateTimes(); updateSeek();
    invoke('mpv_seek', { pos: target }).catch(() => {});
    osd(t('sec_short', { n: (sec >= 0 ? '+' : '') + Math.round(sec) }));
    wakeUi();
  }
  function setSpeed(s) {
    P.speed = s; updateSpeedUI();
    invoke('mpv_set_speed', { speed: s }).catch(() => {});
    osd(t('osd_speed', { v: fmtSpeed(s) }));
  }
  function setVolume(level) {
    const v = Math.max(0, Math.min(200, Math.round(level)));
    P.volume = v;
    updateVolumeUI();
    invoke('mpv_set_volume', { level: v }).catch(() => {});
    if (P.muted && v > 0) { P.muted = false; updateVolumeUI(); invoke('mpv_set_mute', { mute: false }).catch(() => {}); }
  }
  function stepVolume(dir) {
    const cur = Math.max(0, Math.min(200, Number(P.volume) || 0));
    const next = dir > 0 ? Math.floor(cur / 5) * 5 + 5 : Math.ceil(cur / 5) * 5 - 5;
    setVolume(next);
    osd(t('osd_volume', { v: Math.round(P.volume) }));
  }
  function toggleMuted() {
    P.muted = !P.muted;
    updateVolumeUI();
    invoke('mpv_set_mute', { mute: P.muted }).catch(() => {});
    showPlayerOsdIcon(P.muted ? 'i-mute-slash' : 'i-volume');
  }
  function setTrack(kind, track) {
    const val = (track === 'no' || track === null || track === undefined || track === 'off') ? 'no' : track;
    if (kind === 'sub') {
      if (val === 'no') P.ytSubActive = '';
      else if (P.ytSubActive) {
        const tr = P.tracks.find((x) => x.type === 'sub' && x.id === val);
        const isYt = !!(tr && tr.external && Array.isArray(P.ytSubPaths) && P.ytSubPaths.includes(tr.externalFilename));
        if (!isYt) P.ytSubActive = '';
      }
      P.sid = val === 'no' ? null : val; updateCC();
    }
    else if (kind === 'audio') P.aid = val === 'no' ? null : val;
    else if (kind === 'video') P.vid = val === 'no' ? null : val;
    P.tracks.forEach((tr) => { if (tr.type === kind) tr.selected = val !== 'no' && tr.id === val; });
    if (kind === 'sub') syncSubDelayForCurrent();
    invoke('mpv_set_track', { kind, track: val }).catch((e) => toast(esc(String(e))));
    setTimeout(refreshTracks, 260);
  }
  async function refreshTracks() {
    if (!P.active) return;
    try {
      const info = await invoke('mpv_get_info');
      if (info && Array.isArray(info['track-list'])) {
        P.tracks = normalizeTracks(info['track-list']);
        P.sid = currentTrackId(info, 'sub');
        P.aid = currentTrackId(info, 'audio');
        P.vid = currentTrackId(info, 'video');
        updateCC();
        syncSubDelayForCurrent();
        if (!$('#tracksPop').hidden) renderTracksPop();
        if (!$('#ccMenu').hidden) renderCCMenu();
      }
    } catch {}
  }
  function toggleCC() {
    if (!hasSubs()) return;
    if (ccOn()) { setTrack('sub', 'no'); osd(t('off')); }
    else { const first = P.tracks.find((tr) => tr.type === 'sub'); if (first) setTrack('sub', first.id); }
  }
  async function pickSubtitle() {
    try {
      const files = await invoke('dialog_open_subtitle');
      if (files && files.length) {
        await invoke('mpv_add_subtitle', { path: files[0], title: null, lang: null });
        osd(t('sub_added'));
        setTimeout(refreshTracks, 450);
      }
    } catch (e) { toast(esc(String(e))); }
  }
  async function pickYoutubeSubtitle(lang, auto) {
    if (!P.file || !mediaIsYouTube(P.file) || !lang) return;
    const key = (auto ? 'a:' : 'm:') + lang;
    if (P.ytSubPending) return;
    P.ytSubPending = key;
    if (!$('#ccMenu').hidden) renderCCMenu();
    if (!$('#tracksPop').hidden) renderTracksPop();
    try {
      const subUrl = P.file.path;
      const path = await fetchYtSubtitleFile(subUrl, lang, !!auto);
      if (!P.file || !mediaIsYouTube(P.file)) return;
      const meta = (P.ytSubs || []).find((sub) => sub.lang === lang && !!sub.auto === !!auto) || {};
      const title = langLabel(lang) || meta.name || lang;
      P.ytSubPath = path;
      P.ytSubLang = lang;
      P.ytSubTitle = title;
      if (!Array.isArray(P.ytSubPaths)) P.ytSubPaths = [];
      if (!P.ytSubPaths.includes(path)) P.ytSubPaths.push(path);
      P.ytSubActive = key;
      const existing = P.tracks.find((tr) => tr && tr.type === 'sub' && tr.external && tr.externalFilename === path);
      if (existing) {
        // The same subtitle file is already in the playlist: select it instead of adding a copy.
        setTrack('sub', existing.id);
      } else {
        await invoke('mpv_add_subtitle', { path, title, lang });
        osd(t('sub_added'));
      }
      setTimeout(refreshTracks, 450);
      setTimeout(refreshTracks, 900);
    } catch (e) {
      P.ytSubActive = '';
      const msg = String(e);
      toast(esc(/no subtitles|subtitle file not written/i.test(msg) ? t('sub_missing') : t('sub_failed')));
    } finally {
      P.ytSubPending = '';
      if (!$('#ccMenu').hidden) renderCCMenu();
      if (!$('#tracksPop').hidden) renderTracksPop();
    }
  }
  async function copyFrame() {
    if (!P.file) return;
    try {
      await invoke('copy_frame_to_clipboard');
      osd(t('frame_copied'));
    } catch (e) { toast(esc(String(e))); }
  }
  async function takeSnapshot() {
    if (!P.file) return;
    const stem = stemOf(P.file.name);
    try {
      const out = await invoke('mpv_snapshot', { dir: settings.snapshotDir, stem });
      if (out) showSnapshotToast(out);
    } catch (e) { toast(esc(t('snap_failed') + ': ' + String(e))); }
  }
  function showSavedFileToast(label, path, iconId) {
    const folder = String(path || '').replace(/[\\/][^\\/]+$/, '');
    const target = folder || path;
    const node = el('div', 'toast file-toast', `<svg class="ic t-ic"><use href="#${iconId || 'i-checkcircle'}"/></svg><span class="t-label">${esc(label)}</span><span class="t-path" title="${escAttr(path)}">${esc(target)}</span><button class="t-btn">${esc(t('open_folder_small'))}</button>`);
    const btn = node.querySelector('.t-btn');
    btn.addEventListener('click', () => { invoke('open_in_explorer', { path: target }).then(() => dismissToast(node)).catch((err) => { toast(esc(String(err))); }); });
    const root = $('#toastRoot');
    root.appendChild(node);
    pruneToasts(root);
    setTimeout(() => dismissToast(node), 5600);
  }
  function showSnapshotToast(path) { showSavedFileToast(t('snapshot_saved'), path); }
  let miOpenToken = 0;
  async function showMediaInfo(sourceItem) {
    const target = sourceItem || P.file;
    const token = ++miOpenToken;
    const state = { target, info: {}, probe: {} };
    if (target && target.path) {
      const cached = probeCacheGet(target.path, target.size);
      if (cached) state.probe = cached;
    }
    const build = (activeTab) => {
      const info = state.info || {};
      const probe = state.probe || {};
      const unk = t('unknown');
      const dur = info.duration || probe.duration || (target && target.duration) || 0;
      const w = info.width || probe.width || (target && target.width) || 0;
      const h = info.height || probe.height || (target && target.height) || 0;
      const vcodec = info['video-codec'] || probe.videoCodec || '';
      const acodec = info['audio-codec'] || probe.audioCodec || '';
      const fileName = target ? baseName(target.name || target.path) : unk;
      const title = info['media-title'] || (target ? stemOf(target.name || baseName(target.path)) : unk);
      const res = w && h ? `${w} × ${h}` : unk;
      const sizeBytes = probe.size || (target && target.size) || 0;
      const generalRows = [
        [t('mi_title'), String(title)],
        [t('mi_duration'), dur ? fmtDurationLong(dur) : unk],
        [t('mi_size'), sizeBytes ? fmtSize(sizeBytes) : unk],
        [t('mi_resolution'), res],
        [t('mi_path'), target ? target.path : unk],
      ];
      const metaRows = [];
      if (info['media-title']) metaRows.push([t('mi_title'), String(info['media-title'])]);
      if (probe.container) metaRows.push([t('mi_container'), String(probe.container)]);
      if (info.path) metaRows.push([t('mi_path'), String(info.path)]);
      let tracks = [];
      if (Array.isArray(info['track-list'])) tracks = normalizeTracks(info['track-list']);
      else if (Array.isArray(P.tracks)) tracks = P.tracks;
      const codecRows = [];
      const vTxt = [vcodec ? vcodec.toUpperCase() : '', res !== unk ? res : ''].filter(Boolean).join(' ');
      if (vTxt) codecRows.push([t('mi_video'), vTxt]);
      const audios = tracks.filter((tr) => tr.type === 'audio');
      const subs = tracks.filter((tr) => tr.type === 'sub');
      audios.forEach((tr, i) => {
        const val = [trackLabel('audio', tr, i), (tr.codec || '').toUpperCase(), tr.lang || ''].filter(Boolean).join(' ');
        codecRows.push([t('mi_audio') + ' ' + (i + 1), val]);
      });
      if (!audios.length && acodec) codecRows.push([t('mi_audio') + ' 1', acodec.toUpperCase()]);
      if (subs.length) {
        subs.forEach((tr, i) => {
          const val = [trackLabel('sub', tr, i), (tr.codec || '').toUpperCase(), tr.lang || ''].filter(Boolean).join(' ');
          codecRows.push([t('mi_subtitles') + (subs.length > 1 ? ' ' + (i + 1) : ''), val]);
        });
      } else {
        codecRows.push([t('mi_subtitles'), t('none')]);
      }
      const statRows = [
        [t('mi_bitrate'), fmtBitrate(probe.bitrate) || unk],
        [t('mi_fps'), probe.fps ? String(probe.fps) : unk],
        [t('mi_dropped'), info['frame-drop-count'] != null ? String(info['frame-drop-count']) : unk],
        [t('mi_hwdec'), info['hwdec-current'] || probe.hwdec || unk],
      ];
      const rowsHtml = (rows, emptyKey) => (rows.length
        ? rows.map(([k, v]) => `<div class="mi-row"><dt>${esc(k)}</dt><dd title="${escAttr(v)}">${esc(v)}</dd></div>`).join('')
        : `<div class="mi-empty">${esc(t(emptyKey))}</div>`);
      const panelHtml = (titleKey, rows, emptyKey) => `<section class="mi-panel"><div class="mi-panel-head">${esc(t(titleKey))}</div><dl class="mi-rows">${rowsHtml(rows, emptyKey)}</dl></section>`;
      const tabs = [
        ['general', 'mi_general', panelHtml('mi_general', generalRows)],
        ['metadata', 'mi_metadata', panelHtml('mi_metadata', metaRows, 'mi_no_metadata')],
        ['codec', 'mi_codec', panelHtml('mi_codec', codecRows)],
        ['statistics', 'mi_statistics', panelHtml('mi_statistics', statRows)],
      ];
      const copyLines = [];
      const pushGroup = (titleKey, rows) => {
        if (!rows.length) return;
        copyLines.push(t(titleKey));
        rows.forEach(([k, v]) => copyLines.push(k + ': ' + v));
        copyLines.push('');
      };
      pushGroup('mi_general', generalRows);
      pushGroup('mi_metadata', metaRows);
      pushGroup('mi_codec', codecRows);
      pushGroup('mi_statistics', statRows);
      const copyText = [fileName, '', copyLines.join('\n').trim()].join('\n').trim();
      const active = tabs.some(([id]) => id === activeTab) ? activeTab : 'general';
      const navHtml = tabs.map(([id, key]) => `<button type="button" class="mi-tab ${id === active ? 'active' : ''}" role="tab" aria-selected="${id === active ? 'true' : 'false'}" data-mi-tab="${id}">${esc(t(key))}</button>`).join('');
      const panelsHtml = tabs.map(([id, key, body]) => `<div class="mi-tabpanel" data-mi-panel="${id}" ${id === active ? '' : 'hidden'}>${body}</div>`).join('');
      const html = `<section class="mi-dlg" role="dialog" aria-modal="true" aria-labelledby="miTitle">
      <header class="mi-head">
        <div class="mi-icon"><svg class="ic"><use href="#i-info"/></svg></div>
        <div class="mi-title"><h1 id="miTitle">${esc(t('media_info'))}</h1><div class="mi-file" title="${escAttr(target ? target.path : '')}">${esc(fileName)}</div></div>
        <button class="mi-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button>
      </header>
      <nav class="mi-tabs" role="tablist" aria-label="${escAttr(t('media_info'))}">
        ${navHtml}
        <span class="mi-tab-ind" aria-hidden="true"></span>
      </nav>
      <div class="mi-content">
        ${panelsHtml}
      </div>
      <footer class="mi-foot"><span class="mi-esc"><kbd>Esc</kbd><span>${esc(t('esc_close'))}</span></span><button type="button" class="mi-copy" data-copy-details><svg class="ic"><use href="#i-copy"/></svg>${esc(t('copy_details'))}</button></footer>
    </section>`;
      return { html, copyText };
    };
    const render = (initial) => {
      const root = $('#modalRoot');
      const cur = root.querySelector('.mi-dlg');
      if (!initial && (!cur || cur._miToken !== token)) return;
      const actEl = cur ? cur.querySelector('.mi-tab.active') : null;
      const built = build(actEl ? actEl.dataset.miTab : 'general');
      infoCopyText = built.copyText;
      if (initial) {
        if (cur) return;
        openModal(built.html, 'info');
      } else {
        cur.outerHTML = built.html;
      }
      const fresh = root.querySelector('.mi-dlg');
      if (fresh) fresh._miToken = token;
      initMiTabs(root);
    };
    render(true);
    if (!sourceItem) {
      invoke('mpv_get_info').then((res) => {
        if (token !== miOpenToken) return;
        state.info = res || {};
        render(false);
      }).catch(() => {});
    }
    if (target && target.path && !isRemotePath(target.path)) {
      const targetPath = target.path;
      const targetSize = Number(target.size) || 0;
      if (!state.probe || !Object.keys(state.probe).length) {
        invoke('media_probe', { path: targetPath }).then((res) => {
          if (!res) return;
          probeCacheSet(targetPath, res, targetSize || res.size);
          if (token !== miOpenToken) return;
          state.probe = res;
          render(false);
        }).catch(() => {});
      }
    }
  }
  function updateMiTabIndicator(root) {
    const nav = (root || document).querySelector('.mi-tabs');
    if (!nav) return;
    const ind = nav.querySelector(':scope > .mi-tab-ind');
    const active = nav.querySelector('.mi-tab.active');
    if (!ind || !active) { if (ind) ind.style.opacity = '0'; return; }
    const inset = 14;
    ind.style.opacity = '1';
    ind.style.width = Math.max(0, active.offsetWidth - inset * 2) + 'px';
    ind.style.transform = `translateX(${active.offsetLeft + inset}px)`;
  }
  function initMiTabs(root) {
    const nav = (root || document).querySelector('.mi-tabs');
    if (!nav) return;
    const ind = nav.querySelector(':scope > .mi-tab-ind');
    if (!ind) return;
    ind.classList.add('no-anim');
    updateMiTabIndicator(root);
    requestAnimationFrame(() => requestAnimationFrame(() => ind.classList.remove('no-anim')));
  }
  function switchMediaInfoTab(root, tab) {
    const id = tab.dataset.miTab;
    const nav = tab.closest('.mi-tabs');
    if (!nav || tab.classList.contains('active')) return;
    const content = root.querySelector('.mi-content');
    const k = uiK() || 1;
    const from = content ? content.getBoundingClientRect().height / k : 0;
    $$('[data-mi-tab]', root).forEach((b) => {
      const on = b.dataset.miTab === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('[data-mi-panel]', root).forEach((p) => {
      const on = p.dataset.miPanel === id;
      p.hidden = !on;
      p.classList.toggle('is-in', on);
    });
    updateMiTabIndicator(root);
    if (!content) return;
    content.style.height = '';
    const to = content.getBoundingClientRect().height / k;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearTimeout(content._miHeightTimer);
    content.classList.remove('is-anim');
    if (reduce || Math.abs(to - from) < 0.5) {
      content.style.height = '';
      content.style.overflowY = '';
      return;
    }
    content.style.height = from + 'px';
    content.style.overflowY = 'hidden';
    void content.offsetHeight;
    content.classList.add('is-anim');
    content.style.height = to + 'px';
    content._miHeightTimer = setTimeout(() => {
      if (!content.isConnected) return;
      content.classList.remove('is-anim');
      content.style.height = '';
      content.style.overflowY = '';
    }, 300);
  }  // ---------------------------------------------------------------- queue
  function fmtDurationLong(sec) {
    sec = Math.round(sec || 0);
    if (sec < 60) return t('sec_short', { n: sec });
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h > 0 ? t('dur_hm', { h, m }) : t('dur_m', { m });
  }
  let qSearchTimer = 0;
  let qDragRow = null;
  let qDropRow = null;
  let qPointerDrag = null;
  let qSuppressClickUntil = 0;
  let qListBound = false;
  let homeDragPath = null;
  function clearHomeCardDrag() {
    homeDragPath = null;
    $$('.is-card-dragging').forEach((n) => n.classList.remove('is-card-dragging'));
    $$('.is-card-over').forEach((n) => n.classList.remove('is-card-over'));
  }
  function syncHomeQueueBtn() {
    const btn = $('#homeQueueBtn');
    if (!btn) return;
    const panel = $('#queuePanel');
    const open = !!(panel && !panel.hidden && !panel.classList.contains('is-closing') && !panel.classList.contains('is-collapsing'));
    btn.classList.toggle('is-on', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function bindQueueList() {
    if (qListBound) return;
    const wrap = $('#qList');
    if (!wrap) return;
    qListBound = true;
    const qim = $('#qItemMenu');
    if (qim) {
      qim.addEventListener('click', (e) => {
        const act = e.target.closest('[data-act]');
        if (!act) return;
        e.stopPropagation();
        const qi = parseInt(act.dataset.idx, 10);
        const a = act.dataset.act;
        closeQueueItemMenu();
        if (!Number.isFinite(qi)) return;
        if (a === 'qmenu-play') playQueueIndex(qi);
        else if (a === 'qmenu-remove') removeQueueItem(qi);
      });
    }
    wrap.addEventListener('click', (e) => {
      if (Date.now() < qSuppressClickUntil) { e.preventDefault(); e.stopPropagation(); return; }
      const row = e.target.closest('.qrow');
      if (!row) return;
      const clickedRemove = e.target.closest('[data-qremove]');
      if (clickedRemove) { e.preventDefault(); e.stopPropagation(); removeQueueItem(parseInt(clickedRemove.dataset.qremove, 10)); return; }
      const idx = parseInt(row.dataset.qi, 10);
      if (!Number.isFinite(idx) || idx < 0) return;
      closeQueueItemMenu();
      playQueueIndex(idx);
    });
    wrap.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const row = e.target.closest('.qrow');
      if (!row) return;
      if (e.target.closest('button, input')) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return;
      if ((P.qSearch || '').trim()) return;
      const idx = parseInt(row.dataset.qi, 10);
      if (!Number.isFinite(idx) || idx < 0) return;
      const rows = $$('#qList .qrow');
      const rects = rows.map((r) => {
        const b = r.getBoundingClientRect();
        return { row: r, idx: parseInt(r.dataset.qi, 10), top: b.top, bottom: b.bottom, height: b.height };
      }).filter((r) => Number.isFinite(r.idx));
      const self = rects.find((r) => r.idx === idx);
      if (!self) return;
      const gap = parseFloat(getComputedStyle(wrap).rowGap) || 0;
      qPointerDrag = {
        idx, row, self, rects, active: false, startX: e.clientX, startY: e.clientY,
        grabOffsetY: e.clientY - self.top, step: self.height + gap, insertPos: idx,
      };
    });
    document.addEventListener('pointermove', (e) => {
      const d = qPointerDrag;
      if (!d) return;
      if (!d.active) {
        if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return;
        d.active = true;
        closeQueueItemMenu();
        P.dragSrc = d.idx; P.dropTarget = -1; P.dropAfter = false;
        qDragRow = d.row;
        d.row.classList.add('is-drag-src');
        wrap.classList.add('is-reordering');
        document.documentElement.classList.add('q-reordering');
      }
      e.preventDefault();
      const dy = e.clientY - d.startY;
      d.row.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0) scale(1.01)`;
      const centerY = e.clientY - d.grabOffsetY + d.self.height / 2;
      const others = d.rects.filter((r) => r.idx !== d.idx);
      let insertPos = others.length;
      for (let k = 0; k < others.length; k++) {
        if (centerY < others[k].top + others[k].height / 2) { insertPos = k; break; }
      }
      d.insertPos = insertPos;
      const order = others.slice();
      order.splice(insertPos, 0, d.self);
      order.forEach((r, newPos) => {
        if (r.idx === d.idx) return;
        const delta = newPos - r.idx;
        r.row.style.transform = delta ? `translate3d(0, ${(delta * d.step).toFixed(2)}px, 0)` : 'translate3d(0, 0px, 0)';
      });
    }, { passive: false });
    const endQueuePointerDrag = () => {
      const d = qPointerDrag;
      qPointerDrag = null;
      if (!d || !d.active) return;
      qSuppressClickUntil = Date.now() + 250;
      document.documentElement.classList.remove('q-reordering');
      wrap.classList.remove('is-reordering');
      const from = d.idx;
      const final = d.insertPos;
      P.dragSrc = -1; P.dropTarget = -1; P.dropAfter = false;
      if (qDragRow) qDragRow.classList.remove('is-drag-src', 'is-drop-target', 'is-drop-after');
      if (qDropRow) qDropRow.classList.remove('is-drop-target', 'is-drop-after');
      qDragRow = null; qDropRow = null;
      if (Number.isFinite(final) && final !== from) moveQueueItemTo(from, final);
      else renderQueue();
    };
    document.addEventListener('pointerup', endQueuePointerDrag);
    document.addEventListener('pointercancel', endQueuePointerDrag);
    wrap.addEventListener('dragstart', (e) => {
      const row = e.target.closest('.qrow');
      if (!row) return;
      if (e.target.closest('[data-qremove]')) { e.preventDefault(); return; }
      const idx = parseInt(row.dataset.qi, 10);
      if (!Number.isFinite(idx) || idx < 0) return;
      closeQueueItemMenu();
      P.dragSrc = idx; P.dropTarget = -1; P.dropAfter = false;
      qDragRow = row;
      if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(idx)); }
      requestAnimationFrame(() => { if (P.dragSrc === idx) row.classList.add('is-drag-src'); });
    });
    wrap.addEventListener('dragover', (e) => {
      if (P.dragSrc < 0) return;
      const row = e.target.closest('.qrow');
      if (!row) return;
      const idx = parseInt(row.dataset.qi, 10);
      if (!Number.isFinite(idx) || idx < 0) return;
      e.preventDefault();
      if (P.dragSrc === idx) return;
      const rect = row.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;
      if (P.dropTarget !== idx || P.dropAfter !== after || qDropRow !== row) {
        P.dropTarget = idx; P.dropAfter = after;
        if (qDropRow && qDropRow !== row) qDropRow.classList.remove('is-drop-target', 'is-drop-after');
        qDropRow = row;
        row.classList.add('is-drop-target');
        row.classList.toggle('is-drop-after', after);
      }
    });
    wrap.addEventListener('drop', (e) => {
      if (homeDragPath) return;
      const row = e.target.closest('.qrow');
      if (!row) return;
      const idx = parseInt(row.dataset.qi, 10);
      if (!Number.isFinite(idx) || idx < 0) return;
      e.preventDefault();
      const from = P.dragSrc, to = idx, after = P.dropAfter;
      P.dragSrc = -1; P.dropTarget = -1; P.dropAfter = false;
      qDragRow = null; qDropRow = null;
      if (from >= 0 && from !== to) reorderQueue(from, to, after);
      else renderQueue();
    });
    wrap.addEventListener('dragend', () => {
      P.dragSrc = -1; P.dropTarget = -1; P.dropAfter = false;
      if (qDragRow) qDragRow.classList.remove('is-drag-src', 'is-drop-target', 'is-drop-after');
      if (qDropRow) qDropRow.classList.remove('is-drop-target', 'is-drop-after');
      qDragRow = null; qDropRow = null;
    });
    const dropTargets = [$('#queuePanel'), $('#queuePill'), $('#homeQueueBtn')];
    dropTargets.forEach((panel) => {
      if (!panel) return;
      panel.addEventListener('dragover', (e) => {
        if (!homeDragPath) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        panel.classList.add('is-card-over');
      });
      panel.addEventListener('dragleave', (e) => {
        if (!homeDragPath) return;
        if (e.relatedTarget && panel.contains(e.relatedTarget)) return;
        panel.classList.remove('is-card-over');
      });
      panel.addEventListener('drop', (e) => {
        if (!homeDragPath) return;
        e.preventDefault();
        e.stopPropagation();
        const path = homeDragPath;
        clearHomeCardDrag();
        if (path) handleHomeMenuAction('enqueue', path);
      });
    });
  }
  function renderQueue() {
    clearTimeout(qSearchTimer); qSearchTimer = 0;
    const wrap = $('#qList');
    clearLazyNodes(wrap);
    unindexThumbNodes(wrap);
    unindexDurNodes(wrap);
    const q = P.queue;
    const query = (P.qSearch || '').trim().toLowerCase();
    const searchInput = $('#qSearch');
    if (searchInput) {
      if (searchInput.value !== (P.qSearch || '')) searchInput.value = P.qSearch || '';
      searchInput.placeholder = t('search_queue');
      searchInput.setAttribute('aria-label', t('search_queue'));
    }
    const rows = [];
    q.forEach((entry, i) => {
      if (query && !stemOf(entry.name).toLowerCase().includes(query)) return;
      rows.push({ entry, i });
    });
    const curItem = P.file && P.file.path && !q.some((e) => e && e.path === P.file.path) ? P.file : null;
    const curRow = curItem && (!query || stemOf(curItem.name).toLowerCase().includes(query)) ? curItem : null;
    if (!rows.length && !curRow) {
      wrap.innerHTML = `<div class="q-empty">${esc(t(q.length ? 'queue_no_match' : 'queue_empty'))}</div>`;
    } else {
      const libByPath = new Map();
      for (const x of library) {
        if (x && x.path && !libByPath.has(x.path)) libByPath.set(x.path, x);
      }
      let curHtml = '';
      if (curRow) {
        const ce = queueEntry(curRow);
        const ci = libByPath.get(ce.path);
        const cthumbItem = ci || ce;
        const ckey = thumbKey(ce.path, cthumbItem);
        const cthumb = cachedThumbFor(ce.path, ckey);
        const cdur = P.duration || ce.duration || (ci && ci.duration) || 0;
        curHtml = `<div class="qrow is-active is-virtual" role="option" aria-selected="true" aria-current="true" data-qi="-1" draggable="false"${lazyThumbAttr(cthumbItem)}>
          <span class="bar" aria-hidden="true"></span>
          <span class="grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
          <span class="qthumb"><svg class="ic"><use href="#i-${ce.kind === 'audio' ? 'volume' : 'play'}"/></svg><img data-thumb-path="${escAttr(ce.path)}" data-thumb-key="${escAttr(ckey)}" alt="" ${cthumb ? `src="${cthumb}"` : 'style="display:none"'}></span>
          <span class="qname"><span class="qtitle">${esc(stemOf(ce.name))}</span><span class="now">${esc(t('now'))}</span></span>
          <span class="qside"><span class="qdur" data-dur-path="${escAttr(ce.path)}">${cdur ? fmtTime(cdur) : ''}</span><button class="qremove" type="button" draggable="false" data-qremove="-1" aria-label="${escAttr(t('queue_remove'))}" title="${escAttr(t('queue_remove'))}"><svg class="ic"><use href="#i-trash"/></svg></button></span>
        </div>`;
      }
      wrap.innerHTML = curHtml + rows.map(({ entry, i }) => {
        const item = libByPath.get(entry.path);
        const thumbItem = item || entry;
        const key = thumbKey(entry.path, thumbItem);
        const thumb = cachedThumbFor(entry.path, key);
        const dur = entry.duration || (item && item.duration) || 0;
        const active = i === P.qIndex;
        return `<div class="qrow ${active ? 'is-active' : ''} ${i === P.dragSrc ? 'is-drag-src' : ''} ${i === P.dropTarget ? 'is-drop-target' + (P.dropAfter ? ' is-drop-after' : '') : ''}" role="option" aria-selected="${active ? 'true' : 'false'}"${active ? ' aria-current="true"' : ''} data-qi="${i}" draggable="false"${lazyThumbAttr(thumbItem)}>
          <span class="bar" aria-hidden="true"></span>
          <span class="grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
          <span class="qthumb"><svg class="ic"><use href="#i-${entry.kind === 'audio' ? 'volume' : 'play'}"/></svg><img data-thumb-path="${escAttr(entry.path)}" data-thumb-key="${escAttr(key)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}></span>
          <span class="qname"><span class="qtitle">${esc(stemOf(entry.name))}</span>${active ? '<span class="now">' + esc(t('now')) + '</span>' : ''}</span>
          <span class="qside"><span class="qdur" data-dur-path="${escAttr(entry.path)}">${dur ? fmtTime(dur) : ''}</span><button class="qremove" type="button" draggable="false" data-qremove="${i}" aria-label="${escAttr(t('queue_remove'))}" title="${escAttr(t('queue_remove'))}"><svg class="ic"><use href="#i-trash"/></svg></button></span>
        </div>`;
      }).join('');
      indexDurNodes(wrap);
      if (curRow) {
        const ce = queueEntry(curRow);
        const ci = libByPath.get(ce.path);
        const cdur = P.duration || ce.duration || (ci && ci.duration) || 0;
        if (!cdur) requestProbe(ce.path);
      }
      for (const e of q) {
        const item = libByPath.get(e.path);
        const dur = e.duration || (item && item.duration) || 0;
        if (!dur) requestProbe(e.path);
      }
    }
    indexThumbNodes(wrap);
    observeLazyNodes(wrap);
    updateQueueSummary();
    const loop = $('#qLoop');
    if (loop) {
      loop.classList.toggle('is-on', P.loop !== 'off');
      loop.setAttribute('aria-pressed', P.loop !== 'off' ? 'true' : 'false');
      const loopIcon = loop.querySelector('use');
      if (loopIcon) loopIcon.setAttribute('href', P.loop === 'one' ? '#i-repeat-one' : '#i-repeat');
      const loopLabel = P.loop === 'one' ? t('loop_one') : P.loop === 'all' ? t('loop_all') : t('repeat');
      loop.setAttribute('aria-label', loopLabel);
      loop.title = loopLabel;
    }
    const tbLoop = document.querySelector('#playerView .controls [data-tb-item="loop"]');
    if (tbLoop) {
      const on = P.loop !== 'off';
      tbLoop.classList.toggle('is-on', on);
      tbLoop.setAttribute('aria-pressed', on ? 'true' : 'false');
      const tbUse = tbLoop.querySelector('use');
      if (tbUse) tbUse.setAttribute('href', P.loop === 'one' ? '#i-repeat-one' : '#i-loop');
      const tbLabelText = P.loop === 'one' ? t('loop_one') : P.loop === 'all' ? t('loop_all') : t('repeat');
      tbLoop.setAttribute('aria-label', tbLabelText);
      tbLoop.title = tbLabelText;
    }
    const sortBtn = $('#qSort');
    if (sortBtn) { sortBtn.setAttribute('aria-label', t('sort_queue')); sortBtn.title = t('sort_queue'); }
    const clearBtn = $('#qClear');
    if (clearBtn) { clearBtn.setAttribute('aria-label', t('clear_queue')); clearBtn.title = t('clear_queue'); }
    const shufBtn = $('#qShuffle');
    if (shufBtn) { shufBtn.setAttribute('aria-label', t('shuffle')); shufBtn.title = t('shuffle'); }
    const qCollapseBtn = $('#qCollapse');
    if (qCollapseBtn) qCollapseBtn.hidden = currentMode !== 'home';
    const startBtn = $('#qStart');
    if (startBtn) startBtn.hidden = !q.length || currentMode !== 'home';
    if (isAudioMode()) renderAudioOnly();
    updatePrevNextState();
    renderQueuePill();
  }
  function updateQueueSummary() {
    const sub = $('#qSub');
    if (!sub) return;
    const cur = P.file && P.file.path && !P.queue.some((e) => e && e.path === P.file.path) ? P.file : null;
    let total = 0;
    for (const e of P.queue) total += e.duration || 0;
    if (cur) total += P.duration || cur.duration || 0;
    const n = P.queue.length + (cur ? 1 : 0);
    const countTxt = n === 1 ? t('item', { n: 1 }) : t('items', { n });
    sub.textContent = n ? countTxt + (total ? ', ' + fmtDurationLong(total) : '') : '';
  }
  function openQueueItemMenu(idx, anchor) {
    const node = $('#qItemMenu');
    if (!node) return;
    if (!node.hidden && !node.classList.contains('is-closing') && node.dataset.idx === String(idx)) { closePopoverNode(node); return; }
    node.dataset.idx = String(idx);
    node.innerHTML = `
      <button class="menu-item" type="button" data-act="qmenu-play" data-idx="${idx}"><svg class="mi-ic"><use href="#i-play"/></svg><span>${esc(t('play'))}</span></button>
      <button class="menu-item danger" type="button" data-act="qmenu-remove" data-idx="${idx}"><svg class="mi-ic"><use href="#i-trash"/></svg><span>${esc(t('queue_remove'))}</span></button>`;
    openPopoverNode(node);
    node._anchor = anchor;
    const k = uiK();
    const view = layoutView();
    const r = anchor.getBoundingClientRect();
    const w = node.offsetWidth, h = node.offsetHeight;
    const rtl = document.documentElement.dir === 'rtl';
    let left = rtl ? r.left / k : r.right / k - w;
    if (left < 8) left = 8;
    if (left + w > view.w - 8) left = view.w - w - 8;
    let top = r.bottom / k + 4;
    if (top + h > view.h - 8) top = r.top / k - h - 4;
    node.style.left = Math.max(8, left) + 'px';
    node.style.right = 'auto';
    node.style.top = Math.max(8, top) + 'px';
    wakeUi();
  }
  function closeQueueItemMenu() {
    const node = $('#qItemMenu');
    if (node) closePopoverNode(node);
  }
  function moveQueueItemTo(from, final) {
    const arr = P.queue;
    if (from < 0 || from >= arr.length) { renderQueue(); return; }
    final = Math.max(0, Math.min(arr.length - 1, final));
    if (final === from) { renderQueue(); return; }
    const [moved] = arr.splice(from, 1);
    arr.splice(final, 0, moved);
    if (P.qIndex === from) P.qIndex = final;
    else if (from < P.qIndex && final >= P.qIndex) P.qIndex--;
    else if (from > P.qIndex && final <= P.qIndex) P.qIndex++;
    ytStreamCacheClear();
    renderQueue();
  }
  function reorderQueue(from, idx, after) {
    const arr = P.queue;
    if (from < 0 || from >= arr.length || idx < 0 || idx >= arr.length) return;
    let final = idx + (after ? 1 : 0);
    if (from < final) final--;
    final = Math.max(0, Math.min(arr.length - 1, final));
    if (final === from) { renderQueue(); return; }
    const [moved] = arr.splice(from, 1);
    arr.splice(final, 0, moved);
    if (P.qIndex === from) P.qIndex = final;
    else if (from < P.qIndex && final >= P.qIndex) P.qIndex--;
    else if (from > P.qIndex && final <= P.qIndex) P.qIndex++;
    ytStreamCacheClear();
    renderQueue();
  }
  function sortQueue() {
    if (P.queue.length < 2) return;
    const dir = P.qSortDir === 'desc' ? -1 : 1;
    const current = P.file ? P.file.path : null;
    P.queue = P.queue.slice().sort((a, b) => stemOf(a.name).localeCompare(stemOf(b.name), undefined, { numeric: true, sensitivity: 'base' }) * dir);
    if (current) P.qIndex = P.queue.findIndex((e) => e.path === current);
    P.qSortDir = dir === 1 ? 'desc' : 'asc';
    ytStreamCacheClear();
    renderQueue();
    osd(t(dir === 1 ? 'sort_az' : 'sort_za'));
  }
  function removeQueueItem(i) {
    if (i === -1) {
      if (P.queue.length) playQueueIndex(0);
      else playerBack();
      return;
    }
    if (i < 0 || i >= P.queue.length) return;
    const wasActive = i === P.qIndex;
    P.queue.splice(i, 1);
    if (wasActive) {
      P.qIndex = -1;
      ytStreamCacheClear();
      if (i < P.queue.length) { playQueueIndex(i); return; }
      renderQueue();
      if (P.file) playerBack();
      return;
    }
    if (i < P.qIndex) P.qIndex--;
    ytStreamCacheClear();
    renderQueue();
  }
  function nextTrack(delta) {
    if (!P.queue.length) return;
    let idx = P.qIndex + delta;
    if (idx < 0) idx = P.loop === 'all' ? P.queue.length - 1 : 0;
    if (idx >= P.queue.length) idx = P.loop === 'all' ? 0 : P.queue.length - 1;
    if (idx === P.qIndex) { if (P.ended) doPlay(P.file, 0); return; }
    playQueueIndex(idx);
  }
  function shuffleQueue() {
    if (P.queue.length < 2) return;
    const current = P.file ? P.file.path : null;
    const arr = P.queue.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    P.queue = arr;
    P.qIndex = current ? arr.findIndex((e) => e.path === current) : 0;
    ytStreamCacheClear();
    renderQueue();
    osd(t('shuffle'));
  }
  function clearQueue() {
    P.queue = [];
    P.qIndex = -1;
    queueCollapsed = true;
    ytStreamCacheClear();
    renderQueue();
  }
  function cycleLoop() {
    P.loop = P.loop === 'off' ? 'one' : P.loop === 'one' ? 'all' : 'off';
    renderQueue();
    osd(t(P.loop === 'one' ? 'loop_one' : P.loop === 'all' ? 'loop_all' : 'loop_off'));
  }
  let queueCollapsed = true;
  let queueCloseTimer = 0;
  let queueAddedTimer = 0;
  let queueAddedOutTimer = 0;
  let queueMorphAnim = null;
  let queueAnimSeq = 0;
  function queueReduceMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  }
  function queuePillClip(panel) {
    const w = panel.offsetWidth || 468;
    const h = panel.offsetHeight || 600;
    const top = 12;
    const bottom = Math.max(0, h - 60);
    const side = Math.max(0, w - 220);
    if (document.documentElement.dir === 'rtl') return `inset(${top}px ${side}px ${bottom}px 0px round 14px)`;
    return `inset(${top}px 0px ${bottom}px ${side}px round 14px)`;
  }
  function renderQueuePill() {
    syncHomeQueueBtn();
    const pill = $('#queuePill');
    if (!pill) return;
    const panel = $('#queuePanel');
    const n = P.queue.length;
    const panelOpen = !!(panel && !panel.hidden);
    const show = n > 0 && queueCollapsed && currentMode === 'home' && !panelOpen;
    if (!show) {
      if (!pill.hidden) {
        pill.hidden = true;
        pill.classList.remove('is-pill-in');
      }
      return;
    }
    const title = $('#qPillTitle');
    if (title && !pill.classList.contains('is-added')) title.textContent = t('playqueue');
    const count = $('#qPillCount');
    if (count) count.textContent = n > 99 ? '99+' : String(n);
    const main = $('#qPillMain');
    if (main) {
      main.setAttribute('aria-expanded', 'false');
      const countLabel = n === 1 ? t('item', { n: 1 }) : t('items', { n });
      main.setAttribute('aria-label', t('playqueue') + ', ' + countLabel);
    }
    const play = $('#qPillPlay');
    if (play) {
      const playLabel = t('queue_start');
      play.title = playLabel;
      play.setAttribute('aria-label', playLabel);
    }
    if (pill.hidden) {
      pill.hidden = false;
      pill.classList.remove('is-pill-in');
      if (!queueReduceMotion()) {
        void pill.offsetWidth;
        pill.classList.add('is-pill-in');
      }
    }
  }
  function queueAddedFeedback(added, last) {
    if (!added) return;
    const panel = $('#queuePanel');
    const head = $('.drawer-head .head-text');
    const pill = $('#queuePill');
    const panelOpen = !!(panel && !panel.hidden);
    clearTimeout(queueAddedTimer);
    clearTimeout(queueAddedOutTimer);
    queueAddedOutTimer = 0;
    if (head) head.classList.remove('is-added-out');
    if (pill) pill.classList.remove('is-added-out');
    if (panelOpen) {
      if (head) head.classList.add('is-added');
      $$('#qList .qrow').forEach((r) => r.classList.remove('is-added'));
      const start = Math.max(0, P.queue.length - added);
      $$('#qList .qrow').forEach((r) => { if (Number(r.dataset.qi) >= start) r.classList.add('is-added'); });
    }
    if (pill && !pill.hidden) {
      pill.classList.add('is-added');
      const title = $('#qPillTitle');
      if (title) title.textContent = t('queue_added');
      const icon = $('#qPillIcon use');
      if (icon) icon.setAttribute('href', '#i-checkcircle');
    }
    queueAddedTimer = setTimeout(() => {
      queueAddedTimer = 0;
      if (pill && !pill.hidden && pill.classList.contains('is-added')) pill.classList.add('is-added-out');
      if (head && head.classList.contains('is-added')) head.classList.add('is-added-out');
      queueAddedOutTimer = setTimeout(() => {
        queueAddedOutTimer = 0;
        if (pill) {
          pill.classList.remove('is-added', 'is-added-out');
          const title = $('#qPillTitle');
          if (title) title.textContent = t('playqueue');
          const icon = $('#qPillIcon use');
          if (icon) icon.setAttribute('href', '#i-queue');
        }
        if (head) head.classList.remove('is-added', 'is-added-out');
        $$('#qList .qrow.is-added').forEach((r) => r.classList.remove('is-added'));
      }, 160);
    }, 1800);
  }
  function openQueuePanel() {
    const panel = $('#queuePanel');
    if (!panel) return;
    clearTimeout(queueCloseTimer);
    queueCloseTimer = 0;
    queueAnimSeq++;
    if (queueMorphAnim) { try { queueMorphAnim.cancel(); } catch {} queueMorphAnim = null; }
    const pill = $('#queuePill');
    const openerInPill = !!(pill && !pill.hidden && pill.contains(document.activeElement));
    queueCollapsed = false;
    panel.classList.remove('is-closing', 'is-collapsing', 'is-morphing');
    panel.style.clipPath = '';
    if (pill) { pill.hidden = true; pill.classList.remove('is-pill-in'); }
    renderQueue();
    if (!panel.hidden) { wakeUi(); return; }
    panel.hidden = false;
    if (currentMode === 'home' && !queueReduceMotion()) {
      panel.classList.add('is-morphing');
      const from = queuePillClip(panel);
      try {
        queueMorphAnim = panel.animate(
          [{ clipPath: from, opacity: .92 }, { clipPath: 'inset(0px 0px 0px 0px round 16px)', opacity: 1 }],
          { duration: 220, easing: 'cubic-bezier(.22,.8,.22,1)' }
        );
        const anim = queueMorphAnim;
        anim.onfinish = () => { if (queueMorphAnim === anim) queueMorphAnim = null; };
        anim.oncancel = () => { if (queueMorphAnim === anim) queueMorphAnim = null; };
      } catch { panel.classList.remove('is-morphing'); }
    } else if (currentMode === 'home') {
      panel.classList.add('is-morphing');
    }
    scheduleLazyFallback();
    renderQueuePill();
    if (openerInPill) {
      const qc = $('#qCollapse');
      if (qc) { try { qc.focus({ preventScroll: true }); } catch {} }
    }
    wakeUi();
  }
  function collapseQueuePanel(immediate) {
    const panel = $('#queuePanel');
    if (!panel) return;
    const returnFocus = !immediate && panel.contains(document.activeElement);
    queueCollapsed = true;
    clearTimeout(queueCloseTimer);
    queueCloseTimer = 0;
    queueAnimSeq++;
    const seq = queueAnimSeq;
    if (queueMorphAnim) { try { queueMorphAnim.cancel(); } catch {} queueMorphAnim = null; }
    const finish = () => {
      panel.hidden = true;
      panel.classList.remove('is-closing', 'is-collapsing', 'is-morphing');
      panel.style.clipPath = '';
      renderQueuePill();
      if (returnFocus) {
        const target = currentMode === 'home' ? $('#qPillMain') : $('#queueBtn');
        if (target && !target.closest('[hidden]')) { try { target.focus({ preventScroll: true }); } catch {} }
      }
    };
    if (panel.hidden) { finish(); wakeUi(); return; }
    if (immediate || queueReduceMotion()) { finish(); wakeUi(); return; }
    if (currentMode === 'home') {
      panel.classList.remove('is-closing');
      panel.classList.add('is-collapsing');
      const to = queuePillClip(panel);
      try {
        const anim = panel.animate(
          [{ clipPath: 'inset(0px 0px 0px 0px round 16px)', opacity: 1 }, { clipPath: to, opacity: .72 }],
          { duration: 180, easing: 'cubic-bezier(.22,.8,.22,1)' }
        );
        queueMorphAnim = anim;
        anim.onfinish = () => {
          if (queueMorphAnim === anim) queueMorphAnim = null;
          if (seq !== queueAnimSeq || !queueCollapsed) return;
          finish();
          wakeUi();
        };
        anim.oncancel = () => { if (queueMorphAnim === anim) queueMorphAnim = null; };
      } catch { finish(); }
    } else {
      panel.classList.add('is-closing');
      queueCloseTimer = setTimeout(() => {
        if (seq !== queueAnimSeq || !queueCollapsed) return;
        finish();
        wakeUi();
      }, 180);
    }
    wakeUi();
  }
  function toggleQueue(force) {
    const panel = $('#queuePanel');
    if (!panel) return;
    const closing = panel.classList.contains('is-closing') || panel.classList.contains('is-collapsing');
    const show = force !== undefined ? force : (panel.hidden || closing);
    if (show) openQueuePanel(); else collapseQueuePanel();
  }
  function closeQueuePanel(immediate) {
    const panel = $('#queuePanel');
    if (!panel) return;
    if (!panel.hidden) collapseQueuePanel(immediate);
    else {
      if (!queueCollapsed) queueCollapsed = true;
      renderQueuePill();
    }
  }
  function repositionQueueItemMenu() {
    const node = $('#qItemMenu');
    if (!node || node.hidden) return;
    const anchor = node._anchor;
    if (!anchor || !anchor.isConnected) return;
    const k = uiK();
    const view = layoutView();
    const r = anchor.getBoundingClientRect();
    const w = node.offsetWidth, h = node.offsetHeight;
    const rtl = document.documentElement.dir === 'rtl';
    let left = rtl ? r.left / k : r.right / k - w;
    if (left < 8) left = 8;
    if (left + w > view.w - 8) left = view.w - w - 8;
    let top = r.bottom / k + 4;
    if (top + h > view.h - 8) top = r.top / k - h - 4;
    node.style.left = Math.max(8, left) + 'px';
    node.style.right = 'auto';
    node.style.top = Math.max(8, top) + 'px';
  }

  // ---------------------------------------------------------------- audio only, mini player and ticks
  let audioTab = 'queue';

  function mediaIsAudio(item) {
    const it = item || P.file;
    return !!(it && (it.kind === 'audio' || audioOnlyPath === it.path));
  }
  function mediaIsRemote(item) {
    const it = item || P.file;
    return !!(it && (it.isUrl || /^https?:/i.test(it.path || '')));
  }
  function isGifPath(path) {
    return /\.gif$/i.test(String(path || '').split(/[?#]/)[0]);
  }
  function mediaIsGif(item) {
    const it = item || P.file;
    return !!(it && isGifPath(it.path || it.name));
  }
  function isAudioMode() {
    return !!(P.file && mediaIsAudio(P.file) && $('#playerView').classList.contains('audio-mode'));
  }
  function canSpotlight() {
    const w = window.innerWidth, h = window.innerHeight;
    return (w >= 1200 && w < 1600 && h >= 672) || (w >= 1600 && h >= 560);
  }
  function applyAudioLayout() {
    const root = $('#audioOnly');
    if (!root) return;
    const w = window.innerWidth;
    const ok = canSpotlight();
    const active = !!settings.spotlightPreferred && ok;
    root.dataset.layout = active ? 'spotlight' : 'console';
    const btn = $('#aoSpotlightBtn');
    if (btn) {
      btn.hidden = w < 1200;
      btn.disabled = !ok;
      btn.classList.toggle('is-on', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const icon = $('#aoSpotIcon');
      if (icon) icon.setAttribute('href', active ? '#i-spot-in' : '#i-spot-out');
      const lbl = $('#aoSpotLabel');
      if (lbl) lbl.textContent = active ? t('leave_spotlight') : t('spotlight');
      btn.title = ok ? (active ? t('leave_spotlight') : t('spotlight')) + ' (Ctrl+Shift+F)' : t('spotlight_hint');
      btn.setAttribute('aria-label', btn.title);
    }
    const art = $('#aoArt');
    if (art) art.setAttribute('aria-label', active ? t('leave_spotlight') : t('spotlight'));
  }
  function toggleSpotlight(force) {
    if (!canSpotlight()) return;
    settings.spotlightPreferred = force === undefined ? !settings.spotlightPreferred : !!force;
    saveSettings();
    applyAudioLayout();
  }
  function trackInfo(entry) {
    const src = entry || null;
    if (!src) return { title: '', artist: '', album: '', sub: '', duration: 0 };
    const name = src.name || baseName(src.path || '');
    let title = stemOf(name), artist = '';
    const sep = title.indexOf(' - ');
    if (sep > 0) { artist = title.slice(0, sep).trim(); title = title.slice(sep + 3).trim() || title; }
    const folderPath = String(src.path || '').replace(/[\\/][^\\/]+$/, '');
    const album = folderPath && folderPath !== src.path ? baseName(folderPath) : '';
    const dur = src.duration || 0;
    const sub = [artist, album].filter(Boolean).join(' · ');
    return { title, artist, album, sub, duration: dur };
  }
  function setAudioThumb(imgId, holderId, path) {
    const img = document.getElementById(imgId), holder = document.getElementById(holderId);
    if (!img) return;
    const item = path && P.file && P.file.path === path ? P.file : null;
    const key = path ? thumbKey(path, item) : '';
    unregisterThumbNode(img);
    img.setAttribute('data-thumb-path', path || '');
    if (key) { img.setAttribute('data-thumb-key', key); registerThumbNode(img, key); }
    else img.removeAttribute('data-thumb-key');
    const data = key ? cachedThumbFor(path, key) : '';
    if (data) { img.src = data; img.style.display = 'block'; if (holder) holder.classList.add('has-thumb'); }
    else { img.removeAttribute('src'); img.style.display = 'none'; if (holder) holder.classList.remove('has-thumb'); }
    if (key && !thumbCache.has(key) && !isRemotePath(path)) requestThumb(path, item);
  }
  function setAudioTab(tab) {
    audioTab = tab === 'lyrics' ? 'lyrics' : 'queue';
    if (P.file && isAudioMode()) renderAudioOnly();
  }
  function toggleShuffle() {
    P.shuffle = !P.shuffle;
    if (P.shuffle && P.queue.length > 1) shuffleQueue(); else osd(t('shuffle'));
    if (isAudioMode()) renderAudioOnly();
  }
  function handleAudioAction(a) {
    switch (a) {
      case 'play': togglePlay(); break;
      case 'prev': nextTrack(-1); break;
      case 'next': nextTrack(1); break;
      case 'shuffle': toggleShuffle(); break;
      case 'repeat': cycleLoop(); break;
      case 'mute': toggleMuted(); break;
      case 'tab-queue': setAudioTab('queue'); break;
      case 'tab-lyrics': setAudioTab('lyrics'); break;
      default: break;
    }
  }
  function renderAudioPane(tab) {
    const body = $('#aoPaneBody');
    if (!body) return;
    clearLazyNodes(body);
    unindexThumbNodes(body);
    if (tab === 'lyrics') {
      body.innerHTML = `<div class="ao-empty"><div class="ao-empty-ic"><svg class="ic"><use href="#i-doc"/></svg></div><div class="ao-empty-title">${esc(t('no_lyrics'))}</div><div class="ao-empty-sub">${esc(t('no_lyrics_h'))}</div><button class="ao-empty-btn" type="button" data-aact="tab-queue">${esc(t('view_up_next'))}</button></div>`;
      return;
    }
    const q = P.queue || [];
    const rows = [];
    const rowHtmlFor = (entry, i, active) => {
      const info = trackInfo(entry);
      const dur = entry.duration || info.duration || 0;
      const key = thumbKey(entry.path, entry);
      const thumb = cachedThumbFor(entry.path, key);
      return `<div class="ao-row ${active ? 'is-current' : ''}" role="button" tabindex="${active ? '-1' : '0'}" data-aqi="${i}"${active ? ' aria-current="true"' : ''}>
        <div class="ao-row-thumb ${thumb ? 'has-thumb' : ''}"><svg class="ic"><use href="#i-volume"/></svg><img data-thumb-path="${escAttr(entry.path)}" data-thumb-key="${escAttr(key)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}></div>
        <div class="ao-row-text"><div class="ao-row-title">${esc(info.title)}</div><div class="ao-row-sub">${esc(info.sub || t('tracks_audio'))}</div></div>
        <div class="ao-row-dur">${dur ? fmtTime(dur) : ''}</div>
        <div class="ao-row-slot"${active ? ' aria-label="' + escAttr(t('now_playing')) + '"' : ''}>${active ? '<svg class="ic"><use href="#i-speaker"/></svg>' : ''}</div>
      </div>`;
    };
    if (!q.length && P.file) {
      rows.push(rowHtmlFor(queueEntry(P.file), -1, true));
    } else {
      q.forEach((entry, i) => { rows.push(rowHtmlFor(entry, i, i === P.qIndex)); });
    }
    let extra = '';
    if (!q.length || P.qIndex >= q.length - 1) {
      extra = `<div class="ao-empty"><div class="ao-empty-title">${esc(t('nothing_up_next'))}</div><div class="ao-empty-sub">${esc(t('nothing_up_next_h'))}</div></div>`;
    }
    body.innerHTML = rows.join('') + extra;
    indexThumbNodes(body);
  }
  function renderAudioOnly() {
    const root = $('#audioOnly');
    if (!root || !P.file) return;
    const curEntry = (P.queue[P.qIndex] && P.queue[P.qIndex].path === P.file.path) ? P.queue[P.qIndex] : queueEntry(P.file);
    const cur = trackInfo(curEntry);
    const dur = P.duration || cur.duration || 0;
    const artistLine = cur.artist || cur.album || t('tracks_audio');
    const setTxt = (id, val) => { const n = document.getElementById(id); if (n) n.textContent = val; };
    setTxt('aoTitle', cur.title);
    setTxt('aoArtist', artistLine);
    setTxt('aoHeroTitle', cur.title);
    setTxt('aoHeroArtist', artistLine);
    setTxt('aoHeroMeta', [cur.album, P.file.year ? String(P.file.year) : '', dur ? fmtTime(dur) : ''].filter(Boolean).join(' · '));
    setTxt('aoDockTitle', cur.title);
    setTxt('aoDockSub', artistLine);
    setAudioThumb('aoArtImg', 'aoArt', P.file.path);
    setAudioThumb('audioStageImg', 'audioStageArt', P.file.path);
    setAudioThumb('aoDockImg', 'aoDockThumb', P.file.path);
    const activeTab = audioTab === 'lyrics' ? 'lyrics' : 'queue';
    $$('#aoTabs [data-atab]').forEach((b) => {
      const on = b.dataset.atab === activeTab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.textContent = t(b.dataset.atab === 'lyrics' ? 'lyrics' : 'up_next');
    });
    const meta = $('#aoPaneMeta');
    if (meta) {
      const n = P.queue.length;
      let total = 0;
      P.queue.forEach((e) => { total += (e.duration || 0); });
      meta.textContent = activeTab === 'queue' && n ? t('tracks_count', { n }) + (total ? ' · ' + fmtTime(total) : '') : '';
    }
    renderAudioPane(activeTab);
    $$('[data-atiks]', root).forEach((c) => renderSeekTicks(c));
    $$('[data-aact="shuffle"]', root).forEach((b) => {
      b.classList.toggle('is-on', !!P.shuffle);
      b.setAttribute('aria-pressed', P.shuffle ? 'true' : 'false');
      b.title = t('shuffle'); b.setAttribute('aria-label', t('shuffle'));
      const u = b.querySelector('use'); if (u) u.setAttribute('href', P.shuffle ? '#i-shuffle-on' : '#i-shuffle');
    });
    $$('[data-aact="repeat"]', root).forEach((b) => {
      const on = P.loop !== 'off';
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      const use = b.querySelector('use');
      if (use) use.setAttribute('href', P.loop === 'one' ? '#i-repeat-one' : '#i-repeat');
      const lbl = P.loop === 'one' ? t('loop_one') : P.loop === 'all' ? t('loop_all') : t('repeat');
      b.title = lbl; b.setAttribute('aria-label', lbl);
    });
    $$('[data-aact="prev"]', root).forEach((b) => { b.title = t('previous'); b.setAttribute('aria-label', t('previous')); });
    $$('[data-aact="next"]', root).forEach((b) => { b.title = t('next'); b.setAttribute('aria-label', t('next')); });
    $$('[data-aact="mute"]', root).forEach((b) => { b.title = t('mute'); b.setAttribute('aria-label', t('mute')); });
    applyAudioLayout();
    updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI();
  }

  // ---------------------------------------------------------------- mini player chrome
  function updateMiniPin() {
    const pin = $('#miniPin');
    if (!pin) return;
    const on = !!settings.keepMiniOnTop;
    pin.classList.toggle('is-on', on);
    const pinUse = pin.querySelector('use');
    if (pinUse) pinUse.setAttribute('href', on ? '#i-pin-filled' : '#i-pin');
    pin.setAttribute('aria-pressed', on ? 'true' : 'false');
    const lbl = t(on ? 'unpin_window' : 'pin_window');
    pin.title = lbl;
    pin.setAttribute('aria-label', lbl);
  }
  async function toggleMiniPin() {
    settings.keepMiniOnTop = !settings.keepMiniOnTop;
    saveSettings();
    updateMiniPin();
    await syncMainTopmost();
  }
  // Topmost goes through the Rust command (raw SetWindowPos): the Tauri window API
  // skips the call when its own flag already matches, so it cannot repair a lost pin.
  async function syncMainTopmost() {
    if (PREVIEW || IS_SETTINGS_WINDOW) return;
    const on = winMode === 'mini' && !!settings.keepMiniOnTop;
    try { await invoke('set_main_topmost', { on }); } catch {}
  }
  let miniGeomEls = null;
  function miniGeomNodes() {
    let n = miniGeomEls;
    if (!n || !n.root || !n.root.isConnected) {
      n = miniGeomEls = { root: $('#miniUi'), bar: $('#miniIdleBar'), rail: $('#miniSeek .mini-rail'), top: null, dock: null };
    }
    if (n.root && !n.top) {
      n.top = n.root.querySelector('.mini-top');
      n.dock = n.root.querySelector('.mini-dock');
    }
    return n;
  }
  function updateMiniIdleGeometry() {
    const n = miniGeomNodes();
    const root = n.root, bar = n.bar, rail = n.rail;
    if (!root || !bar || !rail || root.hidden) return;
    const pv = $('#playerView');
    if (pv && pv.classList.contains('mini-entering')) return;
    // Read every rect before writing any CSS var: one layout pass per call instead of two,
    // which matters because this runs every frame while the mini player edge is dragged.
    const rr = root.getBoundingClientRect();
    const sr = rail.getBoundingClientRect();
    const tr = n.top ? n.top.getBoundingClientRect() : null;
    const dr = n.dock ? n.dock.getBoundingClientRect() : null;
    const bw0 = bar.offsetWidth, bh = bar.offsetHeight || 5;
    if (!rr.width || !rr.height || !sr.width) return;
    // getBoundingClientRect is scaled by the UI zoom, offsetWidth is not: work in layout px
    const z = uiK() || 1;
    const rw = rr.width / z, rh = rr.height / z;
    const bw = bw0 || rw;
    const setv = (el, prop, val) => { if (el.style.getPropertyValue(prop) !== val) el.style.setProperty(prop, val); };
    setv(bar, '--idle-dx', ((sr.left - rr.left) / z).toFixed(2) + 'px');
    setv(bar, '--idle-dy', ((sr.top - rr.bottom) / z + bh).toFixed(2) + 'px');
    setv(bar, '--idle-sx', Math.max(0.001, (sr.width / z) / bw).toFixed(4));
    setv(bar, '--idle-sy', Math.max(0.001, (sr.height / z) / bh).toFixed(4));
    const topH = Math.max(0, tr ? (tr.bottom - rr.top) / z : 42);
    const dockH = dr ? Math.max(0, (rr.bottom - dr.top) / z) : 96;
    const fadeTop = Math.max(20, Math.min(64, rh * 0.12));
    const fadeBottom = Math.max(24, Math.min(72, rh * 0.14));
    setv(root, '--mini-w', Math.round(rw) + 'px');
    setv(root, '--mini-h', Math.round(rh) + 'px');
    setv(root, '--mini-dock-h', Math.ceil(dockH) + 'px');
    setv(root, '--mini-scrim-top-h', Math.ceil(topH + fadeTop) + 'px');
    setv(root, '--mini-scrim-bottom-h', Math.ceil(dockH + fadeBottom) + 'px');
  }
  function wakeMiniUi() {
    const root = $('#miniUi');
    if (!root || root.hidden) return;
    if (root.classList.contains('mini-idle')) {
      updateMiniIdleGeometry();
      root.classList.remove('mini-idle');
    }
  }
  function miniUiIdleAllowed() {
    return P.active && !P.paused && !P.loading && !P.seeking && !anyOverlayOpen();
  }
  function idleMiniUi() {
    const root = $('#miniUi');
    if (!root || root.hidden || root.classList.contains('mini-idle') || P.seeking) return;
    if (performance.now() < miniUiGuardUntil) return;
    if (!miniUiIdleAllowed()) return;
    updateMiniIdleGeometry();
    root.classList.add('mini-idle');
  }
  function renderMiniUi() {
    if (!P.file) return;
    const miniRoot = $('#miniUi');
    if (miniRoot) miniRoot.classList.remove('mini-idle');
    const title = $('#miniTitle');
    if (title) title.textContent = stemOf(P.file.name);
    updateMiniPin();
    const step = String(settings.skipStep || 10);
    const back = $('#miniBack'), fwd = $('#miniFwd');
    if (back) { back.title = t('skip_back_title', { n: step }); back.setAttribute('aria-label', back.title); }
    if (fwd) { fwd.title = t('skip_fwd_title', { n: step }); fwd.setAttribute('aria-label', fwd.title); }
    const ex = $('#miniExpand');
    if (ex) { ex.title = t('restore_window'); ex.setAttribute('aria-label', t('restore_window')); }
    const miniSet = $('#miniSettings');
    if (miniSet) { miniSet.title = t('settings'); miniSet.setAttribute('aria-label', t('settings')); }
    const snap = $('#miniSnap');
    if (snap) { snap.title = t('snapshot'); snap.setAttribute('aria-label', t('snapshot')); }
    const cl = $('#miniClose');
    if (cl) { cl.title = t('close'); cl.setAttribute('aria-label', t('close')); }
    renderSeekTicks($('#miniTicks'));
    updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI();
    requestAnimationFrame(updateMiniIdleGeometry);
  }

  // ---------------------------------------------------------------- seek ticks and pointer ranges
  function renderSeekTicks(container) {
    if (!container) return;
    container.innerHTML = '';
  }
  function bindSeekSurface(bar) {
    if (!bar) return;
    let drag = false;
    const ratio = (e) => { const r = bar.getBoundingClientRect(); return r.width > 0 ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0; };
    const preview = (rt) => {
      if (!P.duration) return P.time;
      const tSec = rt * P.duration;
      P.time = tSec;
      updateTimes(); updateSeek();
      return tSec;
    };
    bar.addEventListener('pointerdown', (e) => {
      if (!P.duration || e.button !== 0) return;
      drag = true;
      P.seeking = true; P.seekHoldUntil = 0;
      bar.classList.add('is-drag');
      wakeUi();
      wakeMiniUi();
      try { bar.setPointerCapture(e.pointerId); } catch {}
      preview(ratio(e));
      e.preventDefault();
      e.stopPropagation();
    });
    bar.addEventListener('pointermove', (e) => { if (drag) { preview(ratio(e)); e.preventDefault(); } });
    const end = (e) => {
      if (!drag) return;
      drag = false;
      bar.classList.remove('is-drag');
      P.seeking = false;
      P.seekHoldUntil = Date.now() + 320;
      if (!P.duration) return;
      const target = preview(ratio(e));
      P.ended = false;
      updateTimes(); updateSeek();
      invoke('mpv_seek', { pos: target }).catch(() => {});
      wakeUi();
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', () => { drag = false; P.seeking = false; P.seekHoldUntil = Date.now() + 200; bar.classList.remove('is-drag'); updateTimes(); updateSeek(); wakeUi(); });
    bar.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (!P.duration) return;
      e.preventDefault(); e.stopPropagation();
      skipBy(e.key === 'ArrowRight' ? 5 : -5);
    });
  }
  function bindVolumeRail(track) {
    if (!track) return;
    let drag = false;
    const ratio = (e) => { const r = track.getBoundingClientRect(); return r.width > 0 ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0; };
    track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = true;
      try { track.setPointerCapture(e.pointerId); } catch {}
      setVolume(ratio(e) * 200);
      osd(t('osd_volume', { v: Math.round(P.volume) }));
      e.preventDefault();
      e.stopPropagation();
    });
    track.addEventListener('pointermove', (e) => { if (drag) { setVolume(ratio(e) * 200); osd(t('osd_volume', { v: Math.round(P.volume) })); e.preventDefault(); } });
    track.addEventListener('pointerup', () => { drag = false; });
    track.addEventListener('pointercancel', () => { drag = false; });
  }

  // ---------------------------------------------------------------- snapshot menu
  function renderSnapMenu() {
    const node = $('#snapMenu');
    if (!node) return;
    node.innerHTML = `
      <button class="menu-item" type="button" data-act="snap-save"><svg class="mi-ic"><use href="#i-camera"/></svg><span>${esc(t('save_frame'))}</span></button>
      <button class="menu-item" type="button" data-act="snap-copy"><svg class="mi-ic"><use href="#i-copy"/></svg><span>${esc(t('copy_frame'))}</span></button>`;
  }
  function toggleSnapMenu(anchor) {
    const node = $('#snapMenu');
    if (!node) return;
    if (!node.hidden && !node.classList.contains('is-closing')) { closePopoverNode(node); return; }
    closePopovers('snapMenu');
    renderSnapMenu();
    openPopoverNode(node);
    node._anchor = anchor;
    placePop(node, anchor);
    wakeUi();
  }
  // ---------------------------------------------------------------- player binding
  function bindPlayer() {
    const pv = $('#playerView');
    pv.addEventListener('mousemove', (e) => {
      if (!P.active) return;
      const sx = e.screenX, sy = e.screenY;
      const moved = !lastPointerScreen || lastPointerScreen.x !== sx || lastPointerScreen.y !== sy;
      lastPointerScreen = { x: sx, y: sy };
      if (!moved) return;
      if (performance.now() < resizeQuietUntil) return;
      wakeUi();
    });
    pv.addEventListener('mouseleave', () => {
      if (!P.active || P.paused || P.seeking || anyOverlayOpen()) return;
      // The pointer sits on the window edge while dragging it; that is not "left the player".
      if (performance.now() < resizeQuietUntil) return;
      clearTimeout(P.idleTimer);
      P.idleTimer = null;
      pv.classList.add('ui-idle');
    });
    pv.addEventListener('wheel', (e) => {
      if (!P.file || e.target.closest('#queuePanel, .popover, .ctx-menu, .lang-menu, .modal-back, select, input[type="range"]')) return;
      if (e.ctrlKey || e.metaKey) {
        if (!e.deltaY) return;
        e.preventDefault();
        const v = viewState();
        setViewZoom((Number(v.zoom) || 0) + (e.deltaY < 0 ? 0.1 : -0.1));
        return;
      }
      e.preventDefault();
      stepVolume(e.deltaY < 0 ? 1 : -1);
      wakeUi();
    }, { passive: false });

    $('#pBack').addEventListener('click', () => { if (winMode !== 'normal') restoreWindowMode(); else playerBack(); });
    const timerow = document.querySelector('#playerView .timerow');
    if (timerow) timerow.addEventListener('click', () => { showRemaining = !showRemaining; updateTimes(); });
    $('#playBtn').addEventListener('click', togglePlay);
    $('#skipBackBtn').addEventListener('click', () => skipBy(-(settings.skipStep || 10)));
    $('#skipFwdBtn').addEventListener('click', () => skipBy(settings.skipStep || 10));
    $('#prevBtn').addEventListener('click', () => nextTrack(-1));
    $('#nextBtn').addEventListener('click', () => nextTrack(1));
    $('#queueBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleQueue(); });
    $('#qClose').addEventListener('click', () => collapseQueuePanel());
    $('#qCollapse').addEventListener('click', () => collapseQueuePanel());
    $('#qPillMain').addEventListener('click', (e) => { e.stopPropagation(); openQueuePanel(); });
    $('#qPillPlay').addEventListener('click', (e) => { e.stopPropagation(); startQueuePlayback(); });
    $('#qLoop').addEventListener('click', cycleLoop);
    $('#qShuffle').addEventListener('click', shuffleQueue);
    $('#qSort').addEventListener('click', sortQueue);
    $('#qAddFile').addEventListener('click', async () => {
      try {
        const files = await invoke('dialog_open_media');
        if (files && files.length) await queueAddPaths(files);
      } catch (e) { toast(esc(String(e))); }
    });
    $('#qAddLink').addEventListener('click', showQueueLinkDialog);
    $('#qStart').addEventListener('click', startQueuePlayback);
    $('#qClear').addEventListener('click', () => showConfirm(t('clear_queue') + '?', t('clear'), clearQueue));
    bindQueueList();
    const qSearch = $('#qSearch');
    if (qSearch) qSearch.addEventListener('input', () => {
      P.qSearch = qSearch.value || '';
      clearTimeout(qSearchTimer);
      qSearchTimer = setTimeout(() => { qSearchTimer = 0; renderQueue(); }, 140);
    });
    $('#tracksBtn').addEventListener('click', (e) => { e.stopPropagation(); togglePopover('tracksPop', e.currentTarget, renderTracksPop); });
    $('#speedBtn').addEventListener('click', (e) => { e.stopPropagation(); togglePopover('speedMenu', e.currentTarget.closest('.speed-ctl') || e.currentTarget, renderSpeedMenu); });
    const speedDown = $('#speedDown'), speedUp = $('#speedUp');
    if (speedDown) speedDown.addEventListener('click', (e) => { e.stopPropagation(); closePopovers(); stepSpeed(-1); });
    if (speedUp) speedUp.addEventListener('click', (e) => { e.stopPropagation(); closePopovers(); stepSpeed(1); });
    $('#ccBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.shiftKey) { toggleCC(); return; }
      togglePopover('ccMenu', e.currentTarget, renderCCMenu);
    });
    const moreBtn = $('#moreBtn');
    if (moreBtn) moreBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePopover('moreMenu', e.currentTarget, renderMoreMenu); });
    $('#snapshotBtn').addEventListener('click', takeSnapshot);
    $('#fullscreenBtn').addEventListener('click', () => toggleFullscreen());
    $('#volBtn').addEventListener('click', toggleMuted);

    // audio only, mini player and snapshot menu controls
    const aoRoot = $('#audioOnly');
    if (aoRoot) {
      aoRoot.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-atab]');
        if (tab) { setAudioTab(tab.dataset.atab); return; }
        const row = e.target.closest('[data-aqi]');
        if (row) { const idx = parseInt(row.dataset.aqi, 10); if (idx >= 0) playQueueIndex(idx); }
      });
      $$('[data-aseekbar]', aoRoot).forEach(bindSeekSurface);
      $$('[data-avolrail]', aoRoot).forEach(bindVolumeRail);
      $('#aoBack').addEventListener('click', () => { if (winMode !== 'normal') restoreWindowMode(); else playerBack(); });
      $('#aoSpotlightBtn').addEventListener('click', () => toggleSpotlight());
      $('#aoSettingsBtn').addEventListener('click', () => openSettings('general'));
      $('#aoArt').addEventListener('click', () => toggleSpotlight());
      $('#aoMoreBtn').addEventListener('click', (e) => { e.stopPropagation(); togglePopover('moreMenu', e.currentTarget, renderMoreMenu); });
    }
    renderSeekTicks($('#seekTicks'));
    const mini = $('#miniUi');
    if (mini) {
      $('#miniPlay').addEventListener('click', togglePlay);
      $('#miniBack').addEventListener('click', () => skipBy(-(settings.skipStep || 10)));
      $('#miniFwd').addEventListener('click', () => skipBy(settings.skipStep || 10));
      $('#miniSnap').addEventListener('click', takeSnapshot);
      $('#miniSnap').addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); toggleSnapMenu(e.currentTarget); });
      $('#miniExpand').addEventListener('click', () => restoreWindowMode());
      const miniSetBtn = $('#miniSettings');
      if (miniSetBtn) miniSetBtn.addEventListener('click', () => openSettings('general'));
      $('#miniClose').addEventListener('click', () => playerBack());
      $('#miniPin').addEventListener('click', toggleMiniPin);
      const miniMute = $('#miniMute');
      if (miniMute) miniMute.addEventListener('click', toggleMuted);
      const miniRoot = $('#miniUi');
      if (miniRoot) {
        let miniDown = null, miniDrag = false, miniDragUntil = 0;
        miniRoot.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          if (e.target.closest('button, .mini-dock, .mini-seek, .mini-vol')) return;
          miniDown = { x: e.clientX, y: e.clientY };
          miniDrag = false;
        });
        window.addEventListener('mousemove', (e) => {
          if (!miniDown || miniDrag) return;
          if (Math.hypot(e.clientX - miniDown.x, e.clientY - miniDown.y) < 5) return;
          miniDrag = true;
          if (appWindow) appWindow.startDragging().catch(() => {});
        });
        window.addEventListener('mouseup', () => {
          if (miniDown && miniDrag) miniDragUntil = Date.now() + 260;
          miniDown = null;
          miniDrag = false;
        });
        miniRoot.addEventListener('click', (e) => {
          if (e.target.closest('button, .mini-dock, .mini-seek, .mini-vol')) return;
          if (Date.now() < miniDragUntil) return;
          togglePlay();
          wakeUi();
        });
        miniRoot.addEventListener('mouseenter', () => { miniPointerInside = true; wakeMiniUi(); });
        miniRoot.addEventListener('mousemove', () => { miniPointerInside = true; wakeMiniUi(); });
        miniRoot.addEventListener('mouseleave', () => { miniPointerInside = false; idleMiniUi(); });
      }
      bindSeekSurface($('#miniSeek'));
      bindVolumeRail($('#miniVolTrack'));
    }
    const snapBtn = $('#snapshotBtn');
    if (snapBtn) snapBtn.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); toggleSnapMenu(snapBtn); });

    const pTop = $('#pTop');
    if (pTop) {
      let topDown = null, topDragging = false;
      pTop.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || e.target.closest('button, input, select, textarea, a')) return;
        topDown = { x: e.clientX, y: e.clientY }; topDragging = false;
      });
      window.addEventListener('mousemove', (e) => {
        if (!topDown || topDragging) return;
        if (Math.hypot(e.clientX - topDown.x, e.clientY - topDown.y) < 4) return;
        topDragging = true;
        if (appWindow) appWindow.startDragging().catch(() => {});
      });
      window.addEventListener('mouseup', () => { topDown = null; setTimeout(() => { topDragging = false; }, 40); });
      pTop.addEventListener('dblclick', (e) => {
        if (e.target.closest('button, input, select, textarea, a')) return;
        e.preventDefault();
        if (P.active) toggleFullscreen();
      });
    }
    const bindStageInput = (node) => {
      if (!node) return;
      let clickTimer = null;
      node.addEventListener('click', (e) => {
        if (e.button !== 0) return;
        const qp = $('#queuePanel');
        if (qp && !qp.hidden) {
          if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
          closeQueuePanel();
          return;
        }
        if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; toggleFullscreen(); return; }
        clickTimer = setTimeout(() => { clickTimer = null; if (P.active) togglePlay(); }, 210);
      });
      node.addEventListener('contextmenu', (e) => { e.preventDefault(); if (P.file) showContextMenu(e.clientX, e.clientY); });
    };
    bindStageInput($('#videoSurface'));
    bindStageInput($('#audioStage'));

    // seek bar
    const seekBar = $('#seekBar');
    let seekDrag = false;
    const seekTip = document.createElement('div'); seekTip.className = 'seek-tip'; seekTip.hidden = true; pv.appendChild(seekTip);
    const showSeekTip = (e) => {
      if (!P.duration) { seekTip.hidden = true; return; }
      const ratio = seekRatio(e);
      const pvRect = pv.getBoundingClientRect();
      const barRect = seekBar.getBoundingClientRect();
      seekTip.textContent = fmtTime(ratio * P.duration);
      const k = uiK();
      seekTip.style.left = Math.max(26, Math.min(pvRect.width / k - 26, (e.clientX - pvRect.left) / k)) + 'px';
      seekTip.style.top = Math.max(8, (barRect.top - pvRect.top) / k - 26) + 'px';
      seekTip.hidden = false;
    };
    const seekRatio = (e) => { const r = seekBar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
    const seekPreview = (ratio) => {
      const tSec = ratio * (P.duration || 0);
      P.time = tSec;
      $('#timePos').textContent = fmtTime(tSec);
      $('#seekPlayed').style.width = (ratio * 100) + '%';
      $('#seekThumb').style.left = (ratio * 100) + '%';
      return tSec;
    };
    seekBar.addEventListener('pointerdown', (e) => {
      if (!P.duration || e.button !== 0) return;
      seekDrag = true;
      P.seeking = true; P.seekHoldUntil = 0;
      seekBar.classList.add('is-drag');
      wakeUi();
      try { seekBar.setPointerCapture(e.pointerId); } catch {}
      seekPreview(seekRatio(e));
      showSeekTip(e);
      e.preventDefault();
      e.stopPropagation();
    });
    seekBar.addEventListener('pointermove', (e) => { if (seekDrag) seekPreview(seekRatio(e)); showSeekTip(e); });
    seekBar.addEventListener('pointerenter', showSeekTip);
    seekBar.addEventListener('pointerleave', () => { seekTip.hidden = true; });
    const endSeek = (e) => {
      if (!seekDrag) return;
      seekDrag = false;
      seekBar.classList.remove('is-drag');
      P.seeking = false; P.seekHoldUntil = Date.now() + 320;
      const target = seekPreview(seekRatio(e));
      P.time = target; P.ended = false;
      updateTimes(); updateSeek();
      invoke('mpv_seek', { pos: target }).catch(() => {});
      wakeUi();
    };
    seekBar.addEventListener('pointerup', endSeek);
    seekBar.addEventListener('pointercancel', () => { seekDrag = false; P.seeking = false; P.seekHoldUntil = Date.now() + 200; seekBar.classList.remove('is-drag'); updateTimes(); updateSeek(); wakeUi(); });

    // volume slider
    bindVolumeRail($('#volTrack'));

    // dynamic player menu actions
    const applySubPreset = (name) => {
      const presets = {
        balanced: { preset: 'balanced', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'shadow', strength: 'normal', backplate: false, bpOpacity: 65 },
        safe: { preset: 'safe', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'outline', strength: 'normal', backplate: true, bpOpacity: 65 },
        clean: { preset: 'clean', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'off', strength: 'normal', backplate: false, bpOpacity: 65 },
      };
      subStyleSubset(presets[name] || presets.balanced);
    };
    pv.addEventListener('click', (e) => {
      const qactBtn = e.target.closest('[data-qact]');
      if (qactBtn) { e.stopPropagation(); handleQualityPopAction(qactBtn.dataset.qact, qactBtn.dataset.qval); return; }
      const aactBtn = e.target.closest('[data-aact]');
      if (aactBtn) { handleAudioAction(aactBtn.dataset.aact); return; }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      e.stopPropagation();
      const a = act.dataset.act;
      switch (a) {
        case 'set-speed': setSpeed(parseFloat(act.dataset.val)); closePopovers(); break;
        case 'cc-close': closePopovers(); break;
        case 'cc-off': setTrack('sub', 'no'); renderCCMenu(); break;
        case 'cc-pick': setTrack('sub', parseInt(act.dataset.id, 10)); renderCCMenu(); break;
        case 'cc-yt': pickYoutubeSubtitle(act.dataset.lang, act.dataset.auto === '1'); break;
        case 'cc-add': pickSubtitle(); break;
        case 'cc-style': case 'tracks-style': closePopovers(); showSubStyleDialog(); break;
        case 'sp-preset': applySubPreset(act.dataset.val); renderCCMenu(); break;
        case 'sp-size': subStyleSubset({ size: parseInt(act.dataset.val, 10), preset: null }); renderCCMenu(); break;
        case 'sp-colour': subStyleSubset({ colour: act.dataset.name, hex: act.dataset.hex, preset: null }); renderCCMenu(); break;
        case 'sp-edge': subStyleSubset({ edge: act.dataset.val, preset: null }); renderCCMenu(); break;
        case 'sp-strength': subStyleSubset({ strength: act.dataset.val, preset: null }); renderCCMenu(); break;
        case 'sp-back': subStyleSubset({ backplate: !subStyle.backplate, preset: null }); renderCCMenu(); break;
        case 'sp-anchor': subStyleSubset({ anchor: act.dataset.val, preset: null }); renderCCMenu(); break;
        case 'sp-reset': {
          const prev = Object.assign({}, subStyle);
          subStyleSubset({ preset: 'balanced', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'shadow', strength: 'normal', backplate: false, bpOpacity: 65, size: 100, font: 'Segoe UI Semibold', anchor: 'lower', lift: 0, assOverride: true });
          renderCCMenu();
          showUndoToast(t('sub_reset_done'), () => {
            const keepDelay = subStyle.delay;
            Object.assign(subStyle, prev);
            subStyle.delay = keepDelay;
            saveSubStyle();
            applySubStyle();
            if (!$('#ccMenu').hidden) renderCCMenu();
          });
          break;
        }
        case 'sp-settings': closePopovers(); openSettings('playback'); break;
        case 'sub-delay': {
          const base = parseFloat(act.dataset.delta) || 0;
          applySubDelayValue((Number(subStyle.delay) || 0) + base * (e.shiftKey ? 5 : 1), true);
          break;
        }
        case 'sub-delay-reset': {
          applySubDelayValue(0, true);
          break;
        }
        case 'yt-audio': switchYtAudio(act.dataset.lang); break;
        case 'yt-sub': pickYoutubeSubtitle(act.dataset.lang, act.dataset.auto === '1'); break;
        case 'track': {
          const kind = act.dataset.kind;
          const id = act.dataset.id === 'no' ? 'no' : parseInt(act.dataset.id, 10);
          setTrack(kind, id);
          if (!$('#tracksPop').hidden) renderTracksPop();
          break;
        }
        case 'tracks-close': closePopovers(); break;
        case 'track-delay': {
          const base = parseFloat(act.dataset.delta) || 0;
          applySubDelayValue((Number(subStyle.delay) || 0) + base * (e.shiftKey ? 5 : 1), true);
          break;
        }
        case 'qmenu-play': {
          const qi = parseInt(act.dataset.idx, 10);
          closeQueueItemMenu();
          playQueueIndex(qi);
          break;
        }
        case 'qmenu-remove': {
          const qi = parseInt(act.dataset.idx, 10);
          closeQueueItemMenu();
          removeQueueItem(qi);
          break;
        }
        case 'more-info': case 'ctx-info': closePopovers(); showMediaInfo(); break;
        case 'more-snap': case 'ctx-snap': case 'snap-save': closePopovers(); if (!mediaIsAudio(P.file)) takeSnapshot(); break;
        case 'snap-copy': closePopovers(); copyFrame(); break;
        case 'more-folder': case 'ctx-folder': closePopovers(); if (P.file) invoke('open_in_explorer', { path: P.file.path }).catch(() => {}); break;
        case 'more-mini': case 'ctx-mini': closePopovers(); enterMiniPlayer(); break;
        case 'more-tools': closePopovers(); showToolsDialog(); break;
        case 'more-settings': closePopovers(); openSettings('general'); break;
        case 'ctx-settings': closePopovers(); openSettings('general'); break;
        case 'more-loop': P.loop = P.loop === 'off' ? 'all' : 'off'; renderQueue(); renderMoreMenu(); osd(t(P.loop === 'all' ? 'loop_all' : 'loop_off')); break;
        case 'ctx-loop-toggle': P.loop = P.loop === 'off' ? 'all' : 'off'; renderQueue(); closePopovers(); osd(t(P.loop === 'all' ? 'loop_all' : 'loop_off')); break;
        case 'ctx-copy': closePopovers(); if (!mediaIsAudio(P.file)) copyFrame(); break;
        case 'ctx-play': closePopovers(); togglePlay(); break;
        case 'ctx-stop': closePopovers(); stopPlayback(); break;
        case 'ctx-prev': closePopovers(); nextTrack(-1); break;
        case 'ctx-next': closePopovers(); nextTrack(1); break;
        case 'ctx-quality': closePopovers(); if (mediaIsYouTube(P.file)) openQualityPopoverAt(ctxMenuPoint.x + 12, ctxMenuPoint.y + 12); break;
        case 'ctx-record': closePopovers(); if (P.file && (!mediaIsRemote(P.file) || P.recording)) toggleRecording(); break;
        case 'ctx-fs': closePopovers(); toggleFullscreen(); break;
        case 'ctx-tracks': closePopovers(); { const b = $('#tracksBtn'); if (b) b.click(); } break;
        case 'ctx-cc': closePopovers(); if (!mediaIsAudio(P.file)) { const b = $('#ccBtn'); if (b) b.click(); } break;
        case 'ctx-orig': closePopovers(); if (!mediaIsAudio(P.file)) originalVideoSize(); break;
        case 'ctx-tools': closePopovers(); showToolsDialog(); break;
        case 'ctx-open': closePopovers(); openFileDialog(); break;
        case 'ctx-leave': closePopovers(); playerBack(); break;
        default: break;
      }
    });
    pv.addEventListener('input', (e) => {
      const r = e.target.closest('[data-sub]');
      if (!r || r.type === 'checkbox') return;
      const key = r.dataset.sub;
      const val = parseInt(r.value, 10);
      subStyle[key] = val;
      if (key !== 'assOverride') subStyle.preset = null;
      subStylePersist.schedule();
      subStylePreviewRaf.request();
      const wrap = r.closest('.sp-slider');
      const valNode = wrap && wrap.querySelector('.sp-val');
      if (valNode) valNode.textContent = val + ' %';
      const cue = document.getElementById('spPreviewCue');
      if (cue) applySubPreview(cue);
    });
    pv.addEventListener('change', (e) => {
      if (e.target.closest('input[type="range"][data-sub]')) { subStylePersist.flush(); return; }
      const cb = e.target.closest('input[type="checkbox"][data-sub]');
      if (cb) {
        subStyle[cb.dataset.sub] = cb.checked;
        saveSubStyle(); applySubStyle(); renderCCMenu();
      }
    });
  }
  let mainWindowMaximized = false;
  async function toggleFullscreen(force) {
    if (!appWindow) return;
    let maxed = !!mainWindowMaximized;
    try {
      if (typeof appWindow.isMaximized === 'function') maxed = !!(await appWindow.isMaximized());
    } catch {}
    const next = force === undefined ? !maxed : !!force;
    if (next === maxed) {
      mainWindowMaximized = maxed;
      P.isFs = maxed && currentMode === 'player';
      applyFullscreenUi();
      return;
    }
    windowTransitionUntil = performance.now() + 800;
    try {
      if (next) await appWindow.maximize();
      else await appWindow.unmaximize();
    } catch {}
    mainWindowMaximized = next;
    P.isFs = next && currentMode === 'player';
    applyFullscreenUi();
    closePopovers();
    setTimeout(repositionOpenPopovers, 60);
    requestAnimationFrame(fitToolbarClusters);
    setTimeout(() => { syncFullscreenState(); fitToolbarClusters(); }, 90);
  }
  function applyFullscreenUi() {
    const pv = $('#playerView');
    if (pv) pv.classList.toggle('fs', !!P.isFs);
    const use = $('#fsIcon use');
    if (use) use.setAttribute('href', P.isFs ? '#i-fs-exit' : '#i-fullscreen');
    const btn = $('#fullscreenBtn');
    if (btn) btn.title = t(P.isFs ? 'exit_fullscreen' : 'fullscreen');
    $$('#app [data-win="max"] use').forEach((u) => u.setAttribute('href', (P.isFs || mainWindowMaximized) ? '#i-restore' : '#i-max'));
  }
  async function syncFullscreenState() {
    if (!appWindow) return;
    try {
      if (IS_SETTINGS_WINDOW) {
        const maxed = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => false) : false;
        $$('#settingsView [data-win="max"] use').forEach((u) => u.setAttribute('href', maxed ? '#i-restore' : '#i-max'));
        document.documentElement.classList.toggle('is-maximized', !!maxed);
        return;
      }
      let maxed = !!mainWindowMaximized;
      if (typeof appWindow.isMaximized === 'function') {
        try { maxed = !!(await appWindow.isMaximized()); } catch {}
      }
      mainWindowMaximized = maxed;
      const fsNow = maxed && currentMode === 'player' && winMode === 'normal';
      if (fsNow !== !!P.isFs) { P.isFs = fsNow; applyFullscreenUi(); }
      $$('#homeView [data-win="max"] use, #playerView [data-win="max"] use').forEach((u) => u.setAttribute('href', (mainWindowMaximized || !!P.isFs) ? '#i-restore' : '#i-max'));
    } catch {}
  }
  async function toggleChromeFullscreen() {
    if (!appWindow) return;
    try {
      if (IS_SETTINGS_WINDOW) {
        const wasMax = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => false) : false;
        if (wasMax) await appWindow.unmaximize();
        else await appWindow.maximize();
        const maxed = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => !wasMax) : !wasMax;
        $$('#settingsView [data-win="max"] use').forEach((u) => u.setAttribute('href', maxed ? '#i-restore' : '#i-max'));
        document.documentElement.classList.toggle('is-maximized', !!maxed);
        return;
      }
    } catch {}
    if (currentMode === 'player') {
      await toggleFullscreen();
      return;
    }
    try {
      windowTransitionUntil = performance.now() + 800;
      await appWindow.toggleMaximize();
      const maxed = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => !mainWindowMaximized) : !mainWindowMaximized;
      mainWindowMaximized = !!maxed;
      applyFullscreenUi();
    } catch {}
  }
  // ---------------------------------------------------------------- modals
  function openModal(html) {
    const root = $('#modalRoot');
    if (!root._returnFocus) {
      const ae = document.activeElement;
      if (ae && ae !== document.body && !root.contains(ae) && typeof ae.focus === 'function') root._returnFocus = ae;
    }
    root.innerHTML = `<div class="modal-back" data-modal-back><div class="modal">${html}</div></div>`;
    initSegIndicators(root);
    enableDialogDrag(root.querySelector('.ssd'));
    wakeUi();
  }
  function restoreModalReturnFocus(root) {
    const target = root._returnFocus;
    root._returnFocus = null;
    if (target && target.isConnected && typeof target.focus === 'function') {
      try { target.focus({ preventScroll: true }); } catch { try { target.focus(); } catch {} }
    }
  }
  function swapModal(html) {
    const root = $('#modalRoot');
    const back = root.querySelector('.modal-back');
    const modal = back && !back.classList.contains('is-closing') ? back.querySelector('.modal') : null;
    if (modal) {
      root._lockCloseUntil = 0;
      modal.innerHTML = html;
      initSegIndicators(back);
      enableDialogDrag(back.querySelector('.ssd'));
      wakeUi();
      return;
    }
    openModal(html);
  }
  function enableDialogDrag(dlg) {
    if (!dlg) return;
    const head = dlg.querySelector('.ssd-head');
    if (!head) return;
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, input, select')) return;
      const r = dlg.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY, left0 = r.left, top0 = r.top;
      dlg.style.position = 'fixed'; dlg.style.margin = '0'; dlg.style.transform = 'none';
      dlg.style.left = left0 + 'px'; dlg.style.right = 'auto'; dlg.style.top = top0 + 'px';
      try { head.setPointerCapture(e.pointerId); } catch {}
      const move = (ev) => {
        ev.preventDefault();
        const maxX = Math.max(8, window.innerWidth - dlg.offsetWidth - 8);
        const maxY = Math.max(8, window.innerHeight - dlg.offsetHeight - 8);
        dlg.style.left = Math.max(8, Math.min(maxX, left0 + ev.clientX - startX)) + 'px';
        dlg.style.top = Math.max(8, Math.min(maxY, top0 + ev.clientY - startY)) + 'px';
      };
      const up = () => {
        try { head.releasePointerCapture(e.pointerId); } catch {}
        head.removeEventListener('pointermove', move);
        head.removeEventListener('pointerup', up);
        head.removeEventListener('pointercancel', up);
      };
      head.addEventListener('pointermove', move);
      head.addEventListener('pointerup', up);
      head.addEventListener('pointercancel', up);
    });
  }
  function closeModal() {
    pendingResume = null;
    const root = $('#modalRoot');
    const back = root.querySelector('.modal-back');
    if (back) {
      back.classList.add('is-closing');
      setTimeout(() => { if (root.querySelector('.modal-back.is-closing') === back) root.innerHTML = ''; }, 150);
    } else {
      root.innerHTML = '';
    }
    restoreModalReturnFocus(root);
    wakeUi();
  }
  function closeModalImmediate() {
    pendingResume = null;
    const root = $('#modalRoot');
    root.innerHTML = '';
    restoreModalReturnFocus(root);
  }
  function syncSubStyleUi(root) {
    if (!root) return;
    const s = subStyle;
    root.querySelectorAll('[data-sd]').forEach((b) => {
      const a = b.dataset.sd;
      if (a === 'preset') b.classList.toggle('is-sel', s.preset === b.dataset.val);
      else if (a === 'size') b.classList.toggle('is-sel', Number(s.size) === Number(b.dataset.val));
      else if (a === 'colour') b.classList.toggle('is-sel', String(b.dataset.hex).toLowerCase() === String(s.hex || '').toLowerCase());
      else if (a === 'edge') b.classList.toggle('is-sel', s.edge === b.dataset.val);
      else if (a === 'anchor') b.classList.toggle('is-sel', s.anchor === b.dataset.val);
      else if (a === 'strength') { b.classList.toggle('is-sel', s.strength === b.dataset.val); b.disabled = s.edge === 'off'; }
      else if (a === 'back') {
        b.classList.toggle('is-on', !!s.backplate);
        b.setAttribute('aria-checked', s.backplate ? 'true' : 'false');
        const st = b.parentElement && b.parentElement.querySelector('.sp-state');
        if (st) st.textContent = s.backplate ? t('on') : t('off');
      }
    });
    root.querySelectorAll('[data-sd="strength"]').forEach((b) => {
      const row = b.closest('.sp-row');
      if (row) row.classList.toggle('is-disabled', s.edge === 'off');
    });
    root.querySelectorAll('.sp-seg').forEach((seg) => updateSegIndicator(seg));
    root.querySelectorAll('input[data-sub]').forEach((r) => {
      if (r.type === 'checkbox') { r.checked = !!s[r.dataset.sub]; return; }
      const k = r.dataset.sub;
      const val = Number(s[k] == null ? 0 : s[k]);
      if (document.activeElement !== r) r.value = String(val);
      if (k === 'bpOpacity') r.disabled = !s.backplate;
      const wrap = r.closest('.sp-slider');
      const v = wrap && wrap.querySelector('.sp-val');
      if (v) v.textContent = val + ' %';
    });
    root.querySelectorAll('.sp-swatches').forEach((w) => {
      const sv = w.querySelector('.sp-swval');
      if (sv) sv.textContent = subColourLabel(s.colour || 'White');
    });
    const fontPick = root.querySelector('#ssdFont');
    if (fontPick) setPickValue(fontPick, s.font || 'Segoe UI Semibold');
    const cue = root.querySelector('#ssdCue');
    if (cue) applySubPreview(cue);
  }
  function showSubStyleDialog() {
    const s = subStyle;
    const colours = [['White', '#FFFFFF'], ['Cream', '#FFF1D6'], ['Soft Yellow', '#FFE27A'], ['Cyan', '#9EEBFF'], ['Soft Green', '#B8F5C8']];
    const presets = [['balanced', 'sub_preset_balanced'], ['safe', 'sub_preset_safe'], ['clean', 'sub_preset_clean']];
    const html = `<section class="ssd" role="dialog" aria-modal="true" aria-labelledby="ssdTitle">
      <header class="ssd-head"><h2 id="ssdTitle">${esc(t('subs_style_label'))}</h2><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="ssd-body">
        <div class="sp-preview ssd-preview"><div class="sp-pv-half sp-pv-bright"></div><div class="sp-pv-half sp-pv-dark"></div><div class="sp-pv-cue"><span id="ssdCue">${esc(t('sub_preview_1'))}<br>${esc(t('sub_preview_2'))}</span></div><span class="sp-pv-tag"><i></i>${esc(t('sub_live_preview'))}</span></div>
        <section class="sp-sec"><h3>${esc(t('sub_style'))}</h3>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_preset'))}</span><div class="sp-seg">${presets.map(([v, k]) => `<button class="${s.preset === v ? 'is-sel' : ''}" data-sd="preset" data-val="${v}">${esc(t(k))}</button>`).join('')}</div></div>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_size'))}</span><div class="sp-seg sp-seg-size">${[80, 100, 125, 150, 175, 200].map((v) => `<button class="${s.size === v ? 'is-sel' : ''}" data-sd="size" data-val="${v}">${v}</button>`).join('')}</div></div>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_font'))}</span>${pickHtml('ssdFont', [['Segoe UI Semibold', 'Segoe UI Semibold'], ['Arial', 'Arial'], ['Verdana', 'Verdana']], s.font || 'Segoe UI Semibold', 'sp-pick')}</div>
          <div class="sp-row sp-row-colour"><span class="sp-lab">${esc(t('sub_colour'))}</span><div class="sp-swatches">${colours.map(([name, hex]) => `<button class="sp-swbtn ${s.hex === hex ? 'is-sel' : ''}" data-sd="colour" data-hex="${hex}" data-name="${escAttr(name)}" title="${escAttr(subColourLabel(name))}"><span class="sp-dot" style="background:${hex}"></span></button>`).join('')}<span class="sp-swval">${esc(subColourLabel(s.colour))}</span></div></div>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_opacity'))}</span><div class="sp-slider"><input class="sp-range" type="range" min="50" max="100" step="5" value="${s.opacity}" data-sub="opacity"><span class="sp-val">${s.opacity} %</span></div></div>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_edge'))}</span><div class="sp-seg">${[['shadow', 'sub_edge_shadow'], ['outline', 'sub_edge_outline'], ['off', 'sub_edge_off']].map(([v, k]) => `<button class="${s.edge === v ? 'is-sel' : ''}" data-sd="edge" data-val="${v}">${esc(t(k))}</button>`).join('')}</div></div>
          <div class="sp-row ${s.edge === 'off' ? 'is-disabled' : ''}"><span class="sp-lab">${esc(t('sub_strength'))}</span><div class="sp-seg">${[['thin', 'sub_strength_thin'], ['normal', 'sub_strength_normal'], ['thick', 'sub_strength_thick']].map(([v, k]) => `<button class="${s.strength === v ? 'is-sel' : ''}" data-sd="strength" data-val="${v}" ${s.edge === 'off' ? 'disabled' : ''}>${esc(t(k))}</button>`).join('')}</div></div>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_backplate'))}</span><div class="sp-back"><button class="sp-switch ${s.backplate ? 'is-on' : ''}" data-sd="back" role="switch" aria-checked="${s.backplate ? 'true' : 'false'}"></button><span class="sp-state">${esc(s.backplate ? t('on') : t('off'))}</span><div class="sp-slider"><input class="sp-range" type="range" min="0" max="100" step="5" value="${s.bpOpacity}" data-sub="bpOpacity" ${s.backplate ? '' : 'disabled'}><span class="sp-val">${s.bpOpacity} %</span></div></div></div>
        </section>
        <section class="sp-sec"><h3>${esc(t('sub_position'))}</h3>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_anchor'))}</span><div class="sp-seg">${[['lower', 'sub_anchor_lower'], ['middle', 'sub_anchor_middle'], ['upper', 'sub_anchor_upper']].map(([v, k]) => `<button class="${s.anchor === v ? 'is-sel' : ''}" data-sd="anchor" data-val="${v}">${esc(t(k))}</button>`).join('')}</div></div>
          <div class="sp-row"><span class="sp-lab">${esc(t('sub_height'))}</span><div class="sp-slider"><input class="sp-range" type="range" min="0" max="70" step="2" value="${s.lift}" data-sub="lift"><span class="sp-val">${s.lift} %</span></div></div>
        </section>
      </div>
      <footer class="ssd-foot"><button class="btn secondary" type="button" data-sd="reset">${esc(t('sub_reset'))}</button><button class="btn primary" type="button" data-close-modal>${esc(t('close'))}</button></footer>
    </section>`;
    openModal(html);
    initSegIndicators($('#modalRoot'));
    const cue = $('#ssdCue');
    if (cue) applySubPreview(cue);
  }
  function bindModalRoot() {
    $('#modalRoot').addEventListener('click', (e) => {
      if (e.target.closest('[data-close-modal]')) { closeModal(); return; }
      if (e.target.hasAttribute('data-modal-back')) {
        if (Date.now() < ($('#modalRoot')._lockCloseUntil || 0)) return;
        closeModal(); return;
      }
      const modalPickBtn = e.target.closest('.pb-pick:not(.ct-pick) .pb-pick-btn');
      if (modalPickBtn) {
        e.preventDefault();
        e.stopPropagation();
        const wrap = modalPickBtn.closest('.pb-pick');
        const menu = wrap && wrap.querySelector('.pb-pick-menu');
        if (!menu) return;
        const opening = menu.hidden;
        $$('.pb-pick-menu', $('#modalRoot')).forEach((m) => { m.hidden = true; const b = m.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (b) b.setAttribute('aria-expanded', 'false'); });
        menu.hidden = !opening;
        modalPickBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
        return;
      }
      const modalPickOpt = e.target.closest('.pb-pick:not(.ct-pick) .pb-pick-opt');
      if (modalPickOpt) {
        const wrap = modalPickOpt.closest('.pb-pick');
        if (!wrap) return;
        const val = modalPickOpt.dataset.pickOpt || '';
        const main = modalPickOpt.querySelector('.pb-opt-main');
        const label = modalPickOpt.dataset.pickLabel || main?.textContent || val;
        const optHtml = main && main.querySelector('.q-val') ? main.innerHTML : '';
        setPickValue(wrap, val, label, optHtml);
        if (wrap.dataset.disp) {
          const v = viewState();
          v[wrap.dataset.disp] = val;
          applyDisplayView();
          showDisplayDialog();
          return;
        }
        if (wrap.id === 'ssdFont') {
          subStyle.font = val;
          subStyle.preset = null;
          saveSubStyle();
          applySubStyle();
          const cue = $('#ssdCue');
          if (cue) applySubPreview(cue);
        }
        return;
      }
      const toolCard = e.target.closest('[data-tool]');
      if (toolCard) {
        if (toolCard.disabled) return;
        const id = toolCard.dataset.tool;
        if (id === 'url') showUrlDialog();
        else if (id === 'trim') showTrimDialog();
        else if (id === 'mp3') showMp3Dialog();
        else if (id === 'transcribe') showTranscribeDialog();
        else if (id === 'display') showDisplayDialog();
        else if (id === 'gif') showGifDialog();
        return;
      }
      if (e.target.closest('[data-tool-back]')) { showToolsDialog(); return; }
      if (e.target.closest('[data-url-open]')) { submitUrlDialog(); return; }
      if (e.target.closest('[data-run-trim]')) { submitTrimDialog(); return; }
      if (e.target.closest('[data-run-gif]')) { submitGifDialog(); return; }
      if (e.target.closest('[data-run-mp3]')) { submitMp3Dialog(); return; }
      if (e.target.closest('[data-run-transcribe]')) { submitTranscribeDialog(); return; }
      const dz = e.target.closest('[data-disp-zoom]');
      if (dz) { const v = viewState(); setViewZoom((Number(v.zoom) || 0) + parseFloat(dz.dataset.dispZoom), { silent: true, all: true }); showDisplayDialog(); return; }
      const dt = e.target.closest('[data-disp-toggle]');
      if (dt) { const v = viewState(); const key = dt.dataset.dispToggle; v[key] = !v[key]; applyDisplayView(); showDisplayDialog(); return; }
      if (e.target.closest('[data-disp-fit]')) { fitWindowToVideo(); closeModal(); return; }

      if (e.target.closest('[data-disp-reset]')) { resetDisplayView(true); showDisplayDialog(); return; }
      if (e.target.closest('[data-job-cancel]')) {
        if (activeToolJob && activeToolJob.running) {
          activeToolJob.statusText = t('canceling');
          const st = document.getElementById('jobStatus'); if (st) st.textContent = activeToolJob.statusText;
          invoke('tool_cancel', { jobId: activeToolJob.id }).catch(() => {});
        }
        return;
      }
      if (e.target.closest('[data-job-open]')) {
        if (activeToolJob && activeToolJob.result) invoke('open_in_explorer', { path: activeToolJob.result }).catch(() => {});
        return;
      }
      if (e.target.closest('[data-job-retry]')) {
        if (activeToolJob && activeToolJob.cmd) {
          const j = activeToolJob;
          runToolJob(j.titleKey, j.cmd, j.args);
        }
        return;
      }
      if (e.target.closest('[data-job-copy]')) {
        if (activeToolJob && activeToolJob.errorDetail) {
          try { navigator.clipboard.writeText(activeToolJob.errorDetail).catch(() => {}); } catch {}
        }
        return;
      }
      const sd = e.target.closest('[data-sd]');
      if (sd) {
        const a = sd.dataset.sd;
        if (a === 'preset') {
          const presets = {
            balanced: { preset: 'balanced', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'shadow', strength: 'normal', backplate: false, bpOpacity: 65 },
            safe: { preset: 'safe', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'outline', strength: 'normal', backplate: true, bpOpacity: 65 },
            clean: { preset: 'clean', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'off', strength: 'normal', backplate: false, bpOpacity: 65 },
          };
          Object.assign(subStyle, presets[sd.dataset.val] || presets.balanced);
        } else if (a === 'size') { subStyle.size = parseInt(sd.dataset.val, 10); subStyle.preset = null; }
        else if (a === 'colour') { subStyle.colour = sd.dataset.name; subStyle.hex = sd.dataset.hex; subStyle.preset = null; }
        else if (a === 'edge') { subStyle.edge = sd.dataset.val; subStyle.preset = null; }
        else if (a === 'strength') { subStyle.strength = sd.dataset.val; subStyle.preset = null; }
        else if (a === 'back') { subStyle.backplate = !subStyle.backplate; subStyle.preset = null; }
        else if (a === 'anchor') { subStyle.anchor = sd.dataset.val; subStyle.preset = null; }
        else if (a === 'reset') {
          const prev = Object.assign({}, subStyle);
          Object.assign(subStyle, { preset: 'balanced', colour: 'White', hex: '#FFFFFF', opacity: 100, edge: 'shadow', strength: 'normal', backplate: false, bpOpacity: 65, size: 100, font: 'Segoe UI Semibold', anchor: 'lower', lift: 0, assOverride: true });
          saveSubStyle(); applySubStyle(); syncSubStyleUi($('#modalRoot'));
          showUndoToast(t('sub_reset_done'), () => {
            const keepDelay = subStyle.delay;
            Object.assign(subStyle, prev);
            subStyle.delay = keepDelay;
            saveSubStyle(); applySubStyle(); syncSubStyleUi($('#modalRoot'));
          });
          return;
        } else if (a === 'close') { closeModal(); return; }
        saveSubStyle(); applySubStyle(); syncSubStyleUi($('#modalRoot'));
        return;
      }
      const choice = e.target.closest('[data-choice]');
      if (choice) {
        const fn = pendingResume;
        pendingResume = null;
        closeModal();
        if (fn) fn(choice.dataset.choice === 'resume' ? pendingResumePos : 0);
        return;
      }
      const tab = e.target.closest('[data-mi-tab]');
      if (tab) {
        const root = $('#modalRoot');
        const activePanel = root.querySelector('[data-mi-panel]:not([hidden])');
        if (activePanel) activePanel.classList.remove('is-in');
        switchMediaInfoTab(root, tab);
        return;
      }
      if (e.target.closest('[data-copy-details]')) {
        copyText(infoCopyText || '').then((ok) => { if (ok) toast(esc(t('details_copied'))); });
        return;
      }
      const licBtn = e.target.closest('[data-lic-id]');
      if (licBtn) {
        e.preventDefault();
        openLicenceDetail(licBtn.dataset.licId, licBtn.dataset.licKind);
        return;
      }
      if (e.target.closest('[data-lic-back]')) { showLicences(); return; }
      const copyLink = e.target.closest('[data-copy-url]');
      if (copyLink) {
        e.preventDefault();
        copyText(copyLink.dataset.copyUrl || '').then((ok) => { if (ok) toast(esc(t('lic_link_copied'))); });
      }
    });
    $('#modalRoot').addEventListener('input', (e) => {
      const r = e.target.closest('.ssd [data-sub]');
      if (!r || r.type === 'checkbox') return;
      const key = r.dataset.sub;
      const val = parseInt(r.value, 10);
      subStyle[key] = val;
      subStyle.preset = null;
      subStylePersist.schedule();
      subStylePreviewRaf.request();
      const wrap = r.closest('.sp-slider');
      const valNode = wrap && wrap.querySelector('.sp-val');
      if (valNode) valNode.textContent = val + ' %';
      const cue = $('#ssdCue');
      if (cue) applySubPreview(cue);
    });
    $('#modalRoot').addEventListener('change', (e) => {
      if (e.target.closest('.ssd input[type="range"][data-sub]')) { subStylePersist.flush(); return; }
      const disp = e.target.closest('.disp-select');
      if (disp) { const v = viewState(); v[disp.dataset.disp] = disp.value; applyDisplayView(); return; }
      const sel = e.target.closest('.ssd #ssdFont');
      if (sel) { subStyle.font = sel.value; subStyle.preset = null; saveSubStyle(); applySubStyle(); const cue = $('#ssdCue'); if (cue) applySubPreview(cue); return; }
      const cb = e.target.closest('.ssd input[type="checkbox"][data-sub]');
      if (cb) { subStyle[cb.dataset.sub] = cb.checked; saveSubStyle(); applySubStyle(); }
    });
  }
  let infoCopyText = '';
  function copyText(text) {
    if (!text) return Promise.resolve(false);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
      }
    } catch {}
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
  let pendingResume = null, pendingResumePos = 0;
  function showResumeDialog(item, pos, cb) {
    pendingResume = cb; pendingResumePos = pos;
    const name = item.name || baseName(item.path);
    const html = `<section class="rdlg" role="dialog" aria-modal="true" aria-labelledby="resumeTitle">
      <div class="rdlg-head">
        <div class="rdlg-icon"><svg class="ic"><use href="#i-resume"/></svg></div>
        <div class="rdlg-text">
          <h1 id="resumeTitle">${esc(t('resume_from', { t: '' }).trim())} <span class="stamp">${esc(fmtTime(pos))}</span></h1>
          <div class="rdlg-file" title="${escAttr(name)}">${esc(name)}</div>
        </div>
      </div>
      <div class="rdlg-actions">
        <button class="rdlg-btn primary" type="button" data-choice="resume"><svg class="ic"><use href="#i-play"/></svg>${esc(t('resume_continue'))}</button>
        <button class="rdlg-btn secondary" type="button" data-choice="begin"><svg class="ic"><use href="#i-restart"/></svg>${esc(t('start_beginning'))}</button>
      </div>
      <div class="rdlg-esc"><kbd>Esc</kbd><span>${esc(t('esc_dismiss'))}</span></div>
    </section>`;
    openModal(html);
  }
  function markWhatsNewSeen() {
    try { store.set('reyna.whatsnew.seen', String(APP_VERSION || APP_VERSION_FALLBACK || '')); } catch {}
  }
  function scheduleAutoWhatsNew() {
    setTimeout(() => {
      if (IS_SETTINGS_WINDOW) return;
      const root = $('#modalRoot');
      if (root && root.children.length) {
        setTimeout(() => { if (root && !root.children.length) showWhatsNew(); }, 1200);
      } else {
        showWhatsNew();
      }
    }, 500);
  }
  function maybeShowWhatsNewAfterUpdate() {
    try {
      if (IS_SETTINGS_WINDOW) return;
      const current = String(APP_VERSION || APP_VERSION_FALLBACK || '');
      if (!current) return;
      const seenRaw = store.get('reyna.whatsnew.seen', '');
      const seen = typeof seenRaw === 'string' ? seenRaw : '';
      if (!seen) {
        store.set('reyna.whatsnew.seen', current);
        if (hadPriorAppData) scheduleAutoWhatsNew();
        return;
      }
      if (seen === current) return;
      store.set('reyna.whatsnew.seen', current);
      scheduleAutoWhatsNew();
    } catch {}
  }
  function showWhatsNew() {
    markWhatsNewSeen();
    const sections = [
      ['wn_player', ['wn_p1', 'wn_p2', 'wn_p3']],
      ['wn_subtitles', ['wn_s1', 'wn_s2', 'wn_s3']],
      ['wn_settings', ['wn_f1', 'wn_f2', 'wn_f3']],
    ];
    const html = `<section class="wn-dlg" role="dialog" aria-modal="true" aria-labelledby="wnTitle">
      <header class="wn-bar"><span class="wn-title" id="wnTitle">${esc(t('whats_title'))}</span><button class="wn-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="wn-body">
        <div class="wn-date">${esc('Reyna ' + appVersionLabel())}</div>
        ${sections.map(([titleKey, items]) => `<div class="wn-section"><h3 class="wn-sec-title">${esc(t(titleKey))}</h3><ul class="wn-list">${items.map((k) => `<li>${esc(t(k))}</li>`).join('')}</ul></div>`).join('')}
      </div>
      <footer class="wn-foot"><button class="wn-close" type="button" data-close-modal>${esc(t('close'))}</button></footer>
    </section>`;
    openModal(html);
  }

  const TB_MAX_SIDE = 8;
  const TB_ALL = ['queue', 'tracks', 'volume', 'skipback', 'prev', 'play', 'next', 'skipfwd', 'cc', 'speed', 'snapshot', 'originalsize', 'copyframe', 'record', 'mini-player', 'loop', 'media-info', 'tools', 'settings', 'openfile', 'fullscreen'];
  const TB_DEFAULT_LAYOUT = { left: ['queue', 'tracks', 'volume'], center: ['skipback', 'prev', 'play', 'next', 'skipfwd'], right: ['cc', 'speed', 'snapshot', 'settings', 'fullscreen'] };
  const TB_MINIMAL_LAYOUT = { left: ['volume'], center: ['skipback', 'play', 'skipfwd'], right: ['cc', 'settings', 'fullscreen'] };
  const TB_LABEL_KEYS = { queue: 'tb_queue', tracks: 'tb_tracks', volume: 'tb_volume', skipback: 'tb_skipback', prev: 'previous', play: 'play', next: 'next', skipfwd: 'tb_skipfwd', cc: 'tb_cc', speed: 'tb_speed', snapshot: 'tb_snapshot', originalsize: 'original_size', copyframe: 'copy_frame', record: 'tb_record', 'mini-player': 'tb_mini_player', loop: 'tb_loop', 'media-info': 'tb_media_info', tools: 'extras_menu', settings: 'settings', openfile: 'open_file', fullscreen: 'tb_fullscreen' };
  const TB_ICON = { queue: 'i-queue', tracks: 'i-tracks', volume: 'i-volume', skipback: 'i-skipback', prev: 'i-prev', play: 'i-play', next: 'i-next', skipfwd: 'i-skipfwd', cc: 'i-cc', snapshot: 'i-camera', originalsize: 'i-spot-in', copyframe: 'i-copy', record: 'i-record', 'mini-player': 'i-mini', loop: 'i-loop', 'media-info': 'i-info', tools: 'i-sliders', settings: 'i-gear', openfile: 'i-open-file', fullscreen: 'i-fullscreen' };
  const TB_EXISTING = { queue: '#queueBtn', tracks: '#tracksBtn', volume: '#volCtl', skipback: '#skipBackBtn', prev: '#prevBtn', play: '#playBtn', next: '#nextBtn', skipfwd: '#skipFwdBtn', cc: '#ccBtn', speed: '.speed-ctl', snapshot: '#snapshotBtn', fullscreen: '#fullscreenBtn' };
  function tbLabel(id) { return t(TB_LABEL_KEYS[id] || id); }
  function tbCloneLayout(layout) {
    return { left: (layout && layout.left ? layout.left : []).slice(), center: (layout && layout.center ? layout.center : []).slice(), right: (layout && layout.right ? layout.right : []).slice() };
  }
  function tbNormalizeLayout(raw) {
    if (!raw || typeof raw !== 'object') return tbCloneLayout(TB_DEFAULT_LAYOUT);
    const legacy = !Array.isArray(raw.center) && (Array.isArray(raw.left) || Array.isArray(raw.right));
    let src = raw;
    if (legacy) {
      src = {
        left: [...(Array.isArray(raw.left) ? raw.left : []), 'volume'],
        center: TB_DEFAULT_LAYOUT.center.slice(),
        right: ['cc', ...(Array.isArray(raw.right) ? raw.right : []), 'settings', 'fullscreen'],
      };
    }
    const out = { left: [], center: [], right: [] };
    const seen = new Set();
    ['left', 'center', 'right'].forEach((side) => {
      const list = Array.isArray(src[side]) ? src[side] : [];
      list.forEach((rawId) => {
        const id = rawId === 'more' ? 'settings' : rawId;
        if (!TB_ALL.includes(id) || seen.has(id) || out[side].length >= TB_MAX_SIDE) return;
        seen.add(id);
        out[side].push(id);
      });
    });
    if (!seen.size) return tbCloneLayout(TB_DEFAULT_LAYOUT);
    return out;
  }
  function tbCustomLayout() {
    const raw = settings.toolbarLayout;
    if (raw && typeof raw === 'object' && (Array.isArray(raw.left) || Array.isArray(raw.center) || Array.isArray(raw.right))) return tbNormalizeLayout(raw);
    return tbCloneLayout(TB_DEFAULT_LAYOUT);
  }
  function tbBuiltinLayout(preset) { return tbCloneLayout(preset === 'minimal' ? TB_MINIMAL_LAYOUT : TB_DEFAULT_LAYOUT); }
  function tbProfileLayout(preset) {
    if (preset === 'minimal' || preset === 'default') return tbBuiltinLayout(preset);
    const map = settings.toolbarProfiles;
    const saved = map && typeof map === 'object' ? map.custom : null;
    if (saved && typeof saved === 'object' && (Array.isArray(saved.left) || Array.isArray(saved.center) || Array.isArray(saved.right))) return tbNormalizeLayout(saved);
    return tbCustomLayout();
  }
  function tbPresetLayout(preset) { return tbProfileLayout(preset); }
  function updateToolbarLabels() {
    const setLbl = (sel, key) => { const n = document.querySelector(sel); if (!n) return; const lbl = t(key); n.title = lbl; n.setAttribute('aria-label', lbl); };
    setLbl('#queueBtn', 'playqueue'); setLbl('#tracksBtn', 'tracks'); setLbl('#volCtl', 'tb_volume'); setLbl('#snapshotBtn', 'snapshot'); setLbl('#fullscreenBtn', P.isFs ? 'exit_fullscreen' : 'fullscreen'); setLbl('#ccBtn', 'subtitles');
    const spd = document.querySelector('.speed-ctl'); if (spd) { spd.title = t('tb_speed'); }
    $$('[data-tb-item]').forEach((n) => { const lbl = tbLabel(n.dataset.tbItem); n.title = lbl; n.setAttribute('aria-label', lbl); });
  }
  const TB_EXTRA = {};
  function ensureExtraTbButton(id) {
    let btn = TB_EXTRA[id] || document.querySelector(`#playerView .controls [data-tb-item="${id}"]`);
    if (btn) { TB_EXTRA[id] = btn; return btn; }
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'bare-btn'; btn.dataset.tbItem = id;
    btn.title = tbLabel(id); btn.setAttribute('aria-label', tbLabel(id));
    btn.innerHTML = `<svg class="ic"><use href="#${TB_ICON[id] || 'i-more'}"/></svg>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (id === 'mini-player') enterMiniPlayer();
      else if (id === 'media-info') showMediaInfo();
      else if (id === 'originalsize') originalVideoSize();
      else if (id === 'copyframe') copyFrame();
      else if (id === 'record') toggleRecording();
      else if (id === 'tools') showToolsDialog();
      else if (id === 'settings') { if (mediaIsYouTube(P.file)) toggleQualityPopover(btn); else openSettings('general'); }
      else if (id === 'openfile') openFileDialog();
      else if (id === 'loop') {
        P.loop = P.loop === 'off' ? 'all' : 'off';
        renderQueue(); renderMoreMenu(); osd(t(P.loop === 'off' ? 'loop_off' : 'loop_all'));
      }
    });
    TB_EXTRA[id] = btn;
    invalidateToolbarNaturals();
    return btn;
  }
  function tbBarEl(id) {
    const sel = TB_EXISTING[id];
    if (sel) return document.querySelector('#playerView .controls ' + sel);
    if (['mini-player', 'loop', 'media-info', 'originalsize', 'copyframe', 'record', 'tools', 'settings', 'openfile'].includes(id)) return ensureExtraTbButton(id);
    return null;
  }
  function updateToolbarAvailability() {
    const audioNow = mediaIsAudio();
    const gifNow = !audioNow && mediaIsGif();
    const remoteNow = mediaIsRemote();
    const setDisabled = (id, off) => {
      const el = tbBarEl(id);
      if (!el) return;
      el.disabled = !!off;
      el.classList.toggle('is-unavailable', !!off);
      if (off) el.setAttribute('aria-disabled', 'true');
      else el.removeAttribute('aria-disabled');
    };
    setDisabled('cc', audioNow || gifNow);
    ['snapshot', 'originalsize', 'copyframe'].forEach((id) => setDisabled(id, audioNow));
    setDisabled('record', audioNow || gifNow || (remoteNow && !P.recording));
  }
  function applyToolbarCustomization() {
    invalidateToolbarNaturals();
    const layout = tbNormalizeLayout(tbProfileLayout(settings.toolbarPreset || 'default'));
    const clusters = {
      left: document.querySelector('#playerView .controls .cluster.left'),
      center: document.querySelector('#playerView .controls .cluster.center'),
      right: document.querySelector('#playerView .controls .cluster.right'),
    };
    const inLayout = new Set();
    ['left', 'center', 'right'].forEach((side) => layout[side].forEach((id) => inLayout.add(id)));
    TB_ALL.forEach((id) => { const el = tbBarEl(id); if (el) el.classList.toggle('tb-off', !inLayout.has(id)); });
    ['left', 'center', 'right'].forEach((side) => {
      const cluster = clusters[side];
      if (!cluster) return;
      layout[side].forEach((id) => { const el = tbBarEl(id); if (el) cluster.appendChild(el); });
    });
    if (clusters.left) TB_ALL.filter((id) => !inLayout.has(id)).forEach((id) => { const el = tbBarEl(id); if (el) clusters.left.appendChild(el); });
    const pvRoot = $('#playerView');
    if (pvRoot) {
      pvRoot.classList.remove('tb-compact', 'tb-minimal', 'tb-dense', 'tb-denser');
      const maxCount = Math.max(layout.left.length, layout.center.length, layout.right.length);
      pvRoot.classList.toggle('tb-dense', maxCount >= 6);
      pvRoot.classList.toggle('tb-denser', maxCount >= 9);
    }
    updatePrevNextState();
    requestAnimationFrame(fitToolbarClusters);
  }
  function clusterNaturalWidth(cluster) {
    cluster.style.transform = '';
    const cs = getComputedStyle(cluster);
    const gap = parseFloat(cs.columnGap) || parseFloat(cs.gap) || 0;
    const items = Array.from(cluster.children).filter((el) => !el.classList.contains('tb-off') && !el.hidden && getComputedStyle(el).display !== 'none');
    let natural = 0;
    items.forEach((el, idx) => {
      const ms = getComputedStyle(el);
      // offsetWidth is a layout size: it stays in CSS pixels under UI scale zoom, unlike getBoundingClientRect
      natural += el.offsetWidth + (parseFloat(ms.marginLeft) || 0) + (parseFloat(ms.marginRight) || 0);
      if (idx < items.length - 1) natural += gap;
    });
    return natural;
  }
  // Natural widths change only when the toolbar itself changes (layout, zoom, style, extra
  // buttons), never while the window edge is dragged. Measuring them every resize frame forced
  // a style and layout pass per frame, so cache them until something invalidates the toolbar.
  let tbNatCache = null;
  function invalidateToolbarNaturals() { tbNatCache = null; }
  function toolbarNaturals(controls) {
    if (tbNatCache) return tbNatCache;
    const pv = $('#playerView');
    const had = !!(pv && pv.classList.contains('tb-center-only'));
    if (pv && had) pv.classList.remove('tb-center-only');
    const clusters = Array.from(controls.querySelectorAll(':scope > .cluster'));
    const saved = clusters.map((c) => c.style.transform);
    clusters.forEach((c) => { c.style.transform = ''; });
    const nat = { left: 0, right: 0, center: 0, cg: 0, pad: 0 };
    clusters.forEach((c) => {
      const side = c.classList.contains('right') ? 'right' : c.classList.contains('left') ? 'left' : 'center';
      nat[side] = clusterNaturalWidth(c);
    });
    nat.cg = parseFloat(getComputedStyle(controls).columnGap) || 0;
    const bottom = $('#pBottom');
    if (bottom) { const bs = getComputedStyle(bottom); nat.pad = (parseFloat(bs.paddingLeft) || 0) + (parseFloat(bs.paddingRight) || 0); }
    clusters.forEach((c, i) => { c.style.transform = saved[i]; });
    if (pv && had) pv.classList.add('tb-center-only');
    tbNatCache = nat;
    return nat;
  }
  function fitToolbarClusters() {
    const rtl = document.documentElement.dir === 'rtl';
    const originFor = (side) => side === 'left' ? (rtl ? 'right center' : 'left center') : side === 'right' ? (rtl ? 'left center' : 'right center') : 'center center';
    const controls = currentMode === 'player' ? document.querySelector('#playerView .controls') : null;
    if (controls) {
      const pv = $('#playerView');
      const nat = toolbarNaturals(controls);
      const maxSide = Math.max(nat.left, nat.right);
      const wasCollapsed = !!(pv && pv.classList.contains('tb-center-only'));
      let narrow = false;
      if (pv) {
        const availSide = (controls.clientWidth - nat.center - nat.cg * 2) / 2;
        const worst = maxSide > 0 ? (availSide > 0 ? availSide / maxSide : 0) : 1;
        narrow = worst < (wasCollapsed ? 0.68 : 0.6);
      }
      if (pv && narrow !== wasCollapsed) pv.classList.toggle('tb-center-only', narrow);
      controls.querySelectorAll(':scope > .cluster').forEach((cluster) => {
        const side = cluster.classList.contains('right') ? 'right' : cluster.classList.contains('left') ? 'left' : 'center';
        const natural = nat[side];
        if ((narrow && side !== 'center') || !natural) {
          if (cluster.style.transform) cluster.style.transform = '';
          return;
        }
        cluster.style.transformOrigin = originFor(side);
        const avail = cluster.clientWidth;
        const scale = avail > 0 && natural > avail + 1 ? Math.max(0.45, avail / natural) : 1;
        const tf = scale < 1 ? `scale(${scale})` : '';
        if (cluster.style.transform !== tf) cluster.style.transform = tf;
      });
      syncNormalWindowMin();
    }
    const stage = document.querySelector('#tbStage');
    if (stage) {
      bindToolbarPreviewScroll();
      const reset = stage.dataset.lanesReady !== '1';
      updateToolbarPreviewLanes(reset);
      stage.dataset.lanesReady = '1';
    }
  }
  function toolbarMinLogicalWidth() {
    const controls = document.querySelector('#playerView .controls');
    if (!controls) return WIN_MIN_W;
    const nat = toolbarNaturals(controls);
    const sideMax = Math.max(nat.left, nat.right);
    if (sideMax <= 0 && nat.center <= 0) return WIN_MIN_W;
    // grid is 1fr auto 1fr: both side columns must be as wide as the widest side cluster
    const needCss = (sideMax > 0 ? 2 * sideMax + nat.center + 2 * nat.cg : nat.center) + nat.pad + 8;
    return Math.ceil(needCss * uiK());
  }
  async function syncNormalWindowMin() {
    if (!appWindow || winMode !== 'normal' || currentMode !== 'player') return;
    if (!document.querySelector('#playerView .controls')) return;
    const w = Math.max(WIN_MIN_W, toolbarMinLogicalWidth());
    if (w === normalMinApplied) return;
    // While maximized the min size is deferred: setWindowMinSize skips and the next
    // fit after leaving fullscreen applies it.
    if (await setWindowMinSize(w, WIN_MIN_H)) normalMinApplied = w;
  }
  function updateToolbarPreviewLane(lane) {
    const wrap = lane.parentElement;
    const track = wrap && wrap.querySelector('.lane-bar');
    const thumb = track && track.querySelector('i');
    if (!track || !thumb) return;
    const max = lane.scrollWidth - lane.clientWidth;
    if (max <= 1) {
      lane.classList.remove('fade-left', 'fade-right');
      track.hidden = true;
      return;
    }
    lane.classList.toggle('fade-left', lane.scrollLeft > 1);
    lane.classList.toggle('fade-right', lane.scrollLeft < max - 1);
    track.hidden = false;
    const tw = track.clientWidth;
    if (tw <= 0) return;
    const w = Math.max(30, Math.round(tw * (lane.clientWidth / lane.scrollWidth)));
    thumb.style.width = w + 'px';
    const left = Math.round((lane.scrollLeft / max) * Math.max(0, tw - w));
    thumb.style.transform = `translateX(${left}px)`;
  }
  function updateToolbarPreviewLanes(reset) {
    const stage = document.querySelector('#tbStage');
    if (!stage) return;
    stage.querySelectorAll('.pcl-wrap > .pcl').forEach((lane) => {
      const max = lane.scrollWidth - lane.clientWidth;
      const overflowing = max > 1;
      const wasOverflowing = lane.dataset.overflow === '1';
      if (reset || (!wasOverflowing && overflowing)) {
        const key = lane.classList.contains('r') ? 'r' : lane.classList.contains('c') ? 'c' : 'l';
        lane.scrollLeft = overflowing ? key === 'r' ? max : key === 'c' ? Math.round(max / 2) : 0 : 0;
      } else if (!overflowing) {
        lane.scrollLeft = 0;
      }
      lane.dataset.overflow = overflowing ? '1' : '0';
      updateToolbarPreviewLane(lane);
    });
  }
  function bindToolbarPreviewScroll() {
    const stage = document.querySelector('#tbStage');
    if (!stage || stage.dataset.scrollBound === '1') return;
    stage.dataset.scrollBound = '1';
    stage.addEventListener('scroll', (e) => {
      const lane = e.target && e.target.closest ? e.target.closest('.pcl') : null;
      if (lane) updateToolbarPreviewLane(lane);
    }, true);
    stage.addEventListener('wheel', (e) => {
      const lane = e.target && e.target.closest ? e.target.closest('.pcl') : null;
      if (!lane) return;
      if (lane.scrollWidth <= lane.clientWidth + 1) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      lane.scrollLeft += e.deltaY;
    }, { passive: false });
    stage.addEventListener('pointerdown', (e) => {
      const track = e.target && e.target.closest ? e.target.closest('.lane-bar') : null;
      if (!track || e.button !== 0) return;
      const wrap = track.closest('.pcl-wrap');
      const lane = wrap && wrap.querySelector('.pcl');
      if (!lane) return;
      const max = lane.scrollWidth - lane.clientWidth;
      if (max <= 1) return;
      const tr = track.getBoundingClientRect();
      const thumb = track.querySelector('i');
      const th = thumb ? thumb.getBoundingClientRect() : tr;
      const travel = Math.max(1, tr.width - th.width);
      let grab = e.clientX - th.left;
      if (grab < 0 || grab > th.width) {
        grab = th.width / 2;
        const ratio = Math.max(0, Math.min(1, (e.clientX - tr.left - grab) / travel));
        lane.scrollLeft = ratio * max;
        updateToolbarPreviewLane(lane);
      }
      track.classList.add('is-dragging');
      try { track.setPointerCapture(e.pointerId); } catch {}
      const move = (ev) => {
        const ratio = Math.max(0, Math.min(1, (ev.clientX - tr.left - grab) / travel));
        lane.scrollLeft = ratio * max;
        updateToolbarPreviewLane(lane);
      };
      const up = () => {
        track.classList.remove('is-dragging');
        track.removeEventListener('pointermove', move);
        track.removeEventListener('pointerup', up);
        track.removeEventListener('pointercancel', up);
      };
      track.addEventListener('pointermove', move);
      track.addEventListener('pointerup', up);
      track.addEventListener('pointercancel', up);
      e.preventDefault();
      e.stopPropagation();
    });
  }
  function tbSpeedPreviewHtml(cls) {
    return `<span class="${cls} spd-ctl"><svg class="spd-ic"><use href="#i-chev2"/></svg><span>1×</span><svg class="spd-ic up"><use href="#i-chev2"/></svg></span>`;
  }
  function tbCardPreviewHtml(layout) {
    const item = (id) => {
      if (id === 'speed') return tbSpeedPreviewHtml('pspeed');
      if (id === 'volume') return '<span class="pvol"><svg class="pic"><use href="#i-volume"/></svg><span class="vtrk-p"><i></i><b></b></span></span>';
      if (id === 'play') return '<span class="pplay-p"><svg class="pic"><use href="#i-play"/></svg></span>';
      return `<span class="pbtn${id === 'cc' ? ' pcc' : ''}"><svg class="pic"><use href="#${TB_ICON[id] || 'i-more'}"/></svg></span>`;
    };
    return `<div class="pbar">
      <div class="pcl-wrap l"><div class="pcl l">${layout.left.map(item).join('')}</div><div class="lane-bar" hidden aria-hidden="true"><i></i></div></div>
      <div class="pcl-wrap c"><div class="pcl c">${layout.center.map(item).join('')}</div><div class="lane-bar" hidden aria-hidden="true"><i></i></div></div>
      <div class="pcl-wrap r"><div class="pcl r">${layout.right.map(item).join('')}</div><div class="lane-bar" hidden aria-hidden="true"><i></i></div></div>
    </div>`;
  }
  function tbDialogPreviewHtml(layout) {
    const item = (id) => {
      if (id === 'speed') return tbSpeedPreviewHtml('ct-pspeed edit');
      if (id === 'volume') return '<span class="ct-pvol"><svg class="ct-pic"><use href="#i-volume"/></svg><span class="ct-vtrk"><span class="ct-vfill"></span><span class="ct-vknob"></span></span></span>';
      if (id === 'play') return '<span class="ct-play"><svg class="ct-pic"><use href="#i-play"/></svg></span>';
      return `<span class="ct-pbtn edit"><svg class="ct-pic"><use href="#${TB_ICON[id] || 'i-more'}"/></svg></span>`;
    };
    return `<div class="ct-pbar">
      <div class="ct-pcl l">${layout.left.map(item).join('')}</div>
      <div class="ct-pcl c">${layout.center.map(item).join('')}</div>
      <div class="ct-pcl r">${layout.right.map(item).join('')}</div>
    </div>`;
  }
  function showCustomizeToolbar() {
    let activeProfile = settings.toolbarPreset || 'default';
    if (!['default', 'minimal', 'custom'].includes(activeProfile)) activeProfile = 'default';
    let draft = tbCloneLayout(tbProfileLayout(activeProfile));
    let initialDraft = JSON.stringify(draft);
    const profiles = ['default', 'minimal', 'custom'];
    const pickOpts = () => profiles.map((p) => {
      const on = p === activeProfile;
      return `<button type="button" class="pb-pick-opt ${on ? 'is-on' : ''}" data-ct-preset="${p}" role="option" aria-selected="${on ? 'true' : 'false'}"><span class="pb-opt-main">${esc(t('preset_' + p))}</span>${on ? '<svg class="ic pb-opt-check"><use href="#i-check"/></svg>' : ''}</button>`;
    }).join('');
    const html = `<section class="ct-dlg" role="dialog" aria-modal="true" aria-labelledby="ctTitle">
      <header class="ct-head">
        <h2 class="ct-title" id="ctTitle">${esc(t('ct_title'))}</h2>
        <div class="ct-profile-row">
          <span class="ct-profile-label" id="ctProfileLabel">${esc(t('ct_profile'))}</span>
          <div class="pb-pick ct-pick">
            <button class="pb-select pb-pick-btn ct-pick-btn" id="ctProfileBtn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="ctProfileLabel ctProfileVal"><span class="pb-pick-val" id="ctProfileVal">${esc(t('preset_' + activeProfile))}</span><svg class="ic chev"><use href="#i-chevron"/></svg></button>
            <div class="pb-pick-menu ct-pick-menu" id="ctProfileMenu" role="listbox" hidden>${pickOpts()}</div>
          </div>
        </div>
        <button class="ct-close" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ct-ic"><use href="#i-close"/></svg></button>
      </header>
      <p class="ct-cap">${esc(t('ct_saves_cap'))}</p>
      <div class="ct-editbar" id="ctBar" role="list" aria-label="${escAttr(t('toolbar_label'))}">
        <div class="ct-zone l" id="ctZoneLeft" role="group" aria-label="${escAttr(t('ct_left_cluster'))}"></div>
        <div class="ct-zone c" id="ctZoneCenter" role="group" aria-label="${escAttr(t('ct_center_cluster'))}"></div>
        <div class="ct-zone r" id="ctZoneRight" role="group" aria-label="${escAttr(t('ct_right_cluster'))}"></div>
      </div>
      <div class="ct-avail">
        <div class="ct-lane-label"><span>${esc(t('ct_available'))}</span></div>
        <div class="ct-avail-box" id="ctAvail" role="list" aria-label="${escAttr(t('ct_available'))}"></div>
      </div>
      <footer class="ct-dfoot">
        <button class="ct-dbtn-danger" id="ctReset" type="button">${esc(t('ct_reset_default'))}</button>
        <span class="ct-dsp"></span>
        <button class="ct-dbtn ghost" type="button" data-close-modal>${esc(t('ct_cancel'))}</button>
        <button class="ct-dbtn primary" id="ctDone" type="button">${esc(t('ct_done'))}</button>
      </footer>
    </section>`;
    openModal(html);
    const modal = document.querySelector('#modalRoot .ct-dlg');
    if (!modal) return;
    const availBox = modal.querySelector('#ctAvail');
    const zones = { left: modal.querySelector('#ctZoneLeft'), center: modal.querySelector('#ctZoneCenter'), right: modal.querySelector('#ctZoneRight') };
    const pickBtn = modal.querySelector('#ctProfileBtn');
    const pickMenu = modal.querySelector('#ctProfileMenu');
    const pickVal = modal.querySelector('#ctProfileVal');
    const chipIcon = (id) => id === 'speed' ? '<span class="ct-speedval">1×</span>' : `<svg class="ct-pic"><use href="#${TB_ICON[id] || 'i-more'}"/></svg>`;
    const capHtml = (id) => {
      const text = esc(tbLabel(id));
      return id === 'pip' ? text.replace(/ (в|in) /, '<br>$1 ') : text;
    };
    const barChip = (id, side) => `<span class="ct-chip ct-bchip" draggable="false" tabindex="0" role="listitem" data-tb-id="${id}" data-tb-from="${side}" aria-label="${escAttr(tbLabel(id))}" title="${escAttr(tbLabel(id))}"><span class="ct-tile">${chipIcon(id)}</span></span>`;
    const availChip = (id) => `<span class="ct-chip ct-achip ct-add" draggable="false" tabindex="0" role="listitem" data-tb-id="${id}" data-tb-from="avail" aria-label="${escAttr(tbLabel(id))}" title="${escAttr(tbLabel(id))}"><span class="ct-tile">${chipIcon(id)}</span><span class="ct-cap">${capHtml(id)}</span></span>`;
    const hiddenIds = () => TB_ALL.filter((id) => !draft.left.includes(id) && !draft.center.includes(id) && !draft.right.includes(id));
    const syncPick = () => {
      if (pickVal) pickVal.textContent = t('preset_' + activeProfile);
      if (pickMenu) pickMenu.innerHTML = pickOpts();
      if (pickBtn) pickBtn.setAttribute('aria-expanded', pickMenu && !pickMenu.hidden ? 'true' : 'false');
    };
    const renderDraft = () => {
      Object.keys(zones).forEach((side) => { if (zones[side]) zones[side].innerHTML = draft[side].map((id) => barChip(id, side)).join(''); });
      if (availBox) availBox.innerHTML = hiddenIds().map(availChip).join('');
      syncPick();
    };
    const markCustom = () => {
      if (activeProfile === 'custom') return;
      activeProfile = 'custom';
      syncPick();
    };
    const moveItem = (id, from, toSide, index) => {
      if (!TB_ALL.includes(id)) return false;
      const before = JSON.stringify(draft);
      const fromList = (from === 'left' || from === 'center' || from === 'right') ? draft[from] : null;
      const fromIdx = fromList ? fromList.indexOf(id) : -1;
      if (toSide === 'avail') {
        if (fromList && fromIdx >= 0) fromList.splice(fromIdx, 1);
        if (JSON.stringify(draft) !== before) markCustom();
        renderDraft();
        return true;
      }
      if (!draft[toSide]) return false;
      if (fromList !== draft[toSide] && draft[toSide].length >= TB_MAX_SIDE) {
        flashBoardLimit();
        return false;
      }
      if (fromList && fromIdx >= 0) fromList.splice(fromIdx, 1);
      let at = typeof index === 'number' ? index : draft[toSide].length;
      if (from === toSide && fromIdx >= 0 && fromIdx < at) at--;
      at = Math.max(0, Math.min(at, draft[toSide].length));
      draft[toSide].splice(at, 0, id);
      if (JSON.stringify(draft) !== before) markCustom();
      renderDraft();
      return true;
    };
    let boardLimitTimer = 0;
    const flashBoardLimit = () => {
      const bar = modal.querySelector('#ctBar');
      if (!bar) return;
      bar.classList.remove('ct-limit');
      void bar.offsetWidth;
      bar.classList.add('ct-limit');
      clearTimeout(boardLimitTimer);
      boardLimitTimer = setTimeout(() => bar.classList.remove('ct-limit'), 700);
    };
    const cleanupDrag = () => {
      $$('.ct-caret', modal).forEach((n) => n.remove());
      $$('.ct-chip.is-drag', modal).forEach((n) => n.classList.remove('is-drag'));
      modal.querySelectorAll('.ct-zone, #ctAvail').forEach((n) => n.classList.remove('ct-over'));
    };
    const placeCaret = (zone, index) => {
      let caret = zone.querySelector('.ct-caret');
      if (!caret) { caret = document.createElement('span'); caret.className = 'ct-caret'; caret.setAttribute('aria-hidden', 'true'); zone.appendChild(caret); }
      const chips = $$('.ct-chip', zone);
      let x = 4, y = 4;
      if (index < chips.length) { x = chips[index].offsetLeft - 5; y = chips[index].offsetTop; }
      else if (chips.length) { const last = chips[chips.length - 1]; x = last.offsetLeft + last.offsetWidth + 1; y = last.offsetTop; }
      caret.style.setProperty('top', Math.max(2, y) + 'px', 'important');
      caret.style.setProperty('height', '36px', 'important');
      caret.style.setProperty('transform', 'none', 'important');
      caret.style.left = Math.max(2, x) + 'px';
    };
    const dropTargetAt = (x, y) => {
      const el = document.elementFromPoint(x, y);
      if (!el) return null;
      if (el.closest('#ctAvail')) return { side: 'avail' };
      const zoneEl = el.closest('.ct-zone');
      if (!zoneEl && !el.closest('#ctBar')) return null;
      let zone = zoneEl;
      if (!zone) {
        const list = [zones.left, zones.center, zones.right].filter(Boolean);
        zone = list.reduce((best, z) => { const r = z.getBoundingClientRect(); const d = Math.abs(x - (r.left + r.right) / 2); return d < best.d ? { z, d } : best; }, { z: list[0], d: Infinity }).z;
      }
      if (!zone) return null;
      const side = zone.id === 'ctZoneLeft' ? 'left' : zone.id === 'ctZoneCenter' ? 'center' : 'right';
      const chips = $$('.ct-chip', zone);
      let idx = chips.length;
      if (chips.length) {
        let best = 0, bestD = Infinity;
        for (let i = 0; i < chips.length; i++) {
          const r = chips[i].getBoundingClientRect();
          const d = Math.hypot(x - (r.left + r.width / 2), (y - (r.top + r.height / 2)) * 2.2);
          if (d < bestD) { bestD = d; best = i; }
        }
        const br = chips[best].getBoundingClientRect();
        const rtl = document.documentElement.dir === 'rtl';
        const after = rtl ? x < br.left + br.width / 2 : x >= br.left + br.width / 2;
        idx = after ? best + 1 : best;
      }
      return { side, idx, zone };
    };
    renderDraft();
    if (pickBtn && pickMenu) {
      pickBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = pickMenu.hidden;
        $$('.pb-pick-menu').forEach((m) => { m.hidden = true; const pb = m.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (pb) pb.setAttribute('aria-expanded', 'false'); });
        pickMenu.hidden = !open;
        pickBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      pickMenu.addEventListener('click', (e) => {
        const opt = e.target.closest('[data-ct-preset]');
        if (!opt) return;
        activeProfile = opt.dataset.ctPreset;
        draft = tbCloneLayout(tbProfileLayout(activeProfile));
        initialDraft = JSON.stringify(draft);
        pickMenu.hidden = true;
        renderDraft();
      });
    }
    let ptrDrag = null;
    modal.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const chip = e.target.closest('.ct-chip[data-tb-id]');
      if (!chip) return;
      e.preventDefault();
      ptrDrag = { id: chip.dataset.tbId, from: chip.dataset.tbFrom, chip, startX: e.clientX, startY: e.clientY, active: false, side: null, idx: 0, pointerId: e.pointerId };
      try { modal.setPointerCapture(e.pointerId); } catch {}
    });
    modal.addEventListener('pointermove', (e) => {
      if (!ptrDrag || e.pointerId !== ptrDrag.pointerId) return;
      if (!ptrDrag.active) {
        if (Math.hypot(e.clientX - ptrDrag.startX, e.clientY - ptrDrag.startY) < 4) return;
        ptrDrag.active = true;
        document.body.classList.add('ct-dragging');
        const mr = document.querySelector('#modalRoot'); if (mr) mr._lockCloseUntil = Date.now() + 900;
      }
      cleanupDrag();
      ptrDrag.chip.classList.add('is-drag');
      const t = dropTargetAt(e.clientX, e.clientY);
      ptrDrag.side = null;
      ptrDrag.blocked = false;
      if (!t) return;
      if (t.side === 'avail') { availBox.classList.add('ct-over'); ptrDrag.side = 'avail'; return; }
      const fromList = ['left', 'center', 'right'].includes(ptrDrag.from) ? draft[ptrDrag.from] : null;
      if (fromList !== draft[t.side] && draft[t.side].length >= TB_MAX_SIDE) {
        ptrDrag.blocked = true;
        return;
      }
      t.zone.classList.add('ct-over');
      placeCaret(t.zone, t.idx);
      ptrDrag.side = t.side; ptrDrag.idx = t.idx;
    });
    const endPointerDrag = (e) => {
      if (!ptrDrag || (e && e.pointerId !== undefined && e.pointerId !== ptrDrag.pointerId)) return;
      const d = ptrDrag;
      ptrDrag = null;
      document.body.classList.remove('ct-dragging');
      if (d.chip) d.chip.classList.remove('is-drag');
      cleanupDrag();
      if (d.active && d.side) moveItem(d.id, d.from, d.side, d.idx);
      else {
        if (d.active && d.blocked) flashBoardLimit();
        renderDraft();
      }
    };
    modal.addEventListener('pointerup', endPointerDrag);
    modal.addEventListener('pointercancel', endPointerDrag);
    const focusChip = (id) => { const n = modal.querySelector(`.ct-chip[data-tb-id="${id}"]`); if (n) n.focus(); };
    modal.addEventListener('keydown', (e) => {
      const chip = e.target.closest('.ct-chip[data-tb-id]');
      if (!chip) return;
      const id = chip.dataset.tbId;
      const from = chip.dataset.tbFrom;
      const sideList = ['left', 'center', 'right'];
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (from === 'avail') return;
        e.preventDefault();
        moveItem(id, from, 'avail'); focusChip(id); return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (from === 'avail') { moveItem(id, from, 'center', draft.center.length); focusChip(id); }
        else { moveItem(id, from, 'avail'); focusChip(id); }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const dir = e.key === 'ArrowLeft' ? -1 : 1;
        if (from === 'avail') { const ns = dir < 0 ? 'left' : 'right'; moveItem(id, from, ns, draft[ns].length); focusChip(id); return; }
        const idx = draft[from].indexOf(id);
        const target = idx + dir;
        if (target < 0 || target >= draft[from].length) {
          const ns = sideList[Math.max(0, Math.min(2, sideList.indexOf(from) + dir))];
          if (ns !== from) { moveItem(id, from, ns, dir < 0 ? draft[ns].length : 0); focusChip(id); }
        } else {
          const before = JSON.stringify(draft);
          draft[from].splice(idx, 1); draft[from].splice(target, 0, id);
          if (JSON.stringify(draft) !== before) markCustom();
          renderDraft(); focusChip(id);
        }
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (from === 'avail' || e.key === 'ArrowDown') return;
        moveItem(id, from, 'avail'); focusChip(id);
      }
    });
    const resetBtn = modal.querySelector('#ctReset');
    if (resetBtn) resetBtn.addEventListener('click', () => {
      draft = tbCloneLayout(TB_MINIMAL_LAYOUT);
      activeProfile = 'custom';
      renderDraft();
    });
    const doneBtn = modal.querySelector('#ctDone');
    if (doneBtn) doneBtn.addEventListener('click', () => {
      const next = tbNormalizeLayout(draft);
      const changed = JSON.stringify(next) !== JSON.stringify(JSON.parse(initialDraft));
      if (!settings.toolbarProfiles || typeof settings.toolbarProfiles !== 'object') settings.toolbarProfiles = {};
      if (changed || activeProfile === 'custom') {
        settings.toolbarProfiles.custom = tbCloneLayout(next);
        settings.toolbarPreset = 'custom';
        settings.toolbarLayout = tbCloneLayout(next);
      } else {
        settings.toolbarPreset = activeProfile;
      }
      const used = new Set([...next.left, ...next.center, ...next.right]);
      settings.toolbarHidden = TB_ALL.filter((id) => !used.has(id));
      saveSettings();
      applyToolbarCustomization();
      renderSettings('controls');
      closeModal();
      showSaved();
    });
  }
  // ---------------------------------------------------------------- tools and jobs
  let activeToolJob = null;
  function timeInputValue(sec) {
    sec = Math.max(0, Number(sec) || 0);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  function parseTimeValue(raw) {
    const s = String(raw == null ? '' : raw).trim().replace(',', '.');
    if (!s) return NaN;
    const parts = s.split(':').map((x) => Number(x));
    if (parts.some((n) => !isFinite(n))) return NaN;
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return NaN;
  }
  function pickHtml(id, options, value, extraClass, attrs) {
    const opts = (options || []).map(([v, l, h]) => [String(v), String(l), h ? String(h) : '']);
    const val = opts.some((o) => o[0] === String(value)) ? String(value) : (opts[0] ? opts[0][0] : '');
    const curOpt = opts.find((o) => o[0] === val);
    const cur = curOpt ? curOpt[1] : '';
    const curHtml = curOpt && curOpt[2] ? curOpt[2] : '';
    return `<div class="pb-pick tool-pick${extraClass ? ' ' + extraClass : ''}" id="${escAttr(id)}" data-value="${escAttr(val)}"${attrs ? ' ' + attrs : ''}><button class="pb-select pb-pick-btn tool-pick-btn" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="pb-pick-val">${curHtml || esc(cur)}</span><svg class="ic chev"><use href="#i-chevron"/></svg></button><div class="pb-pick-menu tool-pick-menu" role="listbox" hidden>${opts.map(([v, l, h]) => `<button type="button" class="pb-pick-opt ${v === val ? 'is-on' : ''}" data-pick-opt="${escAttr(v)}" data-pick-label="${escAttr(l)}" role="option" aria-selected="${v === val ? 'true' : 'false'}"><span class="pb-opt-main">${h || esc(l)}</span>${v === val ? '<svg class="ic pb-opt-check"><use href="#i-check"/></svg>' : ''}</button>`).join('')}</div></div>`;
  }
  function toolPickValue(id) {
    const w = document.getElementById(id);
    return w && w.dataset ? String(w.dataset.value || '') : '';
  }
  function setPickValue(wrap, value, label, html) {
    if (!wrap) return;
    const opts = Array.from(wrap.querySelectorAll('.pb-pick-opt'));
    const target = String(value);
    const match = opts.find((o) => o.dataset.pickOpt === target);
    const val = match ? target : (opts[0] ? opts[0].dataset.pickOpt : target);
    wrap.dataset.value = val;
    const text = label || (match ? (match.dataset.pickLabel || match.textContent.trim()) : val);
    const valNode = wrap.querySelector('.pb-pick-val');
    if (valNode) { if (html) valNode.innerHTML = html; else valNode.textContent = text; }
    opts.forEach((o) => {
      const on = o.dataset.pickOpt === val;
      o.classList.toggle('is-on', on);
      o.setAttribute('aria-selected', on ? 'true' : 'false');
      const old = o.querySelector('.pb-opt-check');
      if (on && !old) o.insertAdjacentHTML('beforeend', '<svg class="ic pb-opt-check"><use href="#i-check"/></svg>');
      else if (!on && old) old.remove();
    });
    const btn = wrap.querySelector('.pb-pick-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    const menu = wrap.querySelector('.pb-pick-menu');
    if (menu) menu.hidden = true;
  }
  function ratioNumber(v) {
    if (typeof v === 'number') return isFinite(v) && v > 0 ? v : NaN;
    const s = String(v == null ? '' : v).trim();
    if (!s || s === 'off' || s === 'auto') return NaN;
    if (s.includes(':')) {
      const parts = s.split(':').map(Number);
      return parts.length === 2 && parts[0] > 0 && parts[1] > 0 ? parts[0] / parts[1] : NaN;
    }
    const n = Number(s);
    return isFinite(n) && n > 0 ? n : NaN;
  }
  const ASPECT_OPTIONS = [
    ['16:9', '16:9'], ['16:10', '16:10'], ['5:3', '5:3'], ['4:3', '4:3'], ['5:4', '5:4'], ['1:1', '1:1'],
    ['1.66', '1.66:1'], ['1.85', '1.85:1'], ['2.00', '2.00:1'], ['2.21', '2.21:1'], ['2.35', '2.35:1'], ['2.39', '2.39:1'], ['2.76', '2.76:1'],
    ['21:9', '21:9'], ['4:5', '4:5'], ['9:16', '9:16']
  ];
  const CROP_OPTIONS = [
    ['16:10', '16:10'], ['16:9', '16:9'], ['5:3', '5:3'], ['4:3', '4:3'], ['5:4', '5:4'], ['1:1', '1:1'],
    ['1.66', '1.66:1'], ['1.85', '1.85:1'], ['2.00', '2.00:1'], ['2.21', '2.21:1'], ['2.35', '2.35:1'], ['2.39', '2.39:1'], ['2.76', '2.76:1'],
    ['21:9', '21:9'], ['4:5', '4:5'], ['9:16', '9:16']
  ];
  function currentLocalFile() {
    if (!P.file) return null;
    if (/^https?:/i.test(P.file.path)) return null;
    return P.file;
  }
  function isYouTubeUrl(url) {
    try {
      const u = new URL(String(url || ''));
      if (!/^https?:$/i.test(u.protocol)) return false;
      return /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(u.hostname);
    } catch { return false; }
  }
  function mediaIsYouTube(item) { const it = item || P.file; return !!(it && isYouTubeUrl(it.path)); }
  function isValidUrlQuality(q) {
    if (q === 'audio' || q === '4k' || q === '8k') return true;
    const s = String(q == null ? '' : q);
    if (!/^\d{3,4}$/.test(s)) return false;
    const n = Number(s);
    return Number.isInteger(n) && n >= YT_QUALITY_MIN && n <= YT_QUALITY_MAX;
  }
  function normalizeUrlQuality(q) {
    if (q === 'audio') return 'audio';
    if (q === '4k') return '2160';
    if (q === '8k') return '4320';
    const s = String(q == null ? '' : q);
    if (/^\d{3,4}$/.test(s)) {
      const n = Number(s);
      if (Number.isInteger(n) && n >= YT_QUALITY_MIN && n <= YT_QUALITY_MAX) return String(n);
    }
    return '1080';
  }
  function urlQualityHeight(q) {
    const v = normalizeUrlQuality(q);
    return v === 'audio' ? null : Number(v);
  }
  function urlQualityTag(q) {
    const h = urlQualityHeight(q);
    if (h === 4320) return '8K';
    if (h === 2160) return '4K';
    if (h === 1440) return '2K';
    if (h === 1080) return 'Full HD';
    if (h === 720) return 'HD';
    return '';
  }
  function urlQualityLabel(q) {
    const v = normalizeUrlQuality(q);
    if (v === 'audio') return t('quality_audio_only');
    const tag = urlQualityTag(v);
    return v + 'p' + (tag ? ' ' + tag : '');
  }
  function urlQualityShortLabel(q) {
    const v = normalizeUrlQuality(q);
    if (v === 'audio') return t('quality_audio_only');
    return v + 'p';
  }
  function urlQualityHtml(q) {
    const v = normalizeUrlQuality(q);
    if (v === 'audio') return esc(t('quality_audio_only'));
    const tag = urlQualityTag(v);
    return `<span class="q-val"><span class="q-num">${v}p</span>${tag ? `<sup class="q-tag">${tag}</sup>` : ''}</span>`;
  }
  function normalizeQualityHeights(list) {
    const out = [];
    (Array.isArray(list) ? list : []).forEach((v) => {
      const n = Number(v);
      if (Number.isInteger(n) && n >= YT_QUALITY_MIN && n <= YT_QUALITY_MAX && !out.includes(n)) out.push(n);
    });
    out.sort((a, b) => b - a);
    return out;
  }
  function qualityValuesForHeights(heights) {
    const vals = normalizeQualityHeights(heights).map(String);
    vals.push('audio');
    return vals;
  }
  function qualityOptionsForHeights(heights) {
    return qualityValuesForHeights(heights).map((v) => [v, urlQualityLabel(v), urlQualityHtml(v)]);
  }
  function preferredQualityForHeights(q, heights) {
    const want = normalizeUrlQuality(q);
    const list = normalizeQualityHeights(heights);
    if (want === 'audio') return 'audio';
    if (!list.length) return 'audio';
    const w = Number(want);
    const under = list.find((h) => h <= w);
    if (under) return String(under);
    return String(list[list.length - 1]);
  }
  function youtubeVideoKey(url) {
    try {
      const u = new URL(String(url || ''));
      if (!/^https?:$/i.test(u.protocol)) return '';
      const host = u.hostname.toLowerCase();
      if (!/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i.test(host)) return '';
      let id = '';
      if (/(^|\.)youtu\.be$/i.test(host)) {
        id = u.pathname.split('/').filter(Boolean)[0] || '';
      } else if (u.searchParams.get('v')) {
        id = u.searchParams.get('v');
      } else {
        const parts = u.pathname.split('/').filter(Boolean);
        if (parts.length >= 2 && /^(shorts|live|embed|v)$/i.test(parts[0])) id = parts[1];
      }
      if (/^[A-Za-z0-9_-]{6,}$/.test(id)) return 'yt:' + id;
      return 'url:' + host.replace(/^www\./, '') + u.pathname + '?' + (u.searchParams.get('v') || '');
    } catch { return ''; }
  }
  const ytQualityCache = new Map();
  const ytQualityPending = new Map();
  function ytCacheEntry(url) {
    const key = youtubeVideoKey(url);
    if (!key) return null;
    const e = ytQualityCache.get(key);
    if (!e) return null;
    if (Date.now() - e.at > YT_QUALITY_TTL) { ytQualityCache.delete(key); return null; }
    ytQualityCache.delete(key);
    ytQualityCache.set(key, e);
    return e;
  }
  function ytQualityCacheGet(url) {
    const e = ytCacheEntry(url);
    return e ? e.heights.slice() : null;
  }
  function ytInfoCacheGet(url) {
    const e = ytCacheEntry(url);
    if (!e) return null;
    return { heights: e.heights.slice(), title: e.title || '', duration: e.duration || 0, thumbnail: e.thumbnail || '', id: e.id || '' };
  }
  function normalizeYtInfo(res) {
    const src = res && typeof res === 'object' && !Array.isArray(res) ? res : { heights: res };
    const heights = normalizeQualityHeights(src.heights);
    if (!heights.length) return null;
    return {
      heights,
      title: src.title ? String(src.title).trim() : '',
      duration: Number(src.duration) > 0 ? Number(src.duration) : 0,
      thumbnail: src.thumbnail ? String(src.thumbnail) : '',
      id: src.id ? String(src.id) : '',
    };
  }
  function ytQualityCacheSet(url, info) {
    const key = youtubeVideoKey(url);
    const norm = normalizeYtInfo(info);
    if (!key || !norm) return;
    if (ytQualityCache.has(key)) ytQualityCache.delete(key);
    ytQualityCache.set(key, Object.assign({}, norm, { at: Date.now() }));
    while (ytQualityCache.size > YT_QUALITY_CACHE_MAX) {
      const oldest = ytQualityCache.keys().next().value;
      if (oldest === undefined) break;
      ytQualityCache.delete(oldest);
    }
  }
  function getYtInfo(url) {
    if (!isYouTubeUrl(url)) return Promise.reject(new Error('not youtube'));
    const hit = ytInfoCacheGet(url);
    if (hit) return Promise.resolve(hit);
    const key = youtubeVideoKey(url) || String(url);
    if (ytQualityPending.has(key)) return ytQualityPending.get(key);
    let p;
    p = Promise.resolve()
      .then(() => invoke('ytdl_info', { url }))
      .then((res) => {
        const info = normalizeYtInfo(res);
        if (!info) throw new Error('no qualities');
        ytQualityCacheSet(url, info);
        applyRemoteMeta(url, info);
        return info;
      })
      .finally(() => { if (ytQualityPending.get(key) === p) ytQualityPending.delete(key); });
    ytQualityPending.set(key, p);
    return p;
  }
  function getYtQualities(url) {
    return getYtInfo(url).then((info) => info.heights);
  }
  const ytSubFetchMap = new Map();
  function fetchYtSubtitleFile(url, lang, auto) {
    const key = String(url) + '|' + String(lang) + '|' + (auto ? '1' : '0');
    const hit = ytSubFetchMap.get(key);
    if (hit) return hit;
    const p = invoke('ytdl_subtitle_fetch', { url, lang, auto: !!auto })
      .finally(() => { if (ytSubFetchMap.get(key) === p) ytSubFetchMap.delete(key); });
    ytSubFetchMap.set(key, p);
    if (ytSubFetchMap.size > 48) {
      const first = ytSubFetchMap.keys().next().value;
      if (first !== undefined && first !== key) ytSubFetchMap.delete(first);
    }
    return p;
  }
  function prefetchYtSubtitles(url, subs) {
    if (!Array.isArray(subs) || !subs.length) return;
    const list = subs.slice(0, 8);
    let i = 0;
    const next = () => {
      if (i >= list.length) return;
      if (!P.file || P.file.path !== url || !mediaIsYouTube(P.file)) return;
      const sub = list[i++];
      fetchYtSubtitleFile(url, sub.lang, !!sub.auto).catch(() => {}).finally(() => {
        if (i < list.length) setTimeout(next, 120);
      });
    };
    setTimeout(next, 500);
  }
  function prefetchYtInfo(url) {
    if (!isYouTubeUrl(url)) return null;
    return getYtInfo(url).catch(() => null);
  }
  // In-memory YouTube stream cache. Cleared on queue changes; never persisted.
  const YT_STREAM_TTL = 30 * 60 * 1000;
  const YT_STREAM_CACHE_MAX = 16;
  const ytStreamCache = new Map();
  const ytStreamPending = new Map();
  let ytStreamEpoch = 0;
  function ytStreamKey(url, quality) {
    return (youtubeVideoKey(url) || String(url)) + '|' + normalizeUrlQuality(quality);
  }
  function normalizeYtStream(res) {
    if (!res || typeof res !== 'object' || !Array.isArray(res.urls)) return null;
    const urls = res.urls.filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u));
    if (!urls.length || urls.length > 2) return null;
    const headers = {};
    if (res.headers && typeof res.headers === 'object' && !Array.isArray(res.headers)) {
      for (const key of ['User-Agent', 'Cookie', 'Referer', 'X-Forwarded-For']) {
        if (typeof res.headers[key] === 'string' && res.headers[key]) headers[key] = res.headers[key];
      }
    }
    const kinds = urls.map((_, i) => {
      const k = Array.isArray(res.kinds) ? res.kinds[i] : '';
      return k === 'video' || k === 'audio' ? k : '';
    });
    const meta = urls.map((_, i) => {
      const src = Array.isArray(res.meta) ? res.meta[i] : null;
      if (!src || typeof src !== 'object' || Array.isArray(src)) return {};
      const out = {};
      for (const k of ['codec', 'width', 'height', 'fps', 'samplerate']) {
        const v = src[k];
        if (typeof v === 'string' && v) out[k] = v;
        else if (typeof v === 'number' && v > 0) out[k] = v;
      }
      return out;
    });
    const duration = Number(res.duration) > 0 ? Number(res.duration) : 0;
    const subtitles = Array.isArray(res.subtitles) ? res.subtitles.filter((x) => x && typeof x.lang === 'string' && x.lang.trim()).map((x) => ({ lang: String(x.lang).trim(), name: String(x.name || x.lang).trim(), auto: !!x.auto })) : [];
    const likes = Number(res.like_count) > 0 ? Number(res.like_count) : 0;
    const audioTracks = Array.isArray(res.audio_tracks) ? res.audio_tracks.filter((x) => x && typeof x.lang === 'string' && x.lang && typeof x.url === 'string' && /^https?:\/\//i.test(x.url)).map((x) => ({
      lang: String(x.lang),
      name: String(x.name || ''),
      original: !!x.original,
      url: x.url,
      codec: String(x.codec || ''),
      abr: Number(x.abr) > 0 ? Number(x.abr) : 0,
      channels: Number(x.channels) > 0 ? Number(x.channels) : 0,
      formatId: String(x.format_id || ''),
    })) : [];
    const audioLang = typeof res.audio_lang === 'string' ? res.audio_lang : '';
    return { urls, headers, kinds, meta, duration, subtitles, likes, audioTracks, audioLang };
  }
  function ytStreamCacheGet(key) {
    const e = ytStreamCache.get(key);
    if (!e) return null;
    if (Date.now() - e.at > YT_STREAM_TTL) { ytStreamCache.delete(key); return null; }
    ytStreamCache.delete(key);
    ytStreamCache.set(key, e);
    return e.stream;
  }
  function ytStreamCacheSet(key, stream) {
    if (ytStreamCache.has(key)) ytStreamCache.delete(key);
    ytStreamCache.set(key, { stream, at: Date.now() });
    while (ytStreamCache.size > YT_STREAM_CACHE_MAX) {
      const oldest = ytStreamCache.keys().next().value;
      if (oldest === undefined) break;
      ytStreamCache.delete(oldest);
    }
  }
  function ytStreamCacheClear() {
    ytStreamEpoch++;
    ytStreamCache.clear();
    ytStreamPending.clear();
  }
  function ytStreamCacheDrop(url, quality) {
    if (!isYouTubeUrl(url)) return;
    ytStreamCache.delete(ytStreamKey(url, quality || settings.urlQuality));
  }
  const ytRydCache = new Map();
  function ytVideoIdOf(url) {
    const m = String(url || '').match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{6,20})/);
    return m ? m[1] : '';
  }
  function loadYtRatings(url) {
    if (!isYouTubeUrl(url)) return;
    const id = ytVideoIdOf(url);
    if (!id) return;
    const apply = (likes, dislikes) => {
      if (!P.file || P.file.path !== url) return;
      if (!P.ytLikes && likes > 0) P.ytLikes = likes;
      P.ytDislikes = dislikes;
      updatePlayerChrome();
    };
    const hit = ytRydCache.get(id);
    if (hit) { apply(hit.likes, hit.dislikes); return; }
    invoke('ytdl_dislikes', { videoId: id }).then((res) => {
      const likes = Number(res && res.likes) || 0;
      const dislikes = Number(res && res.dislikes) || 0;
      if (dislikes <= 0 && likes <= 0) return;
      ytRydCache.set(id, { likes, dislikes });
      apply(likes, dislikes);
    }).catch(() => {});
  }
  function resolveYtStream(url, quality) {
    if (!isYouTubeUrl(url)) return Promise.reject(new Error('not youtube'));
    const q = normalizeUrlQuality(quality);
    const key = ytStreamKey(url, q);
    const hit = ytStreamCacheGet(key);
    if (hit) return Promise.resolve(hit);
    if (ytStreamPending.has(key)) return ytStreamPending.get(key);
    const epoch = ytStreamEpoch;
    let p;
    p = Promise.resolve()
      .then(() => invoke('ytdl_resolve', { url, quality: q }))
      .then((res) => {
        const stream = normalizeYtStream(res);
        if (!stream) throw new Error('no stream');
        if (epoch === ytStreamEpoch) ytStreamCacheSet(key, stream);
        return stream;
      })
      .catch((err) => {
        if (epoch === ytStreamEpoch) ytStreamCache.delete(key);
        throw err;
      })
      .finally(() => { if (ytStreamPending.get(key) === p) ytStreamPending.delete(key); });
    ytStreamPending.set(key, p);
    return p;
  }
  function queueEntryQuality(entry) {
    if (!entry) return normalizeUrlQuality(settings.urlQuality);
    const item = library.find((i) => i.path === entry.path);
    return normalizeUrlQuality(entry.quality || (item && item.quality) || settings.urlQuality);
  }
  function nextYoutubeQueueEntry(fromPath) {
    const len = P.queue.length;
    if (!len) return null;
    let start = (P.qIndex >= 0 && P.queue[P.qIndex] && P.queue[P.qIndex].path === fromPath)
      ? P.qIndex
      : P.queue.findIndex((e) => e.path === fromPath);
    if (start < 0) return null;
    const loopAll = P.loop === 'all';
    for (let step = 1; step < len; step++) {
      let idx = start + step;
      if (idx >= len) {
        if (!loopAll) break;
        idx %= len;
      }
      if (idx === start) break;
      const entry = P.queue[idx];
      if (entry && isYouTubeUrl(entry.path)) return entry;
    }
    return null;
  }
  function maybePrefetchNextYoutube() {
    if (!P.file || !isYouTubeUrl(P.file.path) || !(P.duration > 0)) return;
    const rem = P.duration - (P.time || 0);
    if (P.duration > 120 && rem > 60) return;
    const entry = nextYoutubeQueueEntry(P.file.path);
    if (!entry) return;
    const key = entry.path + '|' + (entry.quality || '');
    if (P.nextYtPrefetchDone === key) return;
    P.nextYtPrefetchDone = key;
    prefetchNextYoutube(P.file.path);
  }
  function prefetchNextYoutube(fromPath) {
    const entry = nextYoutubeQueueEntry(fromPath);
    if (!entry) return null;
    return resolveYtStream(entry.path, queueEntryQuality(entry)).catch(() => null);
  }
  function urlTitle(url) {
    try { const u = new URL(url); const last = u.pathname.split('/').filter(Boolean).pop() || u.hostname; return decodeURIComponent(last).slice(0, 80); } catch { return url.slice(0, 80); }
  }
  async function playUrl(url, quality) {
    const meta = urlMetaFor(url);
    let item = library.find((i) => i.path === url);
    if (!item) item = libItem(url);
    item.kind = 'video';
    item.isUrl = true;
    if (meta && meta.duration && !item.duration) item.duration = meta.duration;
    if (!item.folder) item.folder = '';
    if (isYouTubeUrl(url)) item.quality = normalizeUrlQuality(quality || settings.urlQuality);
    saveLibrary();
    audioOnlyPath = null;
    resetQueueForStandalone();
    await playItem(item, 0);
  }
  function migrateRemoteHistoryToLibrary() {
    if (store.get('reyna.ytlib.migrated', false)) return;
    let changed = false;
    const add = (path, name, duration) => {
      if (!path || !isRemotePath(path)) return;
      if (library.some((i) => i && i.path === path)) return;
      const meta = urlMetaFor(path);
      const item = {
        path,
        name: name || urlItemName(path),
        kind: 'video',
        size: 0,
        folder: '',
        duration: duration || (meta && meta.duration) || 0,
        width: 0,
        height: 0,
        added: Date.now(),
        isUrl: true,
      };
      if (isYouTubeUrl(path)) item.quality = normalizeUrlQuality(settings.urlQuality);
      library.push(item);
      changed = true;
    };
    recentList.forEach((p) => add(p));
    Object.keys(resumeMap).forEach((key) => {
      const r = resumeMap[key];
      add((r && r.path) || key, r && r.name, r && r.duration);
    });
    if (changed) saveLibrary();
    store.set('reyna.ytlib.migrated', true);
  }
  async function changeUrlQuality(q) {
    if (!P.file || !mediaIsYouTube(P.file)) return;
    const next = normalizeUrlQuality(q);
    settings.urlQuality = next;
    saveSettings();
    P.file.quality = next;
    const idx = P.queue.findIndex((e) => e.path === P.file.path);
    if (idx >= 0) { P.queue[idx].quality = next; P.queue[idx].isUrl = true; }
    const pos = Number(P.time) || 0;
    const wasPaused = !!P.paused;
    const wantLang = P.ytAudioLang;
    const subState = P.ytSubActive && P.ytSubPath ? { key: P.ytSubActive, lang: P.ytSubLang, title: P.ytSubTitle, path: P.ytSubPath } : null;
    await doPlay(P.file, pos, { paused: wasPaused, qualityChange: true, keepYtSub: subState });
    if (wantLang && wantLang !== P.ytAudioLang && (P.ytAudioTracks || []).some((x) => x.lang === wantLang)) await switchYtAudio(wantLang);
  }
  async function switchYtAudio(lang) {
    if (!P.file || !mediaIsYouTube(P.file) || !P.ytStream) return;
    const tracks = Array.isArray(P.ytAudioTracks) ? P.ytAudioTracks : [];
    const tr = tracks.find((x) => x && x.lang === lang);
    if (!tr || !tr.url) return;
    if (P.ytAudioBusy || P.ytAudioLang === lang) return;
    const cur = P.ytStream;
    const kinds0 = Array.isArray(cur.kinds) ? cur.kinds : [];
    const urls0 = Array.isArray(cur.urls) ? cur.urls : [];
    const vi = urls0.findIndex((u, i) => kinds0[i] === 'video' || kinds0[i] === 'av');
    const videoUrl = vi >= 0 ? urls0[vi] : '';
    const videoMeta = vi >= 0 && Array.isArray(cur.meta) && cur.meta[vi] ? cur.meta[vi] : {};
    const audioMeta = {};
    if (tr.codec) audioMeta.codec = tr.codec;
    const urls = [];
    const kinds = [];
    const meta = [];
    if (videoUrl) { urls.push(videoUrl); kinds.push('video'); meta.push(videoMeta); }
    urls.push(tr.url); kinds.push('audio'); meta.push(audioMeta);
    const stream = {
      urls, kinds, meta,
      headers: cur.headers || {},
      duration: cur.duration || 0,
      subtitles: Array.isArray(cur.subtitles) ? cur.subtitles : [],
      likes: cur.likes || 0,
      audioTracks: tracks,
      audioLang: lang,
    };
    const subState = P.ytSubActive && P.ytSubPath ? { key: P.ytSubActive, lang: P.ytSubLang, title: P.ytSubTitle, path: P.ytSubPath } : null;
    const pos = Number(P.time) || 0;
    const wasPaused = !!P.paused;
    P.ytAudioBusy = true;
    P.ytAudioLang = lang;
    if (!$('#tracksPop').hidden) renderTracksPop();
    try {
      await doPlay(P.file, pos, { paused: wasPaused, qualityChange: true, ytStream: stream, keepYtAudio: { tracks, lang }, keepYtSub: subState });
    } catch (e) { toast(esc(String(e))); }
    finally {
      P.ytAudioBusy = false;
      if (!$('#tracksPop').hidden) renderTracksPop();
    }
  }
  function showToolsDialog() {
    const local = currentLocalFile();
    const kind = local ? (local.kind || kindOf(local.path)) : '';
    const item = (id, icon, titleKey, descKey, disabled) => `<button class="tool-card" type="button" data-tool="${id}" ${disabled ? 'disabled' : ''}><span class="tool-ic"><svg class="ic"><use href="#${icon}"/></svg></span><span class="tool-tx"><span class="tool-name">${esc(t(titleKey))}</span><span class="tool-desc">${esc(t(descKey))}</span></span></button>`;
    const html = `<section class="tools-dlg" role="dialog" aria-modal="true" aria-labelledby="toolsTitle">
      <header class="tools-head"><div><h2 id="toolsTitle">${esc(t('extras_menu'))}</h2><p class="helper">${esc(P.file ? (P.file.name || P.file.path) : t('tool_no_file'))}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-grid">
        ${item('url', 'i-link', 'extra_url', 'url_desc', false)}
        ${item('trim', 'i-open-file', 'extra_trim', 'trim_lossless_desc', !local)}
        ${item('mp3', 'i-volume', 'extra_mp3', 'extra_mp3_desc', !local)}
        ${item('transcribe', 'i-kbd', 'extra_transcribe', 'extra_transcribe_desc', !local)}
        ${item('display', 'i-sliders', 'extra_display', 'extra_display_desc', !P.active || !P.file || P.file.kind === 'audio')}
        ${item('gif', 'i-camera', 'extra_gif', 'extra_gif_desc', !local || kind === 'audio')}
      </div>
    </section>`;
    swapModal(html);
  }
  function showQueueLinkDialog() {
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="qUrlTitle">
      <header class="tools-head"><div><h2 id="qUrlTitle">${esc(t('url_title'))}</h2><p class="helper">${esc(t('url_desc'))}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body"><input class="fld-input" id="qUrlInput" type="url" placeholder="${escAttr(t('url_placeholder'))}" autocomplete="off" spellcheck="false"><div class="tool-actions"><button class="btn secondary" type="button" data-close-modal>${esc(t('back'))}</button><button class="btn primary" type="button" id="qUrlAdd">${esc(t('url_open'))}</button></div></div>
    </section>`;
    swapModal(html);
    const input = $('#qUrlInput');
    const submit = () => {
      const url = input ? input.value.trim() : '';
      if (!/^https?:\/\/\S+$/i.test(url)) { toast(esc(t('url_failed'))); return; }
      closeModalImmediate();
      queueAddLink(url);
    };
    if (input) {
      setTimeout(() => input.focus(), 30);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    }
    const btn = $('#qUrlAdd');
    if (btn) btn.addEventListener('click', submit);
  }
  function showUrlDialog() {
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="urlTitle2">
      <header class="tools-head"><div><h2 id="urlTitle2">${esc(t('url_title'))}</h2><p class="helper">${esc(t('url_desc'))}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body"><input class="fld-input" id="urlInput" type="url" placeholder="${escAttr(t('url_placeholder'))}" autocomplete="off" spellcheck="false"><div class="url-qrow" id="urlQualityRow" hidden><span class="url-qlab">${esc(t('compress_quality'))}</span><div class="url-qhost" id="urlQualityHost"></div></div><div class="tool-actions"><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button><button class="btn primary" type="button" data-url-open>${esc(t('url_open'))}</button></div></div>
    </section>`;
    swapModal(html);
    const input = $('#urlInput');
    const qrow = $('#urlQualityRow');
    const host = $('#urlQualityHost');
    let probeTimer = 0;
    let probeSeq = 0;
    let probeUrl = '';
    const showLoading = () => { if (host) host.innerHTML = '<span class="url-qspin" aria-hidden="true"></span>'; };
    const showError = () => { if (host) host.innerHTML = `<span class="url-qerr">${esc(t('quality_probe_failed'))}</span>`; };
    const mountPicker = (heights, wanted) => {
      if (!host) return;
      const selected = preferredQualityForHeights(wanted, heights);
      host.innerHTML = pickHtml('urlQualityPick', qualityOptionsForHeights(heights), selected);
    };
    const syncQualityRow = () => {
      if (!qrow || !input) return;
      const url = input.value.trim();
      const yt = isYouTubeUrl(url);
      qrow.hidden = !yt;
      if (!yt) {
        clearTimeout(probeTimer); probeTimer = 0;
        probeSeq++;
        probeUrl = '';
        if (host) host.innerHTML = '';
        return;
      }
      if (url === probeUrl) return;
      probeUrl = url;
      probeSeq++;
      clearTimeout(probeTimer); probeTimer = 0;
      const seq = probeSeq;
      const wanted = host && host.querySelector('#urlQualityPick') ? toolPickValue('urlQualityPick') : normalizeUrlQuality(settings.urlQuality);
      const cached = ytQualityCacheGet(url);
      if (cached) { mountPicker(cached, wanted); return; }
      showLoading();
      probeTimer = setTimeout(() => {
        probeTimer = 0;
        getYtQualities(url).then((heights) => {
          if (seq !== probeSeq || !host || !host.isConnected || !input || input.value.trim() !== url) return;
          mountPicker(heights, wanted);
        }).catch(() => {
          if (seq !== probeSeq || !host || !host.isConnected || !input || input.value.trim() !== url) return;
          showError();
        });
      }, 300);
    };
    if (input) {
      setTimeout(() => input.focus(), 30);
      input.addEventListener('input', syncQualityRow);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitUrlDialog(); } });
      syncQualityRow();
    }
  }
  function submitUrlDialog() {
    const input = $('#urlInput');
    const url = input ? input.value.trim() : '';
    if (!/^https?:\/\/\S+$/i.test(url)) { toast(esc(t('url_failed'))); return; }
    let q = null;
    if (isYouTubeUrl(url)) {
      const pickerVal = toolPickValue('urlQualityPick');
      q = normalizeUrlQuality(pickerVal || settings.urlQuality);
      settings.urlQuality = q;
      saveSettings();
    }
    closeModalImmediate();
    playUrl(url, q).catch((err) => toast(esc(t('url_failed') + ': ' + String(err || ''))));
  }
  function showTrimDialog() {
    const file = currentLocalFile();
    if (!file) { toast(esc(t('tool_no_file'))); return; }
    const dur = P.duration || file.duration || 0;
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="trimTitle2">
      <header class="tools-head"><div><h2 id="trimTitle2">${esc(t('trim_title'))}</h2><p class="helper">${esc(file.name || file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body">
        <div class="tool-row2"><label class="tool-lab">${esc(t('trim_start'))}<input class="fld-input" id="trimStart" value="${esc(timeInputValue(0))}" spellcheck="false"></label><label class="tool-lab">${esc(t('trim_end'))}<input class="fld-input" id="trimEnd" value="${esc(timeInputValue(dur))}" spellcheck="false"></label></div>
        <div class="tool-actions"><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button><button class="btn primary" type="button" data-run-trim>${esc(t('trim_export'))}</button></div>
      </div>
    </section>`;
    swapModal(html);
  }
  async function pickToolOutput(title, suggested, ext) {
    if (PREVIEW) return '';
    try {
      const out = await invoke('pick_save_path', { title, suggested, ext });
      return out === null || out === undefined ? null : String(out);
    } catch { return ''; }
  }
  async function submitTrimDialog() {
    const file = currentLocalFile();
    if (!file) return;
    const start = parseTimeValue($('#trimStart') ? $('#trimStart').value : '');
    const end = parseTimeValue($('#trimEnd') ? $('#trimEnd').value : '');
    if (!isFinite(start) || !isFinite(end) || end <= start) { toast(esc(t('job_failed'))); return; }
    const lossless = true;
    const ext = 'mkv';
    const outPath = await pickToolOutput(t('trim_title'), stemOf(file.name || 'media') + '_cut.' + ext, ext);
    if (outPath === null) return;
    closeModal();
    const args = { path: file.path, start, end, lossless };
    if (outPath) args.outPath = outPath;
    runToolJob('trim_title', 'tool_trim', args);
  }
  function showGifDialog() {
    const file = currentLocalFile();
    if (!file) { toast(esc(t('tool_no_file'))); return; }
    if ((file.kind || kindOf(file.path)) === 'audio') { toast(esc(t('tool_no_file'))); return; }
    const total = Number(P.duration || file.duration || 0);
    let start = Math.max(0, Number(P.time) || 0);
    if (total > 0) {
      if (start + 0.5 > total) start = Math.max(0, total - Math.min(5, total));
      start = Math.min(start, Math.max(0, total - 0.5));
    }
    let length = 5;
    if (total > 0) length = Math.max(0.5, Math.min(5, total - start));
    length = Math.round(length * 10) / 10;
    const gifTimeValue = (sec) => {
      const s = Math.max(0, Number(sec) || 0);
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const rem = s % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
    };
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="gifTitle2">
      <header class="tools-head"><div><h2 id="gifTitle2">${esc(t('extra_gif'))}</h2><p class="helper">${esc(file.name || file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body">
        <div class="tool-row2"><label class="tool-lab">${esc(t('trim_start'))}<input class="fld-input" id="gifStart" value="${esc(gifTimeValue(start))}" spellcheck="false"></label><label class="tool-lab">${esc(t('gif_duration'))}<input class="fld-input" id="gifDur" value="${esc(String(length))}" inputmode="decimal" spellcheck="false"></label></div>
        <div class="tool-row2">
          <div class="tool-lab">${esc(t('gif_width'))}${pickHtml('gifWidth', [['320', '320 px'], ['480', '480 px'], ['640', '640 px']], '480')}</div>
          <div class="tool-lab">${esc(t('gif_fps'))}${pickHtml('gifFps', [['10', '10'], ['15', '15'], ['24', '24']], '15')}</div>
        </div>
        <p class="helper">${esc(t('gif_hint'))}</p>
        <div class="tool-actions"><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button><button class="btn primary" type="button" data-run-gif>${esc(t('gif_start'))}</button></div>
      </div>
    </section>`;
    swapModal(html);
  }
  async function submitGifDialog() {
    const file = currentLocalFile();
    if (!file) return;
    const start = parseTimeValue($('#gifStart') ? $('#gifStart').value : '');
    const rawLen = $('#gifDur') ? String($('#gifDur').value).trim().replace(',', '.') : '';
    const length = Number(rawLen);
    if (!isFinite(start) || start < 0 || !isFinite(length) || length < 0.5 || length > 20) {
      toast(esc(t('gif_range')));
      return;
    }
    const width = parseInt(toolPickValue('gifWidth') || '480', 10) || 480;
    const fps = parseInt(toolPickValue('gifFps') || '15', 10) || 15;
    const outPath = await pickToolOutput(t('extra_gif'), stemOf(file.name || 'media') + '.gif', 'gif');
    if (outPath === null) return;
    closeModal();
    const args = { path: file.path, start, length, width, fps };
    if (outPath) args.outPath = outPath;
    runToolJob('extra_gif', 'tool_gif', args);
  }
  function showMp3Dialog() {
    const file = currentLocalFile();
    if (!file) { toast(esc(t('tool_no_file'))); return; }
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="mp3Title2">
      <header class="tools-head"><div><h2 id="mp3Title2">${esc(t('mp3_title'))}</h2><p class="helper">${esc(file.name || file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body">
        <div class="tool-lab">${esc(t('mp3_quality'))}${pickHtml('mp3Quality', [['320', t('mp3_320')], ['192', t('mp3_192')], ['128', t('mp3_128')]], '320')}</div>
        <div class="tool-actions"><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button><button class="btn primary" type="button" data-run-mp3>${esc(t('mp3_start'))}</button></div>
      </div>
    </section>`;
    swapModal(html);
  }
  async function submitMp3Dialog() {
    const file = currentLocalFile();
    if (!file) return;
    const quality = toolPickValue('mp3Quality') || '320';
    const outPath = await pickToolOutput(t('mp3_title'), stemOf(file.name || 'media') + '.mp3', 'mp3');
    if (outPath === null) return;
    closeModal();
    const args = { path: file.path, quality, duration: P.duration || file.duration || 0 };
    if (outPath) args.outPath = outPath;
    runToolJob('mp3_title', 'tool_mp3', args);
  }
  const TRANSCRIBE_LANGS = [
    ['auto', ''],
    ['uk', 'Українська'],
    ['en', 'English'],
    ['pl', 'Polski'],
    ['de', 'Deutsch'],
    ['fr', 'Français'],
    ['es', 'Español'],
    ['it', 'Italiano'],
    ['pt', 'Português'],
    ['nl', 'Nederlands'],
    ['tr', 'Türkçe'],
    ['ar', 'العربية'],
    ['ja', '日本語'],
    ['ko', '한국어'],
    ['zh', '中文'],
  ];
  function showTranscribeDialog() {
    const file = currentLocalFile();
    if (!file) { toast(esc(t('tool_no_file'))); return; }
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="trTitle2">
      <header class="tools-head"><div><h2 id="trTitle2">${esc(t('transcribe_title'))}</h2><p class="helper">${esc(file.name || file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body">
        <div class="tool-lab">${esc(t('transcribe_language'))}${pickHtml('trLang', TRANSCRIBE_LANGS.map(([code, name]) => [code, name || t('transcribe_auto')]), 'auto')}</div>
        <div class="tool-lab">${esc(t('transcribe_model'))}${pickHtml('trModel', [['base', t('transcribe_model_base')], ['small', t('transcribe_model_small')]], 'base')}</div>
        <p class="helper">${esc(t('transcribe_model_state'))}</p>
        <div class="tool-actions"><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button><button class="btn primary" type="button" data-run-transcribe>${esc(t('transcribe_start'))}</button></div>
      </div>
    </section>`;
    swapModal(html);
  }
  async function submitTranscribeDialog() {
    const file = currentLocalFile();
    if (!file) return;
    const pick = toolPickValue('trLang') || 'auto';
    const language = TRANSCRIBE_LANGS.some(([code]) => code === pick && code !== 'auto') ? pick : 'auto';
    const model = toolPickValue('trModel') || 'base';
    const suffix = language === 'auto' ? '_transcript' : '_' + language;
    const outPath = await pickToolOutput(t('transcribe_title'), stemOf(file.name || 'media') + suffix + '.srt', 'srt');
    if (outPath === null) return;
    closeModal();
    const args = { path: file.path, language, model };
    if (outPath) args.outPath = outPath;
    runToolJob('transcribe_title', 'tool_transcribe', args);
  }
  function viewState() {
    if (!P.view) P.view = { zoom: 0, aspect: 'auto', crop: 'off', deinterlace: false, stereo: 'off' };
    return P.view;
  }
  function cropValueFor(v, w, h) {
    if (v === 'off') return '';
    const ratio = ratioNumber(v);
    if (!Number.isFinite(ratio)) return '';
    const sw = w || P.videoW || 1920, sh = h || P.videoH || 1080;
    const srcRatio = sw / sh;
    if (srcRatio > ratio) {
      const cw = Math.max(2, Math.round((sh * ratio) / 2) * 2);
      const x = Math.round((sw - cw) / 2);
      return `${cw}x${sh}+${x}+0`;
    }
    const ch = Math.max(2, Math.round((sw / ratio) / 2) * 2);
    const y = Math.round((sh - ch) / 2);
    return `${sw}x${ch}+0+${y}`;
  }
  function applyDisplayView() {
    if (!P.active || !P.file) return;
    const v = viewState();
    const setProp = (name, value) => invoke('mpv_set_prop', { name, value }).catch(() => {});
    setProp('video-zoom', Number(v.zoom) || 0);
    const ar = ratioNumber(v.aspect);
    const aspect = Number.isFinite(ar) ? ar : -2;
    setProp('video-aspect-override', aspect);
    setProp('video-crop', cropValueFor(v.crop, P.videoW, P.videoH));
    setProp('deinterlace', !!v.deinterlace);
    setProp('vf', v.stereo === 'anaglyph' ? 'lavfi=[stereo3d=sbsl:ar]' : '');
  }
  const ZOOM_MIN = -1, ZOOM_MAX = 2;
  function zoomPercentValue(zoom) { return Math.round(((Number(zoom) || 0) + 1) * 100); }
  function setViewZoom(zoom, opts) {
    const v = viewState();
    v.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round((Number(zoom) || 0) * 10) / 10));
    if (P.active && P.file) {
      if (opts && opts.all) applyDisplayView();
      else invoke('mpv_set_prop', { name: 'video-zoom', value: v.zoom }).catch(() => {});
    }
    if (!(opts && opts.silent)) osd(t('display_zoom') + ': ' + zoomPercentValue(v.zoom) + '%');
    wakeUi();
  }
  function resetDisplayView(silent) {
    P.view = { zoom: 0, aspect: 'auto', crop: 'off', deinterlace: false, stereo: 'off' };
    applyDisplayView();
    if (!silent) osd(t('display_reset'));
    wakeUi();
  }
  function showDisplayDialog() {
    if (!P.active || !P.file) { toast(esc(t('tool_no_file'))); return; }
    const v = viewState();
    const zoomPct = Math.round(((Number(v.zoom) || 0) + 1) * 100);
    const opt = (val, label, cur) => `<option value="${escAttr(val)}" ${cur === val ? 'selected' : ''}>${esc(label)}</option>`;
    const html = `<section class="tool-dlg disp-dlg" role="dialog" aria-modal="true" aria-labelledby="dispTitle">
      <header class="tools-head"><div><h2 id="dispTitle">${esc(t('display_title'))}</h2><p class="helper">${esc(P.file.name || P.file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body disp-body">
        <div class="disp-list">
          <div class="disp-row"><span class="disp-label">${esc(t('display_zoom'))}</span><div class="zoom-row"><button class="btn secondary zoom-btn" type="button" data-disp-zoom="-0.1">−</button><span class="zoom-val" id="dispZoomVal">${zoomPct}%</span><button class="btn secondary zoom-btn" type="button" data-disp-zoom="0.1">+</button></div></div>
          <div class="disp-row"><span class="disp-label">${esc(t('display_aspect'))}</span>${pickHtml('dispAspect', [['auto', t('display_aspect_auto')], ...ASPECT_OPTIONS], v.aspect, '', 'data-disp="aspect"')}</div>
          <div class="disp-row"><span class="disp-label">${esc(t('display_crop'))}</span>${pickHtml('dispCrop', [['off', t('display_crop_auto')], ...CROP_OPTIONS], v.crop, '', 'data-disp="crop"')}</div>
          <div class="disp-row"><span class="disp-label">${esc(t('display_3d'))}</span>${pickHtml('dispStereo', [['off', t('display_3d_off')], ['anaglyph', t('display_3d_anaglyph')]], v.stereo, '', 'data-disp="stereo"')}</div>
        </div>
        <div class="tool-actions disp-actions"><button class="btn secondary disp-reset" type="button" data-disp-reset>${esc(t('ct_reset_default'))}</button><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button></div>
      </div>
    </section>`;
    swapModal(html);
  }
  async function originalVideoSize() {
    if (!appWindow) return;
    if (winMode !== 'normal') await restoreWindowMode();
    if (!(await exitFullscreenForWindowChange())) return;
    const w = P.videoW || (P.file && P.file.width) || 0;
    const h = P.videoH || (P.file && P.file.height) || 0;
    if (!w || !h) { toast(esc(t('tool_no_file'))); return; }
    try {
      const cur = await readWindowBounds();
      if (validNormalBounds(cur)) savedNormalBounds = cur;
      customWindowSize = true;
      const sw = (window.screen && window.screen.availWidth) || 1920;
      const sh = (window.screen && window.screen.availHeight) || 1080;
      const factor = Math.min(1, (sw - 40) / w, (sh - 80) / h);
      let tw = Math.max(160, Math.round(w * factor));
      let th = Math.max(90, Math.round(h * factor));
      // Never shrink the window below what the toolbar needs: fit-to-video is clamped like IINA does.
      const minW = Math.max(480, toolbarMinLogicalWidth());
      if (tw < minW) { const k = minW / tw; tw = minW; th = Math.round(th * k); }
      const minH = Math.min(th, Math.round(320 * uiK()));
      await setWindowMinSize(minW, minH);
      if (tauri.window && tauri.window.LogicalSize) await appWindow.setSize(new tauri.window.LogicalSize(tw, th));
      if (typeof appWindow.center === 'function') await appWindow.center();
      osd(t('original_size') + ': ' + tw + ' × ' + th);
    } catch {}
    wakeUi();
  }
  async function fitWindowToVideo() {
    if (!appWindow) return;
    const w = P.videoW || 1920, h = P.videoH || 1080;
    try {
      const size = await appWindow.innerSize();
      const factor = (typeof appWindow.scaleFactor === 'function') ? await appWindow.scaleFactor() : 1;
      const logicalW = Math.max(960, Math.round(size.width / (factor || 1)));
      const targetH = Math.max(600, Math.round(logicalW * h / Math.max(1, w)));
      if (tauri.window && tauri.window.LogicalSize) await appWindow.setSize(new tauri.window.LogicalSize(logicalW, targetH));
    } catch {}
  }
  async function setFrameAsWallpaper() {
    if (!P.file) return;
    try {
      const out = await invoke('mpv_snapshot', { dir: settings.snapshotDir, stem: stemOf(P.file.name || 'frame') });
      if (out) { await invoke('set_wallpaper', { path: out }); toast(esc(t('wallpaper_set'))); }
    } catch (e) { toast(esc(String(e))); }
  }
  function updateRecordingUi() {
    const on = !!P.recording;
    const pill = $('#pRecPill');
    if (pill) {
      pill.classList.toggle('is-on', on);
      pill.setAttribute('aria-hidden', on ? 'false' : 'true');
    }
    const recBtn = document.querySelector('#playerView .controls [data-tb-item="record"]');
    if (recBtn) {
      const use = recBtn.querySelector('use');
      if (use) use.setAttribute('href', on ? '#i-stop' : '#i-record');
      recBtn.classList.toggle('is-recording', on);
      const label = t(on ? 'record_stop' : 'record_start');
      recBtn.title = label;
      recBtn.setAttribute('aria-label', label);
    }
  }
  async function toggleRecording() {
    if (!P.file || mediaIsGif() || mediaIsAudio()) return;
    try {
      if (P.recording) {
        await invoke('mpv_set_prop', { name: 'stream-record', value: '' });
        const done = P.recording;
        const original = P.recordingSource;
        let finalPath = done;
        try {
          finalPath = await invoke('finalize_recording', { recording: done, original }) || done;
        } catch {}
        P.recording = null;
        P.recordingSource = null;
        updateRecordingUi();
        showSavedFileToast(t('record_done'), finalPath);
      } else {
        const stem = stemOf(P.file.name || 'stream');
        const path = await invoke('recording_path', { stem, dir: settings.recordingDir || null });
        await invoke('mpv_set_prop', { name: 'stream-record', value: path });
        P.recording = path;
        P.recordingSource = mediaIsRemote(P.file) ? null : P.file.path;
        updateRecordingUi();
        showSavedFileToast(t('record_started'), path, 'i-record');
      }
    } catch (e) { toast(esc(String(e))); }
    const dlg = document.querySelector('#modalRoot .tools-dlg');
    if (dlg) showToolsDialog();
  }
  function fmtJobEta(sec) {
    const total = Math.max(0, Math.round(Number(sec) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const ss = total % 60;
    const p2 = (n) => String(n).padStart(2, '0');
    return h > 0 ? h + ':' + p2(m) + ':' + p2(ss) : m + ':' + p2(ss);
  }
  function jobStatusText(job) {
    const hasEta = job.eta && job.eta > 0;
    if (hasEta) {
      const left = t('job_left').replace('{t}', fmtJobEta(job.eta));
      return left.charAt(0).toUpperCase() + left.slice(1);
    }
    return t('job_working');
  }
  function jobDialogHtml() {
    const job = activeToolJob;
    if (!job) return '';
    const pct = Math.max(0, Math.min(100, job.percent || 0));
    let title = t(job.titleKey);
    let body = '';
    if (job.running) {
      body = `<div class="job-bar ${job.percent > 0 ? '' : 'is-indeterminate'}"><i id="jobBar" style="width:${pct}%"></i></div><div class="job-row"><span id="jobStatus">${esc(jobStatusText(job))}</span><span id="jobPct">${job.percent > 0 ? pct + '%' : ''}</span></div><div class="tool-actions"><button class="btn secondary" type="button" data-job-cancel>${esc(t('job_cancel'))}</button></div>`;
    } else if (job.result) {
      body = `<div class="job-ok"><svg class="ic"><use href="#i-checkcircle"/></svg><span>${esc(t('ct_done'))}</span></div><div class="job-path" title="${escAttr(job.result)}">${esc(job.result)}</div><div class="tool-actions"><button class="btn secondary" type="button" data-job-open>${esc(t('open_folder_small'))}</button><button class="btn primary" type="button" data-close-modal>${esc(t('close'))}</button></div>`;
    } else {
      const kind = job.errorKind || '';
      if (kind === 'encode') title = t('job_err_encode');
      else if (kind === 'download') title = t('job_err_download');
      else title = t('job_failed');
      const msg = kind === 'encode' ? t('job_err_encode_msg') : kind === 'download' ? t('job_err_download_msg') : (job.errorDetail || job.error || t('job_failed'));
      const details = job.errorDetail ? `<details class="job-details"><summary>${esc(t('job_details'))}</summary><pre class="job-detail-tx">${esc(job.errorDetail)}</pre><button class="job-copy" type="button" data-job-copy>${esc(t('job_copy'))}</button></details>` : '';
      const retry = job.cmd ? `<button class="btn primary" type="button" data-job-retry>${esc(t('job_retry'))}</button>` : '';
      body = `<p class="job-err-msg">${esc(msg)}</p>${details}<div class="tool-actions">${retry}<button class="btn secondary" type="button" data-close-modal>${esc(t('close'))}</button></div>`;
    }
    return `<section class="tool-dlg job-dlg" role="dialog" aria-modal="true"><header class="tools-head"><div><h2>${esc(title)}</h2></div></header><div class="tool-body">${body}</div></section>`;
  }
  function refreshJobDialog() {
    const root = $('#modalRoot');
    if (!root) return;
    if (!activeToolJob) return;
    if (root.querySelector('.job-dlg')) root.innerHTML = `<div class="modal-back" data-modal-back><div class="modal">${jobDialogHtml()}</div></div>`;
  }
  async function runToolJob(titleKey, cmd, args) {
    const jobId = 'job-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
    activeToolJob = { id: jobId, titleKey, cmd, args: Object.assign({}, args || {}), running: true, result: '', error: '', errorKind: '', errorDetail: '', percent: 0, statusText: '', phase: '', eta: null };
    openModal(jobDialogHtml());
    try {
      const res = await invoke(cmd, Object.assign({}, args, { jobId }));
      if (!activeToolJob || activeToolJob.id !== jobId) return;
      activeToolJob.running = false;
      activeToolJob.result = res || '';
      refreshJobDialog();
      if (res) toast(esc(t(titleKey) + ': ' + res), 5000);
    } catch (err) {
      if (!activeToolJob || activeToolJob.id !== jobId) return;
      const raw = String(err || '');
      if (raw === 'cancelled') { activeToolJob = null; closeModal(); return; }
      activeToolJob.running = false;
      let kind = '';
      let detail = raw;
      const ix = raw.indexOf('|');
      if (ix > 0) {
        const head = raw.slice(0, ix);
        if (head === 'download' || head === 'encode') { kind = head; detail = raw.slice(ix + 1); }
      }
      activeToolJob.errorKind = kind;
      activeToolJob.errorDetail = detail;
      activeToolJob.error = detail;
      refreshJobDialog();
    }
  }
  async function setupToolEvents() {
    try {
      await listen('tool-progress', (evt) => {
        const p = (evt && evt.payload) || {};
        if (!activeToolJob || p.jobId !== activeToolJob.id) return;
        if (typeof p.percent === 'number') activeToolJob.percent = p.percent;
        if (p.phase) activeToolJob.phase = String(p.phase);
        if (typeof p.eta === 'number' && p.eta > 0) activeToolJob.eta = p.eta;
        if (p.text && !/^\d+%$/.test(String(p.text))) activeToolJob.statusText = String(p.text);
        const bar = document.getElementById('jobBar');
        if (bar) bar.style.width = Math.max(0, Math.min(100, activeToolJob.percent || 0)) + '%';
        const pctNode = document.getElementById('jobPct');
        if (pctNode) pctNode.textContent = activeToolJob.percent > 0 ? activeToolJob.percent + '%' : '';
        const barWrap = document.querySelector('.job-bar');
        if (barWrap) barWrap.classList.toggle('is-indeterminate', !(activeToolJob.percent > 0));
        const st = document.getElementById('jobStatus');
        if (st) st.textContent = jobStatusText(activeToolJob);
      });
    } catch {}
  }
  function showShortcuts() {
    const step = settings.skipStep || 10;
    const kbds = (...keys) => keys.map((k) => {
      if (k === '/') return '<span class="kbd-sep">/</span>';
      if (k === 'to') return '<span class="kbd-sep">' + esc(t('kbd_to')) + '</span>';
      const arr = /^[←→↑↓]$/.test(k) ? ' class="arr"' : '';
      return `<kbd${arr}>${esc(k)}</kbd>`;
    }).join('');
    const row = (keys, label) => `<div class="kbd-row" role="listitem"><span class="kbd-keys">${keys}</span><span class="kbd-act">${esc(label)}</span></div>`;
    const leftRows = [
      [kbds('Space', '/', 'K'), t('kbd_play_pause')],
      [kbds(',', '/', '.'), t('kbd_frame')],
      [kbds('J', '/', 'L'), t('kbd_jl', { n: step })],
      [kbds('←', '/', '→'), t('kbd_seek')],
      [kbds('↑', '/', '↓'), t('kbd_volume')],
      [kbds('Ctrl + Wheel'), t('display_zoom')],
      [kbds('M'), t('kbd_mute')],
      [kbds('Ctrl + S'), t('kbd_snapshot')],
      [kbds('Ctrl + C'), t('kbd_copyframe')],
      [kbds('Ctrl + O'), t('kbd_open')],
    ];
    const rightRows = [
      [kbds('C'), t('kbd_cc')],
      [kbds('F'), t('kbd_fs')],
      [kbds('Esc'), t('kbd_esc')],
      [kbds('T'), t('kbd_tracks')],
      [kbds('Shift + P', '/', 'Shift + N'), t('kbd_queue')],
      [kbds('R'), t('kbd_loop')],
      [kbds('[', '/', ']'), t('kbd_speed')],
      [kbds('0', 'to', '9'), t('kbd_percent')],
      [kbds('Ctrl + 0'), t('display_reset')],
      [kbds('?'), t('kbd_shortcuts')],
    ];
    const html = `<section class="kbd-dlg" role="dialog" aria-modal="true" aria-labelledby="kbdTitle">
      <header class="kbd-head"><h2 class="kbd-title" id="kbdTitle">${esc(t('kbd_title'))}</h2><button class="kbd-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="kbd-cols">
        <div class="kbd-col kl" role="list" aria-label="${escAttr(t('kbd_left_label'))}">${leftRows.map(([k, l]) => row(k, l)).join('')}</div>
        <div class="kbd-col kr" role="list" aria-label="${escAttr(t('kbd_right_label'))}">${rightRows.map(([k, l]) => row(k, l)).join('')}</div>
      </div>
    </section>`;
    openModal(html);
  }
  const FFMPEG_VERSION = '7.0.2';
  const APP_COPYRIGHT = 'Copyright © 2026 Richard';
  const LIC_TEXTS = {
    app: { title: 'Reyna', licence: 'GPL-3.0-or-later', copy: APP_COPYRIGHT, textKey: 'lic_gpl_notice' },
    mpv: { title: 'mpv 0.42.0', licence: 'GPL-3.0-or-later', copyKey: 'lic_copyright_mpv', textKey: 'lic_gpl_notice' },
    ffmpeg: { title: 'FFmpeg ' + FFMPEG_VERSION, licence: 'GPL-3.0-or-later', copyKey: 'lic_copyright_ffmpeg', textKey: 'lic_gpl_notice' },
    ytdlp: { title: 'yt-dlp', licence: 'Unlicense / GPL-3.0', copyKey: 'lic_copyright_ytdlp', textKey: 'lic_text_ytdlp' },
    whisper: { title: 'whisper.cpp', licence: 'MIT', copyKey: 'lic_copyright_whisper', textKey: 'lic_text_whisper' },
  };
  const LIC_SOURCES = {
    app: { title: 'Reyna', role: 'Reyna source code, licence files and release builds on GitHub:', urls: ['https://github.com/Richmond108/Reyna'] },
    mpv: { title: 'mpv 0.42.0', roleKey: 'lic_source_mpv', urls: ['https://github.com/mpv-player/mpv', 'https://github.com/shinchiro/mpv-winbuild-cmake'] },
    ffmpeg: { title: 'FFmpeg ' + FFMPEG_VERSION, roleKey: 'lic_source_ffmpeg', urls: ['https://github.com/FFmpeg/FFmpeg', 'https://www.gyan.dev/ffmpeg/builds/'] },
    ytdlp: { title: 'yt-dlp', roleKey: 'lic_source_ytdlp', urls: ['https://github.com/yt-dlp/yt-dlp'] },
    whisper: { title: 'whisper.cpp', roleKey: 'lic_source_whisper', urls: ['https://github.com/ggml-org/whisper.cpp'] },
  };
  function showLicences() {
    const row = (id, name, ver, licence, descKey, hasSource) => `<div class="lic-row">
      <div class="lic-top"><span class="lic-name">${esc(name)}</span>${ver ? `<span class="lic-ver">${esc(ver)}</span>` : ''}<span class="lic-tag">${esc(licence)}</span></div>
      <p class="lic-desc">${esc(t(descKey))}</p>
      <div class="lic-actions">
        <button class="lic-act" type="button" data-lic-id="${id}" data-lic-kind="text"><svg class="ic"><use href="#i-doc"/></svg><span>${esc(t('lic_view'))}</span></button>
        ${hasSource ? `<button class="lic-act" type="button" data-lic-id="${id}" data-lic-kind="source"><svg class="ic"><use href="#i-code"/></svg><span>${esc(t('lic_source'))}</span></button>` : ''}
      </div>
    </div>`;
    const html = `<section class="lic-modal" role="dialog" aria-modal="true" aria-labelledby="licTitle" aria-describedby="licSub">
      <header class="lic-head"><div><h2 class="lic-title" id="licTitle">${esc(t('lic_title'))}</h2><p class="lic-sub" id="licSub">${esc(t('lic_sub'))}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="lic-body" tabindex="0">
        <div class="lic-group"><div class="lic-sec">${esc(t('lic_application'))}</div>
          ${row('app', 'Reyna', '', 'GPL-3.0-or-later', 'lic_app_desc', true)}
        </div>
        <div class="lic-group"><div class="lic-sec">${esc(t('lic_third'))}</div>
          ${row('mpv', 'mpv', '0.42.0', 'GPL-3.0-or-later', 'lic_mpv_desc', true)}
          ${row('ffmpeg', 'FFmpeg', FFMPEG_VERSION, 'GPL-3.0-or-later', 'lic_ffmpeg_desc', true)}
          ${row('ytdlp', 'yt-dlp', '2026.12.12', 'Unlicense / GPL-3.0', 'lic_ytdlp_desc', true)}
          ${row('whisper', 'whisper.cpp', 'b5907', 'MIT', 'lic_whisper_desc', true)}
        </div>
      </div>
      <footer class="lic-foot"><span class="lic-esc"><kbd>Esc</kbd><span>${esc(t('esc_close'))}</span></span><button class="lic-close-btn" type="button" data-close-modal>${esc(t('close'))}</button></footer>
    </section>`;
    swapModal(html);
  }
  function openLicenceDetail(id, kind) {
    const isSource = kind === 'source';
    const meta = isSource ? LIC_SOURCES[id] : LIC_TEXTS[id];
    if (!meta) return;
    let bodyHtml = '';
    if (isSource) {
      const urls = meta.urls || [];
      const roleText = meta.role ? meta.role : (meta.roleKey ? t(meta.roleKey) : '');
      bodyHtml = `<p class="lic-detail-role">${esc(roleText)}</p>` + (urls.length
        ? `<div class="lic-links-list">${urls.map((u) => `<div class="lic-url-row"><a class="lic-url" href="${escAttr(u)}" target="_blank" rel="noopener">${esc(u)}</a><button class="lic-copy-link" type="button" data-copy-url="${escAttr(u)}">${esc(t('lic_copy_link'))}</button></div>`).join('')}</div>`
        : '');
    } else {
      const copyText = meta.copy !== undefined ? meta.copy : (meta.copyKey ? t(meta.copyKey) : '');
      const text = copyText ? copyText + '\n\n' + t(meta.textKey) : t(meta.textKey);
      bodyHtml = `<div class="lic-text" tabindex="0">${esc(text)}</div>`;
    }
    const html = `<section class="lic-modal lic-detail" role="dialog" aria-modal="true" aria-labelledby="licTitle">
      <header class="lic-head"><div><h2 class="lic-title" id="licTitle">${esc(isSource ? t('lic_source') : t('lic_view'))}</h2><p class="lic-sub">${esc(meta.titleKey ? t(meta.titleKey) : meta.title)}${meta.licence ? ' · ' + esc(meta.licence) : ''}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="lic-body">${bodyHtml}</div>
      <footer class="lic-foot"><span class="lic-esc"><kbd>Esc</kbd><span>${esc(t('esc_close'))}</span></span><span class="lic-foot-actions"><button class="lic-back-btn" type="button" data-lic-back>${esc(t('lic_back'))}</button><button class="lic-close-btn" type="button" data-close-modal>${esc(t('close'))}</button></span></footer>
    </section>`;
    swapModal(html);
  }  function showConfirm(text, yesLabel, cb, danger) {
    const html = `<div class="confirm-box"><h3>${esc(text)}</h3><div class="m-foot"><button class="btn secondary" data-close-modal>${esc(t('cancel'))}</button><button class="btn primary${danger ? ' danger' : ''}" id="confirmYes">${esc(yesLabel)}</button></div></div>`;
    openModal(html);
    const btn = $('#confirmYes');
    if (btn) btn.addEventListener('click', () => { closeModal(); cb(); });
  }
  // ---------------------------------------------------------------- settings and language
  let currentSettingsPage = 'general';
  const SETTINGS_WINDOW_WIDTH = 720;
  const WINDOW_MIN_WIDTH = 960;
  const WINDOW_MIN_HEIGHT = 600;
  const SETTINGS_PAGE_HEIGHTS = { general: 500, playback: 500, controls: 500, appearance: 500, about: 500 };
  let settingsReturnBounds = null;
  let settingsWindowWidth = null;
  function measureSettingsContentHeight() {
    const top = $('#settingsView .s-top');
    const head = $('#settingsView .s-head');
    const bodyEl = $('#sBody');
    const topH = top ? top.offsetHeight : 48;
    const headH = head ? head.offsetHeight + 12 : 0;
    const bodyH = bodyEl ? bodyEl.offsetHeight : 0;
    return topH + 20 + headH + bodyH + 16;
  }
  async function applySettingsWindowSize(page) {
    // The Settings window owns its own size now; the page never resizes the window.
    return;
  }
  async function openSettings(page) {
    const target = page || currentSettingsPage || 'general';
    if (IS_SETTINGS_WINDOW) { renderSettings(target); return; }
    closePopovers(); closeLangMenu(); closeHomeMenu(); closeQueuePanel(true);
    if (!PREVIEW) {
      try { await invoke('open_settings_window', { page: target }); return; } catch (e) { toast(esc(String(e))); }
    }
    if (currentMode !== 'settings') {
      if (appWindow && !PREVIEW) settingsReturnBounds = await readWindowBounds();
    }
    setMode('settings');
    renderSettings(target);
  }
  async function closeSettings() {
    closeLangMenu();
    if (IS_SETTINGS_WINDOW) {
      try { await invoke('settings_to_main'); return; } catch {}
      try { if (appWindow) await appWindow.close(); } catch {}
      return;
    }
    const restore = settingsReturnBounds;
    settingsReturnBounds = null;
    setMode('home');
    renderHome();
    if (restore) await setPhysicalWindowBounds(restore);
  }
  function applyLanguage() {
    applyStaticI18n();
    if (currentMode === 'settings') renderSettings(currentSettingsPage);
    else if (currentMode === 'home') renderHome();
    updateSkipLabels();
    applyFullscreenUi();
    updateToolbarLabels();
    updateHeadButton();
    if (P.file) { updatePlayerChrome(); updatePlayIcon(); renderMiniUi(); }
  }
  function shortSnapPath(p) {
    return p || '';
  }
  function previewControls(v) {
    const ic = (n, wrap) => {
      const s = `<svg class="tpi"><use href="#i-${n}"/></svg>`;
      return wrap ? `<span class="bub">${s}</span>` : s;
    };
    const w = v === 'glass';
    return ic('skipback', w) + ic('prev', w) + `<span class="tplay"><svg class="tpi"><use href="#i-play"/></svg></span>` + ic('next', w) + ic('skipfwd', w);
  }
  const UI_SCALES = [50, 75, 90, 100, 110, 125, 150];
  let updaterState = { status: 'idle', version: '', body: '', date: '', error: '', done: 0, total: 0, progress: 0 };
  let updateToastNode = null;
  let notifiedUpdateVersion = '';
  function updateToastText() {
    if (!updateToastNode) return;
    const label = updateToastNode.querySelector('.t-label');
    const btn = updateToastNode.querySelector('.t-btn');
    if (updaterState.status === 'found') {
      if (label) label.textContent = t('update_toast_title') + ': ' + updaterState.version;
      if (btn) { btn.textContent = t('update_toast_action'); btn.disabled = false; btn.hidden = false; }
    } else if (updaterState.status === 'downloading') {
      if (label) label.textContent = t('about_downloading') + ' ' + (updaterState.progress || 0) + '%';
      if (btn) { btn.disabled = true; btn.hidden = true; }
    }
  }
  function updateHeadButton() {
    const btn = document.getElementById('upHead');
    if (!btn) return;
    const label = btn.querySelector('.update-label');
    const st = updaterState.status;
    if (st === 'found') {
      if (label) label.textContent = t('about_updates');
      btn.hidden = false;
      btn.classList.remove('downloading');
      btn.removeAttribute('aria-busy');
      btn.title = t('update_toast_title') + ': ' + updaterState.version;
      btn.setAttribute('aria-label', btn.title);
    } else if (st === 'downloading') {
      const pct = Math.max(0, Math.min(100, updaterState.progress || 0));
      const text = t('about_downloading') + ' ' + pct + '%';
      if (label) label.textContent = text;
      btn.hidden = false;
      btn.classList.add('downloading');
      btn.style.setProperty('--up-progress', String(pct));
      btn.setAttribute('aria-busy', 'true');
      btn.title = text;
      btn.setAttribute('aria-label', text);
    } else {
      if (label) label.textContent = t('about_updates');
      btn.hidden = true;
      btn.classList.remove('downloading');
      btn.style.removeProperty('--up-progress');
      btn.removeAttribute('aria-busy');
    }
  }
  function updateAboutUi() {
    if (currentSettingsPage !== 'about') return;
    const stateEl = document.getElementById('upState');
    if (!stateEl) return;
    const checkEl = document.getElementById('upCheck');
    const btn = document.getElementById('upActionBtn');
    const icon = document.getElementById('upIcon');
    const statusBox = document.getElementById('upStatus');
    if (!checkEl || !btn) return;
    if (statusBox) statusBox.classList.remove('up-status-new', 'up-status-warn');
    const st = updaterState.status;
    if (st === 'checking') {
      stateEl.textContent = t('about_checking');
      checkEl.textContent = '';
      if (icon) icon.setAttribute('href', '#i-refresh');
      btn.disabled = true;
      btn.dataset.sact = 'check-updates';
      btn.innerHTML = `<svg class="ic spin"><use href="#i-refresh"/></svg><span>${esc(t('about_check'))}</span>`;
    } else if (st === 'found') {
      stateEl.textContent = t('about_found', { v: updaterState.version });
      checkEl.textContent = updaterState.body || updaterState.date || '';
      if (icon) icon.setAttribute('href', '#i-sparkle');
      if (statusBox) statusBox.classList.add('up-status-new');
      btn.disabled = false;
      btn.dataset.sact = 'update-install';
      btn.innerHTML = `<svg class="ic"><use href="#i-open-file"/></svg><span>${esc(t('about_install'))}</span>`;
    } else if (st === 'downloading') {
      stateEl.textContent = t('about_downloading');
      checkEl.textContent = (updaterState.progress || 0) + '%';
      if (icon) icon.setAttribute('href', '#i-refresh');
      btn.disabled = true;
      btn.dataset.sact = 'update-install';
      btn.innerHTML = `<svg class="ic dl-ic"><use href="#i-download"/></svg><span>${esc(t('about_downloading'))}</span>`;
    } else if (st === 'error') {
      stateEl.textContent = t('about_error');
      checkEl.textContent = updaterState.error || '';
      if (icon) icon.setAttribute('href', '#i-info');
      if (statusBox) statusBox.classList.add('up-status-warn');
      btn.disabled = false;
      btn.dataset.sact = 'check-updates';
      btn.innerHTML = `<svg class="ic"><use href="#i-refresh"/></svg><span>${esc(t('about_check'))}</span>`;
    } else {
      stateEl.textContent = t(st === 'uptodate' ? 'about_uptodate_title' : 'about_uptodate');
      checkEl.textContent = t(st === 'uptodate' ? 'about_checked_now' : 'about_checked');
      if (icon) icon.setAttribute('href', '#i-checkcircle');
      btn.disabled = false;
      btn.dataset.sact = 'check-updates';
      btn.innerHTML = `<svg class="ic"><use href="#i-refresh"/></svg><span>${esc(t('about_check'))}</span>`;
    }
  }
  async function checkForUpdates(manual) {
    if (PREVIEW) { if (manual) toast(esc(t('latest_build'))); return; }
    if (updaterState.status === 'checking' || updaterState.status === 'downloading') return;
    updaterState = { status: 'checking', version: '', body: '', date: '', error: '', done: 0, total: 0, progress: 0 };
    updateAboutUi();
    try {
      const res = await invoke('check_update');
      if (res && res.version) {
        updaterState = { status: 'found', version: String(res.version), body: res.body ? String(res.body) : '', date: res.date ? String(res.date) : '', error: '', done: 0, total: 0, progress: 0 };
        updateAboutUi();
        updateHeadButton();
        if (notifiedUpdateVersion !== updaterState.version) {
          notifiedUpdateVersion = updaterState.version;
          showUpdateToast(updaterState.version);
        }
      } else {
        updaterState.status = 'uptodate';
        updateAboutUi();
        updateHeadButton();
      }
    } catch (err) {
      updaterState.status = 'error';
      updaterState.error = String(err || '');
      updateAboutUi();
      updateHeadButton();
    }
  }
  function showUpdateToast(version) {
    if (!document.getElementById('toastRoot')) return;
    if (updateToastNode) dismissToast(updateToastNode);
    const node = el('div', 'toast update-toast', `<span class="t-label">${esc(t('update_toast_title'))}: ${esc(version)}</span><button class="t-btn" type="button">${esc(t('update_toast_action'))}</button>`);
    const btn = node.querySelector('.t-btn');
    btn.addEventListener('click', () => installAvailableUpdate());
    $('#toastRoot').appendChild(node);
    pruneToasts($('#toastRoot'));
    updateToastNode = node;
    setTimeout(() => { if (updateToastNode === node) { dismissToast(node); updateToastNode = null; } }, 25000);
  }
  async function installAvailableUpdate() {
    if (PREVIEW || updaterState.status === 'downloading') return;
    updaterState.status = 'downloading';
    updaterState.done = 0; updaterState.total = 0; updaterState.progress = 0;
    if (updateToastNode) { dismissToast(updateToastNode); updateToastNode = null; }
    updateAboutUi(); updateHeadButton();
    try {
      await invoke('install_update', { theme: settings.theme || 'ion', language: settings.language || 'en' });
      toast(esc(t('update_restart')));
    } catch (err) {
      updaterState.status = 'error';
      updaterState.error = String(err || '');
      updateAboutUi();
      updateHeadButton();
      toast(esc(t('job_failed') + ': ' + String(err || '')));
    }
  }
  async function setupUpdaterEvents() {
    try {
      await listen('update-progress', (evt) => {
        const p = (evt && evt.payload) || {};
        if (typeof p.chunk === 'number') updaterState.done = (updaterState.done || 0) + p.chunk;
        if (typeof p.total === 'number' && p.total > 0) updaterState.total = p.total;
        updaterState.progress = updaterState.total ? Math.min(100, Math.round((updaterState.done || 0) / updaterState.total * 100)) : 0;
        updateAboutUi();
        updateHeadButton();
        updateToastText();
      });
    } catch {}
  }
  function renderSettings(page) {
    const pageChanged = page !== currentSettingsPage;
    currentSettingsPage = page;
    applyStaticI18n();
    const sMain = document.querySelector('.settings .s-main');
    const prevScroll = sMain ? sMain.scrollTop : 0;
    const savedBadge = $('#sSaved');
    if (savedBadge) savedBadge.hidden = true;
    $$('#sNav button').forEach((b) => b.classList.toggle('is-on', b.dataset.page === page));
    $('#sTitle').textContent = t('s_' + page);
    updateProfileUi();
    const extra = $('#sHeadExtra');
    if (extra) extra.innerHTML = '';
    const body = $('#sBody');
    let html = '';
    if (page === 'general') {
      const curLang = langEntry(normalizeLang(settings.language)) || LANGS[0];
      const flag = `<img src="flags/${curLang.flag}" alt="">`;
      const langName = curLang.native;
      const langSecond = curLang.eng;
      const snap = shortSnapPath(settings.snapshotDir || '');
      const recFolder = shortSnapPath(settings.recordingDir || '');
      const dlFolder = shortSnapPath(settings.downloadDir || '');
      html = `
        <section class="gsection">
          <h2 class="section-label">${esc(t('profile_label'))}</h2>
          <div class="card gcard profile-card">
            <div class="grow profile-pick-row">
              <div class="grow-tx"><div class="row-title">${esc(t('profile_label'))}</div><p class="helper">${esc(t('profile_desc'))}</p></div>
              <div class="profile-pick-wrap">
                <div class="pb-pick profile-pick">
                  <button class="pb-select pb-pick-btn profile-pick-btn" id="profilePickBtn" type="button" data-sact="profileMenu" aria-haspopup="listbox" aria-expanded="false" aria-label="${escAttr(t('profile_label'))}"><span class="pb-pick-val" id="profilePickVal"></span><svg class="ic chev"><use href="#i-chevron"/></svg></button>
                  <div class="pb-pick-menu profile-pick-menu" id="profileMenu" role="listbox" hidden></div>
                </div>
                <button class="profile-rename" type="button" data-sact="profile-rename" title="${escAttr(t('profile_name_edit'))}" aria-label="${escAttr(t('profile_name_edit'))}"><svg class="ic"><use href="#i-edit"/></svg></button>
              </div>
            </div>
            <div class="profile-actions">
              <button class="btn-soft" type="button" data-sact="profile-new"><svg class="ic"><use href="#i-plus"/></svg><span>${esc(t('profile_new'))}</span></button>
              <button class="btn-soft" type="button" data-sact="profile-export"><svg class="ic"><use href="#i-folder"/></svg><span>${esc(t('profile_export'))}</span></button>
              <button class="btn-soft" type="button" data-sact="profile-import"><svg class="ic"><use href="#i-open-file"/></svg><span>${esc(t('profile_import'))}</span></button>
              <button class="btn-soft" type="button" data-sact="profile-reset"><svg class="ic"><use href="#i-refresh"/></svg><span>${esc(t('profile_reset'))}</span></button>
              <button class="btn-soft danger" type="button" data-sact="profile-delete"><svg class="ic"><use href="#i-trash"/></svg><span>${esc(t('profile_delete'))}</span></button>
            </div>
          </div>
        </section>
        <section class="gsection">
          <h2 class="section-label">${esc(t('lang_files'))}</h2>
          <div class="card gcard">
            <div class="grow">
              <div class="grow-tx"><div class="row-title">${esc(t('lang_label'))}</div><p class="helper">${esc(t('lang_applies'))}</p></div>
              <button class="select" type="button" id="langBtn"><span class="flag">${flag}</span><span>${esc(langName)}</span><span class="lang-second">· ${esc(langSecond)}</span><svg class="ic chev"><use href="#i-chevron"/></svg></button>
            </div>
            <div class="grow">
              <div class="grow-tx"><div class="row-title">${esc(t('open_files_label'))}</div><p class="helper">${esc(t('open_files_desc'))}</p></div>
              <div class="sseg c2" role="radiogroup">${[['same', 'same_window'], ['new', 'new_window']].map(([v, l]) => `<button class="sseg-btn ${settings.openFiles === v ? 'is-on' : ''}" data-sact="openfiles" data-val="${v}">${esc(t(l))}</button>`).join('')}<span class="seg-ind" aria-hidden="true"></span></div>
            </div>
            <div class="grow">
              <div class="grow-tx"><div class="row-title">${esc(t('snap_label'))}</div><p class="helper">${esc(t('snap_desc'))}</p></div>
              <div class="folder-ctl"><button class="folder-btn" data-sact="change-snapshot"><svg class="ic"><use href="#i-folder"/></svg><span>${esc(t('change'))}</span></button><span class="folder-path" title="${escAttr(settings.snapshotDir || '')}">${esc(snap)}</span></div>
            </div>
            <div class="grow">
              <div class="grow-tx"><div class="row-title">${esc(t('record_folder_label'))}</div><p class="helper">${esc(t('record_folder_desc'))}</p></div>
              <div class="folder-ctl"><button class="folder-btn" data-sact="change-recordings"><svg class="ic"><use href="#i-folder"/></svg><span>${esc(t('change'))}</span></button><span class="folder-path" title="${escAttr(settings.recordingDir || '')}">${esc(recFolder)}</span></div>
            </div>
            <div class="grow">
              <div class="grow-tx"><div class="row-title">${esc(t('dl_folder_label'))}</div><p class="helper">${esc(t('dl_folder_desc'))}</p></div>
              <div class="folder-ctl"><button class="folder-btn" data-sact="change-downloads"><svg class="ic"><use href="#i-folder"/></svg><span>${esc(t('change'))}</span></button><span class="folder-path" title="${escAttr(settings.downloadDir || '')}">${esc(dlFolder)}</span></div>
            </div>
          </div>
        </section>
        <section class="gsection">
          <h2 class="section-label">${esc(t('window_tray'))}</h2>
          <div class="card gcard">
            ${[['tray', 'closeToTray', 'tray_label', 'tray_desc'], ['remember', 'rememberWindow', 'remember_label', 'remember_desc']].map(([act, key, l, d]) => `<div class="grow"><div class="grow-tx"><div class="row-title">${esc(t(l))}</div><p class="helper">${esc(t(d))}</p></div><button class="switch ${settings[key] ? 'is-on' : ''}" data-sact="toggle-${act}" aria-label="${escAttr(t(l))}"></button></div>`).join('')}
          </div>
        </section>`;
    } else if (page === 'playback') {
      const resumeOpts = [['always', 'resume_always', 'resume_always_d'], ['never', 'resume_never', 'resume_never_d']];
      const uiLang = normalizeLang(settings.language);
      let preferredSub = settings.subLang || 'original';
      if (preferredSub === 'any') preferredSub = 'original';
      const subLangOpts = [['original', t('subs_lang_original')]].concat(orderedLangEntries(false).map((l) => [l.code, l.native]));
      const subLangCurrent = (subLangOpts.find(([v]) => v === preferredSub) || subLangOpts[0])[1];
      const subFlag = (v) => {
        const l = langEntry(v);
        return l ? `<span class="flag"><img src="flags/${l.flag}" alt=""></span>` : '<span class="flag flag-auto"><svg class="ic"><use href="#i-globe"/></svg></span>';
      };
      const autoOpts = [['off', 'subs_auto_off'], ['foreign', 'subs_auto_foreign'], ['always', 'subs_auto_always']];
      const autoMode = settings.subAuto || 'foreign';
      const autoDesc = t('subs_auto_' + autoMode + '_d');
      const edgeKey = subStyle.edge === 'outline' ? 'sub_edge_outline' : subStyle.edge === 'off' ? 'sub_edge_off' : 'sub_edge_shadow';
      const anchorKey = subStyle.anchor === 'middle' ? 'sub_anchor_middle' : subStyle.anchor === 'upper' ? 'sub_anchor_upper' : 'sub_anchor_lower';
      const styleSummary = subStyleSummaryText();
      html = `
        <div class="pb-grid">
          <div class="pb-col">
            <section class="card pb-card" aria-labelledby="h-continue">
              <h2 class="pb-card-title" id="h-continue">${esc(t('resume_label'))}</h2>
              <div class="pb-radios" role="radiogroup" aria-label="${escAttr(t('resume_label'))}">
                ${resumeOpts.map(([v, l, d]) => `<button class="pb-radio ${settings.resume === v ? 'is-on' : ''}" type="button" role="radio" aria-checked="${settings.resume === v ? 'true' : 'false'}" data-sact="resume" data-val="${v}"><span class="pb-rdot"><i></i></span><span class="pb-rtitle">${esc(t(l))}</span><span class="pb-rhelper">${esc(t(d))}</span></button>`).join('')}
              </div>
            </section>
            <section class="card pb-skip" aria-label="${escAttr(t('skip_label'))}">
              <span class="pb-skip-label">${esc(t('skip_label'))}</span>
              <div class="sseg c7 pb-skip-seg" role="radiogroup" aria-label="${escAttr(t('skip_label'))}">
                ${[5, 10, 15, 20, 30, 60, 120].map((v) => `<button class="sseg-btn ${settings.skipStep === v ? 'is-on' : ''}" type="button" role="radio" aria-checked="${settings.skipStep === v ? 'true' : 'false'}" data-sact="skip" data-val="${v}">${esc(t('sec_short', { n: v }))}</button>`).join('')}<span class="seg-ind" aria-hidden="true"></span>
              </div>
            </section>
            <section class="card pb-qcard" aria-label="${escAttr(t('quit_label'))}">
              <div class="pb-qtext"><span class="pb-qtitle">${esc(t('quit_label'))}</span><p class="helper pb-qhelper">${esc(t('quit_desc'))}</p></div>
              <button class="switch ${settings.quitWhenQueueEnds ? 'is-on' : ''}" type="button" role="switch" aria-checked="${settings.quitWhenQueueEnds ? 'true' : 'false'}" data-sact="toggle-quit" aria-label="${escAttr(t('quit_label'))}"></button>
            </section>
          </div>
          <div class="pb-col">
            <section class="card pb-subs" aria-labelledby="h-subs">
              <h2 class="pb-card-title pb-subs-title" id="h-subs">${esc(t('subs_card'))}</h2>
              <div class="pb-subrow">
                <div class="pb-subtop">
                  <div class="row-title">${esc(t('subs_lang_label'))}</div>
                  <div class="pb-pick">
                    <button class="pb-select pb-pick-btn" type="button" data-sact="subLangMenu" aria-haspopup="listbox" aria-expanded="false" aria-label="${escAttr(t('subs_lang_label'))}"><span class="pb-pick-val">${subFlag(preferredSub)}<span class="pb-lbl">${esc(subLangCurrent)}</span></span><svg class="ic chev"><use href="#i-chevron"/></svg></button>
                    <div class="pb-pick-menu sub-lang-menu" role="listbox" hidden>
                      <div class="pb-pick-search"><svg class="ic"><use href="#i-search"/></svg><input type="text" id="subLangSearch" autocomplete="off" spellcheck="false" placeholder="${escAttr(t('search'))}" aria-label="${escAttr(t('search'))}"></div>
                      <div class="pb-pick-list">
                        ${subLangOpts.map(([v, l]) => { const e = langEntry(v); const ds = (v + ' ' + l + ' ' + ((e && e.eng) || '') + (v === 'original' ? ' original' : '')).toLowerCase(); return `<button type="button" class="pb-pick-opt ${preferredSub === v ? 'is-on' : ''}" data-sub-lang="${v}" data-search="${escAttr(ds)}" role="option" aria-selected="${preferredSub === v ? 'true' : 'false'}"><span class="pb-opt-main">${subFlag(v)}<span class="pb-lbl">${esc(l)}</span></span>${preferredSub === v ? '<svg class="ic pb-opt-check"><use href="#i-check"/></svg>' : ''}</button>`; }).join('')}
                      </div>
                    </div>
                  </div>
                </div>
                <p class="helper">${esc(t('subs_lang_desc'))}</p>
              </div>
              <div class="pb-subrow">
                <div class="pb-subtop"><div class="row-title">${esc(t('subs_auto_label'))}</div></div>
                <div class="sseg c3" role="radiogroup" aria-label="${escAttr(t('subs_auto_label'))}">
                  ${autoOpts.map(([v, k]) => `<button class="sseg-btn ${autoMode === v ? 'is-on' : ''}" type="button" role="radio" aria-checked="${autoMode === v ? 'true' : 'false'}" data-sact="subauto" data-val="${v}">${esc(t(k))}</button>`).join('')}<span class="seg-ind" aria-hidden="true"></span>
                </div>
                <p class="helper" id="subAutoDesc">${esc(autoDesc)}</p>
              </div>
              <div class="pb-subrow">
                <div class="pb-subtop">
                  <div class="row-title">${esc(t('subs_sidecar_label'))}</div>
                  <button class="switch ${settings.subSidecar !== false ? 'is-on' : ''}" type="button" role="switch" aria-checked="${settings.subSidecar !== false ? 'true' : 'false'}" data-sact="toggle-subsidecar" aria-label="${escAttr(t('subs_sidecar_label'))}"></button>
                </div>
                <p class="helper">${esc(t('subs_sidecar_desc'))}</p>
              </div>
              <div class="pb-subrow">
                <div class="pb-subtop">
                  <div class="row-title">${esc(t('subs_style_label'))}</div>
                  <button class="btn-soft pb-customize" type="button" data-sact="sub-customize">${esc(t('subs_customize'))}</button>
                </div>
                <p class="helper pb-style-sum">${esc(styleSummary)}</p>
              </div>
            </section>
          </div>
        </div>`;
    } else if (page === 'controls') {
      const styles = [['clean', 'style_clean', 'style_clean_d2'], ['glass', 'style_glass', 'style_glass_d2']];
      if (extra) extra.innerHTML = `<button class="hrow-btn" type="button" data-sact="shortcuts"><svg class="ic"><use href="#i-kbd"/></svg><span>${esc(t('shortcuts_open'))}</span></button>`;
      html = `
        <div class="cstack">
          <section class="card ccard">
            <div class="ccard-head"><h2 class="row-title">${esc(t('toolbar_label'))}</h2></div>
            <div class="stage stage-${settings.controlStyle === 'glass' ? 'glass' : 'clean'}" id="tbStage">${tbCardPreviewHtml(tbPresetLayout(settings.toolbarPreset || 'default'))}</div>
            <div class="preset-row">
              <span class="preset-label">${esc(t('preset_label'))}</span>
              <div class="sseg c3">${['default', 'minimal', 'custom'].map((v) => `<button class="sseg-btn ${settings.toolbarPreset === v ? 'is-on' : ''}" data-sact="preset" data-val="${v}">${esc(t('preset_' + v))}</button>`).join('')}<span class="seg-ind" aria-hidden="true"></span></div>
              <button class="hrow-btn preset-edit" type="button" data-sact="customize-toolbar" title="${escAttr(t('customize_toolbar'))}" aria-label="${escAttr(t('customize_toolbar'))}"><svg class="ic"><use href="#i-sliders"/></svg></button>
            </div>
          </section>
          <section class="card ccard">
            <div class="ccard-head"><h2 class="row-title">${esc(t('control_style_label'))}</h2><span class="helper">${esc(t('control_style_desc'))}</span></div>
            <div class="ctl-tiles">
              ${styles.map(([v, l, d]) => `<button class="ctl-tile ${settings.controlStyle === v ? 'sel' : ''}" type="button" data-sact="style" data-val="${v}">
                <div class="tfoot"><span class="radio"><i></i></span><div class="ttx"><div class="tname">${esc(t(l))}</div><div class="tdesc">${esc(t(d))}</div></div></div>
                <div class="tpv ${v === 'glass' ? 'glass' : 'clean'}"><div class="tctrl">${previewControls(v)}</div></div>
              </button>`).join('')}
            </div>
          </section>
        </div>`;
    } else if (page === 'appearance') {
      const themes = [
        ['ion', 'theme_ion', 'theme_ion_d', '#070613', '#111026', '#1B193C', '#F5F5F7', '#A9A9B4', '#5DCCFF', '#9390FF', '#FF7BCB'],
        ['arc', 'theme_arc', 'theme_arc_d', '#0A0614', '#130D22', '#1D1533', '#F7F3FF', '#B9AFD0', '#7F9BFF', '#B882FF', '#FF72C2'],
        ['cobalt', 'theme_cobalt', 'theme_cobalt_d', '#050B1A', '#0B152A', '#12213F', '#F2F7FF', '#A9BAD9', '#56C8FF', '#8A96FF', '#E77FD8'],
        ['crimson', 'theme_crimson', '', '#100407', '#1B060B', '#2C0A12', '#FFF4F5', '#D3A7AE', '#FF8FA3', '#E6395A', '#9E1B3B'],
        ['cloudberry', 'theme_cloudberry', '', '#100A04', '#1B1006', '#2C1B0A', '#FFF6EE', '#D3B49C', '#FFD166', '#FF9F43', '#FF6F61'],
        ['gold', 'theme_gold', '', '#100D04', '#1B1506', '#2C230A', '#FFF9E8', '#C7B58C', '#FFE07A', '#F5C84C', '#FF9F43'],
        ['orchid', 'theme_orchid', 'theme_orchid_d', '#10060A', '#1C0B13', '#2E1220', '#FFF5F8', '#D1B0BE', '#FFA3C7', '#FF7BA8', '#D98BFF'],
        ['emerald', 'theme_emerald', 'theme_emerald_d', '#04110B', '#081A13', '#0D2B1F', '#F4FFF8', '#A8CDB9', '#34D399', '#6EE7B7', '#BEF264'],
        ['mint', 'theme_mint', 'theme_mint_d', '#04100C', '#091C16', '#0F2E23', '#F2FFF9', '#9EC9BB', '#3DDC97', '#5FE0D0', '#7AD8FF'],
      ];
      const opRow = (key, act, titleKey, descKey, min) => {
        const val = settings[key];
        const pct = ((val - min) / (100 - min) * 100).toFixed(1);
        return `<div class="op-row ${act === 'mini' ? 'op-mini' : 'op-controls'}" data-op-row="${act}" data-min="${min}">
          <div class="pv ${act === 'mini' ? 'pv-desktop' : 'pv-video'}">
            ${act === 'mini' ? '<div class="dp-win dp-w1"></div><div class="dp-win dp-w2"></div><div class="dp-task"></div><div class="pv-mini" data-mini-layer><div class="mm-art"></div><div class="mm-tx"><i class="mm-t1"></i><i class="mm-t2"></i><div class="mm-rail"><i></i></div></div><span class="mm-play"><svg viewBox="0 0 24 24"><path d="M8 5.4v13.2L19 12z" fill="currentColor"/></svg></span></div>' : '<div class="pv-band"><span class="pv-play"><svg viewBox="0 0 24 24"><path d="M8 5.4v13.2L19 12z" fill="currentColor"/></svg></span><span class="pv-track"><i></i></span><span class="pv-time"><i></i><i></i><i></i></span></div>'}
          </div>
          <div class="op-ctl">
            <div class="op-head"><span class="op-title">${esc(t(titleKey))}</span><span class="op-val" id="opVal-${act}">${val}%</span></div>
            <div class="op-slider"><input class="op-range" type="range" min="${min}" max="100" value="${val}" data-op="${act}" style="--pct:${pct}%"></div>
            <p class="op-helper">${esc(t(descKey))}</p>
          </div>
        </div>`;
      };
      const scaleIdx = Math.max(0, UI_SCALES.indexOf(uiScale()));
      const scalePct = (scaleIdx / (UI_SCALES.length - 1) * 100).toFixed(1);
      html = `
        <section class="card acard">
          <h2 class="acard-head">${esc(t('theme_heading'))}</h2>
          <div class="themes">
            ${themes.map(([v, l, d, t1, t2, t3, tx, mu, p1, p2, p3]) => `<button class="th ${settings.theme === v ? 'sel' : ''}" data-sact="theme" data-val="${v}" style="--t1:${t1};--t2:${t2};--t3:${t3};--tx:${tx};--mu:${mu};--p1:${p1};--p2:${p2};--p3:${p3}">
              <div class="mp"><div class="mp-card">
                <div class="mp-top"><span class="mp-badge"><svg class="ic"><use href="#i-play"/></svg></span><span class="mp-bars"><i class="b1"></i><i class="b2"></i></span></div>
                <div class="mp-rail"><i></i></div>
                <div class="mp-foot"><span class="mp-dot"></span><span class="mp-dot"></span><span class="mp-dot"></span><span class="mp-play"><svg class="ic"><use href="#i-play"/></svg></span></div>
              </div></div>
              <span class="chk"><svg class="ic"><use href="#i-check"/></svg></span>
              <div class="th-foot"><div class="th-name">${esc(t(l))}</div></div>
            </button>`).join('')}
          </div>
        </section>
        <section class="card acard scale-card">
          <div class="acard-head-row"><h2 class="acard-head">${esc(t('ui_scale_heading'))}</h2><span class="op-val" id="uiScaleVal">${uiScale()}%</span></div>
          <div class="scale-ctl">
            <input class="scale-range" id="uiScaleRange" type="range" min="0" max="${UI_SCALES.length - 1}" step="1" value="${scaleIdx}" style="--pct:${scalePct}%" aria-label="${escAttr(t('ui_scale_heading'))}">
            <div class="scale-steps">${UI_SCALES.map((v, i) => `<button type="button" class="scale-step ${i === scaleIdx ? 'is-on' : ''}" data-sact="uiscale" data-val="${v}" style="--i:${i}"><i></i><span>${v}%</span></button>`).join('')}</div>
          </div>
        </section>
        <section class="card acard">
          <h2 class="acard-head">${esc(t('opacity_heading'))}</h2>
          ${opRow('controlsOpacity', 'controls', 'op_controls', 'op_controls_d', 40)}
          ${opRow('miniOpacity', 'mini', 'op_mini', 'op_mini_d', 30)}
        </section>`;
    } else if (page === 'about') {
      html = `
        <div class="acols">
          <div class="acol">
            <section class="card appcard">
              <div class="app-top"><div class="app-mark"><svg class="ic"><use href="#i-logo"/></svg></div><div class="app-name">Reyna</div></div>
              <div class="app-ver"><span class="vname">${esc(appVersionLabel())}</span></div>
            </section>
            <section class="card upcard">
              <h2 class="row-title">${esc(t('about_updates'))}</h2>
              <div class="up-status" id="upStatus"><svg class="ic"><use id="upIcon" href="#i-checkcircle"/></svg><div><div class="up-state" id="upState">${esc(t('about_uptodate'))}</div><div class="up-check" id="upCheck">${esc(t('about_checked'))}</div></div></div>
              <button class="btn-primary" id="upActionBtn" data-sact="check-updates"><svg class="ic"><use href="#i-refresh"/></svg><span>${esc(t('about_check'))}</span></button>
              <p class="helper up-helper">${esc(t('about_check_desc'))}</p>
            </section>
          </div>
          <div class="acol">
            <section class="card liccard">
              <h2 class="row-title">${esc(t('about_licences'))}</h2>
              <div class="licrow"><div><div class="row-title">Reyna</div><p class="helper">${esc(t('about_nw'))}</p></div><button class="btn-soft" data-sact="licences">${esc(t('about_view'))}</button></div>
              <div class="licrow"><div><div class="row-title">${esc(t('about_third'))}</div><p class="helper">${esc(t('about_third_desc'))}</p></div><button class="btn-soft" data-sact="licences">${esc(t('about_view_licences'))}</button></div>
              <div class="licrow"><div><div class="row-title">${esc(t('whats_new_btn2'))}</div><p class="helper">${esc(appVersionLabel())}</p></div><button class="btn-soft" data-sact="whatsnew">${esc(t('about_changes_view'))}</button></div>
            </section>
          </div>
        </div>`;
    }
    body.innerHTML = html;
    updateProfileUi();
    initSegIndicators(body);
    if (page === 'controls') requestAnimationFrame(fitToolbarClusters);
    if (pageChanged) { body.classList.remove('page-in'); void body.offsetWidth; body.classList.add('page-in'); }
    if (page === 'about') { updateAboutUi(); if (IS_SETTINGS_WINDOW && updaterState.status === 'idle') checkForUpdates(false); }
    applySettingsWindowSize(page);
    if (sMain && !pageChanged) sMain.scrollTop = prevScroll;
  }
  function initSegIndicators(root) {
    $$('.sseg, .sp-seg, .seg', root || document).forEach((seg) => {
      let ind = seg.querySelector(':scope > .seg-ind');
      if (!ind) { ind = document.createElement('span'); ind.className = 'seg-ind'; ind.setAttribute('aria-hidden', 'true'); seg.insertBefore(ind, seg.firstChild); }
      ind.classList.add('no-anim');
      updateSegIndicator(seg);
      requestAnimationFrame(() => requestAnimationFrame(() => ind.classList.remove('no-anim')));
    });
  }
  function updateSegIndicator(seg) {
    if (!seg) return;
    const ind = seg.querySelector(':scope > .seg-ind');
    if (!ind) return;
    const btns = $$('button', seg).filter((b) => !b.classList.contains('seg-ind'));
    const active = btns.find((b) => b.classList.contains('is-on') || b.classList.contains('is-sel'));
    if (!active || seg.hidden) { ind.style.opacity = '0'; return; }
    const insetLeft = parseFloat(getComputedStyle(ind).left) || 0;
    const x = Math.max(0, active.offsetLeft - insetLeft);
    ind.style.opacity = '1';
    ind.style.width = active.offsetWidth + 'px';
    ind.style.transform = `translateX(${x}px)`;
  }
  function refreshSegIndicators(root) {
    $$('.sseg, .sp-seg, .seg', root || document).forEach((seg) => updateSegIndicator(seg));
    updateMiTabIndicator($('#modalRoot'));
  }
  function closeLangMenu() {
    const m = $('#langMenu');
    if (!m) return;
    const focusWasInside = m.contains(document.activeElement);
    const anchor = m._anchor && m._anchor.isConnected ? m._anchor : document.getElementById('langBtn');
    m.hidden = true;
    m.innerHTML = '';
    m._anchor = null;
    if (focusWasInside && anchor) { try { anchor.focus(); } catch {} }
  }
  function renderLangList(query) {
    const list = $('#langList');
    if (!list) return;
    const q = (query || '').toLowerCase().trim();
    const ordered = orderedLangEntries(false).concat(LANGS.filter((l) => !ENABLED_LANGS.includes(l.code)));
    const langs = ordered.filter((l) => !q || l.native.toLowerCase().includes(q) || l.eng.toLowerCase().includes(q) || l.code.includes(q));
    if (!langs.length) { list.innerHTML = `<div class="lang-empty">${esc(t('none'))}</div>`; return; }
    list.innerHTML = langs.map((l) => {
      const on = l.code === settings.language;
      const enabled = ENABLED_LANGS.includes(l.code);
      return `<button class="lang-opt ${on ? 'is-on' : ''}" data-code="${l.code}" ${enabled ? '' : 'disabled'}>
        <span class="flag">${l.flag ? `<img src="flags/${l.flag}" alt="">` : ''}</span><span class="native">${esc(l.native)}</span><span class="eng">${esc(l.eng)}</span>
        <svg class="lcheck"><use href="#i-check"/></svg>
      </button>`;
    }).join('');
  }
  function positionLangMenu(menu, anchor) {
    if (!menu || !anchor) return;
    const k = uiK(); const view = layoutView();
    const r = anchor.getBoundingClientRect();
    const w = menu.offsetWidth, h = menu.offsetHeight;
    const rtl = document.documentElement.dir === 'rtl';
    const anchorLeft = rtl ? r.left / k : r.right / k - w;
    menu.style.left = Math.max(8, Math.min(view.w - w - 8, anchorLeft)) + 'px';
    menu.style.right = 'auto';
    menu.style.top = Math.max(8, Math.min(view.h - h - 8, r.bottom / k + 6)) + 'px';
  }
  function openLangMenu(anchor) {
    const menu = $('#langMenu');
    menu._anchor = anchor || null;
    menu.innerHTML = `<div class="lang-list" id="langList"></div><div class="lang-search"><svg class="ic"><use href="#i-search"/></svg><input id="langSearch" placeholder="${escAttr(t('search'))}" autocomplete="off" spellcheck="false"></div>`;
    menu.hidden = false;
    renderLangList('');
    positionLangMenu(menu, anchor);
    requestAnimationFrame(() => {
      const list = $('#langList');
      const cur = list && list.querySelector('.lang-opt.is-on');
      if (!list || !cur) return;
      const lr = list.getBoundingClientRect();
      const cr = cur.getBoundingClientRect();
      list.scrollTop += (cr.top - lr.top) - Math.max(0, (lr.height - cr.height) / 2);
    });
    const input = $('#langSearch');
    if (input) setTimeout(() => input.focus(), 0);
  }
  let langWheelAt = 0;
  async function cycleLanguage(dir) {
    const list = orderedLangEntries(false);
    if (list.length < 2) return;
    const now = Date.now();
    if (now - langWheelAt < 120) return;
    langWheelAt = now;
    const idx = Math.max(0, list.findIndex((l) => l.code === normalizeLang(settings.language)));
    const next = list[(idx + (dir > 0 ? 1 : -1) + list.length) % list.length];
    if (!next || next.code === settings.language) return;
    settings.language = next.code;
    saveSettings();
    closeLangMenu();
    if (!(await withLocale(next.code))) return;
    applyLanguage();
    showSaved();
    const btn = $('#langBtn');
    if (btn) { try { btn.focus({ preventScroll: true }); } catch {} }
  }
  function activateSegBtn(btn) {
    const seg = btn && btn.closest('.sseg');
    if (!seg) return;
    $$('button', seg).forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-on', on);
      b.classList.toggle('is-sel', on);
      if (b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    updateSegIndicator(seg);
  }
  function setSwitchState(btn, on) {
    if (!btn) return;
    btn.classList.toggle('is-on', !!on);
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
  }
  function syncUiScaleUi() {
    const value = uiScale();
    const idx = Math.max(0, UI_SCALES.indexOf(value));
    const range = $('#uiScaleRange');
    if (range) { range.value = String(idx); range.style.setProperty('--pct', (idx / (UI_SCALES.length - 1) * 100).toFixed(1) + '%'); }
    const val = $('#uiScaleVal'); if (val) val.textContent = value + '%';
    $$('.scale-step').forEach((n) => {
      const on = parseInt(n.dataset.val, 10) === value;
      n.classList.toggle('is-on', on);
      n.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function refreshToolbarStage() {
    const stage = document.querySelector('#tbStage');
    if (!stage) return;
    stage.className = 'stage stage-' + (settings.controlStyle === 'glass' ? 'glass' : 'clean');
    stage.innerHTML = tbCardPreviewHtml(tbPresetLayout(settings.toolbarPreset || 'default'));
    delete stage.dataset.lanesReady;
    requestAnimationFrame(fitToolbarClusters);
  }
  function bindSettings() {
    $('#sBack').addEventListener('click', closeSettings);
    $('#sNav').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-page]');
      if (b) renderSettings(b.dataset.page);
    });
    const host = $('#settingsView');
    host.addEventListener('input', (e) => {
      if (!e.target || e.target.id !== 'subLangSearch') return;
      const q = e.target.value.trim().toLowerCase();
      const menu = e.target.closest('.pb-pick-menu');
      if (!menu) return;
      menu.querySelectorAll('.pb-pick-opt').forEach((o) => { o.hidden = !!q && !(o.dataset.search || '').includes(q); });
    });
    host.addEventListener('keydown', (e) => {
      if (!e.target || e.target.id !== 'subLangSearch') return;
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        const menu = e.target.closest('.pb-pick-menu');
        const wrap = menu && menu.closest('.pb-pick');
        if (menu) menu.hidden = true;
        const btn = wrap && wrap.querySelector('.pb-pick-btn');
        if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
      } else if (e.key === 'Enter') {
        const menu = e.target.closest('.pb-pick-menu');
        const first = menu && [...menu.querySelectorAll('.pb-pick-opt')].find((o) => !o.hidden);
        if (first) { e.preventDefault(); first.click(); }
      }
    });
    host.addEventListener('wheel', (e) => {
      if (!e.target.closest('#langBtn') || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      cycleLanguage(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    host.addEventListener('click', async (e) => {
      if (e.target.closest('#langBtn')) { const lm = $('#langMenu'); if (lm && !lm.hidden) { closeLangMenu(); return; } openLangMenu(e.target.closest('#langBtn')); return; }
      if (!e.target.closest('.pb-pick')) $$('.pb-pick-menu').forEach((m) => { if (!m.hidden) { m.hidden = true; const pb = m.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (pb) pb.setAttribute('aria-expanded', 'false'); } });
      const profOpt = e.target.closest('[data-profile-id]');
      if (profOpt) {
        const m = profOpt.closest('.pb-pick-menu');
        if (m) { m.hidden = true; const pb = m.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (pb) pb.setAttribute('aria-expanded', 'false'); }
        applyProfileById(profOpt.dataset.profileId);
        return;
      }
      const opt = e.target.closest('[data-sub-lang]');
      if (opt) {
        settings.subLang = opt.dataset.subLang;
        saveSettings();
        const wrap = opt.closest('.pb-pick');
        if (wrap) {
          wrap.querySelector('.pb-pick-menu').hidden = true;
          const btn = wrap.querySelector('.pb-pick-btn');
          if (btn) { btn.setAttribute('aria-expanded', 'false'); const val = btn.querySelector('.pb-pick-val'); const src = opt.querySelector('.pb-opt-main'); if (val && src) val.innerHTML = src.innerHTML; }
          wrap.querySelectorAll('.pb-pick-opt').forEach((n) => { const on = n === opt; n.classList.toggle('is-on', on); n.setAttribute('aria-selected', on ? 'true' : 'false'); const ck = n.querySelector('.pb-opt-check'); if (ck) ck.remove(); if (on) { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'ic pb-opt-check'); const use = document.createElementNS('http://www.w3.org/2000/svg', 'use'); use.setAttribute('href', '#i-check'); svg.appendChild(use); n.appendChild(svg); } });
        }
        showSaved();
        return;
      }
      const b = e.target.closest('[data-sact]');
      if (!b) return;
      const a = b.dataset.sact;
      if (a === 'profileMenu') {
        const wrap = b.closest('.pb-pick');
        const menu = wrap && wrap.querySelector('.pb-pick-menu');
        if (!menu) return;
        const open = menu.hidden;
        $$('.pb-pick-menu').forEach((m) => { m.hidden = true; const pb = m.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (pb) pb.setAttribute('aria-expanded', 'false'); });
        menu.hidden = !open;
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        return;
      }
      if (a === 'profile-rename') {
        const p = activeProfile();
        if (!p) return;
        if (p.builtin) { toast(esc(t('profile_default_protected'))); return; }
        showProfileNameDialog('profile_name_edit', p.name || '', async (name) => {
          p.name = name;
          saveProfilesState(false);
          renderSettings(currentSettingsPage);
          showSaved();
          toast(esc(t('profile_renamed')));
        }, p.id);
        return;
      }
      if (a === 'profile-new') {
        showProfileNameDialog('profile_name_title', '', async (name) => {
          const p = { id: newProfileId(), builtin: false, name, settings: profileSettingsSnapshot(settings), subStyle: profileSubSnapshot(subStyle) };
          profilesState.profiles.push(p);
          profilesState.activeId = p.id;
          saveProfilesState(true);
          await applyProfileById(p.id);
          toast(esc(t('profile_created')));
        });
        return;
      }
      if (a === 'profile-export') {
        const p = activeProfile();
        if (!p) return;
        const payload = { formatVersion: 1, app: 'Reyna', appVersion: '0.1.12', name: profileDisplayName(p), settings: profileSettingsSnapshot(p.settings), subStyle: profileSubSnapshot(p.subStyle) };
        try {
          const out = await invoke('profile_export_dialog', { json: JSON.stringify(payload, null, 2), suggested: sanitizeProfileFileName(profileDisplayName(p)) });
          if (out) showSavedFileToast(t('profile_exported'), out);
        } catch (err) { toast(esc(String(err))); }
        return;
      }
      if (a === 'profile-import') {
        try {
          const raw = await invoke('profile_import_dialog');
          if (!raw) return;
          const imp = parseImportedProfile(raw);
          if (!imp) { toast(esc(t('profile_bad_file'))); return; }
          imp.name = uniqueProfileName(imp.name || t('profile_mine'));
          profilesState.profiles.push(imp);
          profilesState.activeId = imp.id;
          saveProfilesState(true);
          await applyProfileById(imp.id);
          toast(esc(t('profile_imported')));
        } catch (err) { toast(esc(String(err))); }
        return;
      }
      if (a === 'profile-reset') {
        const p = activeProfile();
        if (!p) return;
        showConfirm(t('profile_reset_confirm'), t('profile_reset'), async () => {
          p.settings = profileSettingsSnapshot(DEFAULT_SETTINGS);
          p.subStyle = profileSubSnapshot(DEFAULT_SUBSTYLE);
          saveProfilesState(true);
          await applyProfileById(p.id);
          toast(esc(t('profile_reset_done')));
        });
        return;
      }
      if (a === 'profile-delete') {
        const p = activeProfile();
        if (!p || p.builtin) { toast(esc(t('profile_default_protected'))); return; }
        showConfirm(t('profile_delete_confirm'), t('profile_delete'), async () => {
          const id = p.id;
          profilesState.profiles = profilesState.profiles.filter((x) => x.id !== id || x.builtin);
          profilesState.activeId = 'default';
          saveProfilesState(true);
          await applyProfileById('default');
          toast(esc(t('profile_deleted')));
        });
        return;
      }
      if (a === 'subLangMenu') {
        const wrap = b.closest('.pb-pick');
        const menu = wrap && wrap.querySelector('.pb-pick-menu');
        if (!menu) return;
        const open = menu.hidden;
        $$('.pb-pick-menu').forEach((m) => { m.hidden = true; const pb = m.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (pb) pb.setAttribute('aria-expanded', 'false'); });
        menu.hidden = !open;
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) {
          const si = menu.querySelector('#subLangSearch');
          if (si) { si.value = ''; si.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(() => si.focus(), 0); }
        }
        return;
      }
      if (a === 'resume') {
        settings.resume = b.dataset.val; saveSettings();
        const group = b.closest('.pb-radios');
        if (group) group.querySelectorAll('.pb-radio').forEach((n) => { const on = n === b; n.classList.toggle('is-on', on); n.setAttribute('aria-checked', on ? 'true' : 'false'); });
        showSaved();
      }
      else if (a === 'skip') { settings.skipStep = parseInt(b.dataset.val, 10); saveSettings(); updateSkipLabels(); activateSegBtn(b); showSaved(); }
      else if (a === 'toggle-quit') { settings.quitWhenQueueEnds = !settings.quitWhenQueueEnds; saveSettings(); setSwitchState(b, settings.quitWhenQueueEnds); showSaved(); }
      else if (a === 'subauto') {
        settings.subAuto = b.dataset.val; saveSettings(); activateSegBtn(b);
        const desc = $('#subAutoDesc'); if (desc) desc.textContent = t('subs_auto_' + settings.subAuto + '_d');
        showSaved();
      }
      else if (a === 'toggle-subsidecar') { settings.subSidecar = settings.subSidecar === false; saveSettings(); setSwitchState(b, settings.subSidecar !== false); showSaved(); }
      else if (a === 'sub-customize') { showSubStyleDialog(); }
      else if (a === 'openfiles') { settings.openFiles = b.dataset.val; saveSettings(); activateSegBtn(b); showSaved(); }
      else if (a === 'toggle-tray') { settings.closeToTray = !settings.closeToTray; saveSettings(); invoke('set_close_to_tray', { enabled: !!settings.closeToTray }).catch(() => {}); setSwitchState(b, settings.closeToTray); showSaved(); }
      else if (a === 'toggle-remember') { settings.rememberWindow = !settings.rememberWindow; saveSettings(); setSwitchState(b, settings.rememberWindow); showSaved(); }
      else if (a === 'preset') { settings.toolbarPreset = b.dataset.val; saveSettings(); applyToolbarCustomization(); activateSegBtn(b); refreshToolbarStage(); showSaved(); }
      else if (a === 'customize-toolbar') { showCustomizeToolbar(); }
      else if (a === 'style') {
        settings.controlStyle = b.dataset.val === 'glass' ? 'glass' : 'clean'; saveSettings(); applyControlStyle();
        $$('.ctl-tile[data-sact="style"]').forEach((n) => n.classList.toggle('sel', n === b));
        refreshToolbarStage();
        showSaved();
      }
      else if (a === 'theme') {
        settings.theme = b.dataset.val; saveSettings(); applyTheme();
        $$('.th[data-sact="theme"]').forEach((n) => n.classList.toggle('sel', n === b));
        showSaved();
      }
      else if (a === 'uiscale') { settings.uiScale = parseInt(b.dataset.val, 10) || 100; saveSettings(); applyUiScale(); syncUiScaleUi(); showSaved(); }
      else if (a === 'shortcuts') showShortcuts();
      else if (a === 'licences') showLicences();
      else if (a === 'whatsnew') showWhatsNew();
      else if (a === 'check-updates') checkForUpdates(true);
      else if (a === 'update-install') installAvailableUpdate();
      else if (a === 'change-snapshot') {
        try {
          const dir = await invoke('dialog_open_folder');
          if (dir) {
            settings.snapshotDir = dir; saveSettings();
            const srow = b.closest('.grow');
            const pathNode = srow ? srow.querySelector('.folder-path') : null; if (pathNode) { pathNode.textContent = shortSnapPath(dir); pathNode.title = dir; }
            showSaved();
          }
        } catch (err) { toast(esc(String(err))); }
      }
      else if (a === 'change-recordings') {
        try {
          const dir = await invoke('dialog_open_folder');
          if (dir) {
            settings.recordingDir = dir; saveSettings();
            const rrow = b.closest('.grow');
            const pathNode = rrow ? rrow.querySelector('.folder-path') : null; if (pathNode) { pathNode.textContent = shortSnapPath(dir); pathNode.title = dir; }
            showSaved();
          }
        } catch (err) { toast(esc(String(err))); }
      }
      else if (a === 'change-downloads') {
        try {
          const dir = await invoke('dialog_open_folder');
          if (dir) {
            settings.downloadDir = dir; saveSettings();
            const drow = b.closest('.grow');
            const pathNode = drow ? drow.querySelector('.folder-path') : null; if (pathNode) { pathNode.textContent = shortSnapPath(dir); pathNode.title = dir; }
            showSaved();
          }
        } catch (err) { toast(esc(String(err))); }
      }
    });
    $('#langMenu').addEventListener('click', async (e) => {
      const opt = e.target.closest('.lang-opt');
      if (!opt || opt.disabled) return;
      const code = normalizeLang(opt.dataset.code);
      settings.language = code;
      saveSettings();
      closeLangMenu();
      if (!(await withLocale(code))) return;
      applyLanguage();
      showSaved();
    });
    $('#langMenu').addEventListener('input', (e) => {
      if (e.target.id === 'langSearch') renderLangList(e.target.value);
    });
    host.addEventListener('change', (e) => {
      if (e.target.closest('#uiScaleRange, input.op-range')) { settingsPersist.flush(); return; }
      const profSel = e.target.closest('select[data-profile-select]');
      if (profSel) { applyProfileById(profSel.value); return; }
      const sel = e.target.closest('select[data-ssub]');
      if (!sel) return;
      settings[sel.dataset.ssub] = sel.value;
      saveSettings();
      showSaved();
    });
    host.addEventListener('input', (e) => {
      const sr = e.target.closest('#uiScaleRange');
      if (sr) {
        const idx = Math.max(0, Math.min(UI_SCALES.length - 1, parseInt(sr.value, 10) || 0));
        const v = UI_SCALES[idx];
        settings.uiScale = v;
        const pct = (idx / (UI_SCALES.length - 1) * 100).toFixed(1);
        sr.style.setProperty('--pct', pct + '%');
        const valNode = $('#uiScaleVal');
        if (valNode) valNode.textContent = v + '%';
        $$('.scale-step').forEach((n) => { const on = parseInt(n.dataset.val, 10) === v; n.classList.toggle('is-on', on); n.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        applyUiScaleRaf.request();
        settingsPersist.schedule();
        return;
      }
      const r = e.target.closest('input.op-range');
      if (!r) return;
      const v = parseInt(r.value, 10);
      const min = parseInt(r.min, 10), max = parseInt(r.max, 10);
      const pct = ((v - min) / (max - min)) * 100;
      r.style.setProperty('--pct', pct.toFixed(1) + '%');
      const valNode = document.getElementById('opVal-' + r.dataset.op);
      if (valNode) valNode.textContent = v + '%';
      if (r.dataset.op === 'controls') settings.controlsOpacity = v;
      else settings.miniOpacity = v;
      applyControlsOpacityRaf.request();
      settingsPersist.schedule();
    });
  }  // ---------------------------------------------------------------- home + window + keys
  function bindHome() {
    const homeRoot = $('#homeView');
    if (homeRoot) {
      homeRoot.addEventListener('dragstart', (e) => {
        const source = e.target.closest('.card[data-card-play], .card[data-recent-play], .row[data-play]');
        if (!source) return;
        if (e.target.closest('button')) { e.preventDefault(); return; }
        const path = source.dataset.cardPlay || source.dataset.recentPlay || source.dataset.play;
        if (!path) return;
        homeDragPath = path;
        source.classList.add('is-card-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'copy';
          e.dataTransfer.setData('application/x-reyna-card', path);
          e.dataTransfer.setData('text/plain', path);
        }
        closeHomeMenu();
        if (currentMode === 'home' && $('#queuePanel').hidden) openQueuePanel();
      });
      homeRoot.addEventListener('dragend', () => { clearHomeCardDrag(); });
    }
    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (!b) return;
      const next = b.dataset.tab;
      if (next === currentTab) return;
      navSync();
      currentTab = next;
      const hc = $('#homeContent');
      if (hc) hc.scrollTop = 0;
      renderHome();
      navPush();
      if (currentTab === 'youtube') {
        const q = $('#ytQuery');
        if (q && !q.value && !ytLastRan) { try { q.focus({ preventScroll: true }); } catch {} }
      }
    });
    const ytForm = $('#ytSearchForm');
    if (ytForm) ytForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const i = $('#ytQuery');
      ytHistHide();
      const yv = i ? i.value : '';
      navSync();
      runYtSearch(yv);
      if (String(yv || '').trim()) navPush(); else navSync();
    });
    const ytInput = $('#ytQuery');
    if (ytInput) ytInput.addEventListener('input', () => {
      if (!ytInput.value.trim() && ytLastRan) {
        ytSeq++;
        ytQuery = ''; ytResults = []; ytErr = ''; ytLastRan = ''; ytLoading = false;
        renderYtResults();
      }
      ytHistRender();
    });
    if (ytInput) {
      ytInput.addEventListener('focus', () => ytHistRender());
      ytInput.addEventListener('click', () => ytHistRender());
      ytInput.addEventListener('keydown', (e) => { if (e.key === 'Escape') ytHistHide(); });
    }
    const ytHistBox = $('#ytHist');
    if (ytHistBox) {
      ytHistBox.addEventListener('mousedown', (e) => e.preventDefault());
      ytHistBox.addEventListener('click', (e) => {
        e.stopPropagation();
        const x = e.target.closest('[data-yt-hist-x]');
        if (x) {
          const row = x.closest('.yt-hist-row');
          if (!row || row.classList.contains('is-leaving')) return;
          const val = x.dataset.ytHistX || '';
          row.classList.add('is-leaving');
          row.style.height = row.offsetHeight + 'px';
          requestAnimationFrame(() => {
            row.style.height = '0px';
            row.style.opacity = '0';
            row.style.transform = 'translateY(-4px)';
            row.style.marginBottom = '-2px';
          });
          setTimeout(() => { ytHistoryRemove(val); ytHistRender(); }, 200);
          return;
        }
        if (e.target.closest('[data-yt-hist-clear]')) {
          ytHistoryClear();
          const box = $('#ytHist');
          if (!box) return;
          box.style.height = box.offsetHeight + 'px';
          box.style.overflow = 'hidden';
          requestAnimationFrame(() => {
            box.style.height = '0px';
            box.style.opacity = '0';
            box.style.paddingTop = '0';
            box.style.paddingBottom = '0';
            box.style.borderColor = 'transparent';
          });
          setTimeout(() => {
            box.style.height = '';
            box.style.opacity = '';
            box.style.overflow = '';
            box.style.paddingTop = '';
            box.style.paddingBottom = '';
            box.style.borderColor = '';
            ytHistHide();
          }, 200);
          return;
        }
        const go = e.target.closest('[data-yt-hist-go]');
        if (go) {
          const v = go.dataset.ytHistGo || '';
          const inp = $('#ytQuery');
          if (inp) inp.value = v;
          ytHistHide();
          navSync();
          runYtSearch(v);
          navPush();
        }
      });
    }
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#ytSearchForm')) ytHistHide();
    });
    const ytChips = $('#ytChips');
    if (ytChips) ytChips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-yt-filter]');
      if (!b) return;
      ytFilter = b.dataset.ytFilter || 'all';
      $$('#ytChips .yt-chip').forEach((c) => c.classList.toggle('is-on', c === b));
      renderYtResults();
      navSync();
    });
    const ytRes = $('#ytResults');
    if (ytRes) ytRes.addEventListener('click', (e) => {
      const ch = e.target.closest('[data-yt-ch]');
      if (ch) { e.preventDefault(); navSync(); openYtChannel(ch.dataset.ytCh); navPush(); return; }
      const play = e.target.closest('[data-yt-play]');
      if (play) { e.preventDefault(); playUrl(play.dataset.ytPlay); return; }
      const q = e.target.closest('[data-yt-queue]');
      if (q) { e.preventDefault(); queueAddLink(q.dataset.ytQueue); return; }
      const dl = e.target.closest('[data-yt-dl]');
      if (dl) { e.preventDefault(); showYtDownloadDialog({ url: dl.dataset.ytDl, title: dl.dataset.ytDlTitle || '', duration: Number(dl.dataset.ytDlDur) || 0 }); }
    });
    const ytChanEl = $('#ytChannel');
    if (ytChanEl) ytChanEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-yt-chan-back]')) { e.preventDefault(); if (NAV.ready && history.state && history.state.chan && history.length > 1) navGoBack(); else closeYtChannel(); return; }
      const tab = e.target.closest('[data-yt-chan-tab]');
      if (tab) { ytChanSetTab(tab.dataset.ytChanTab); return; }
      const play = e.target.closest('[data-yt-play]');
      if (play) { e.preventDefault(); playUrl(play.dataset.ytPlay); return; }
      const q = e.target.closest('[data-yt-queue]');
      if (q) { e.preventDefault(); queueAddLink(q.dataset.ytQueue); return; }
      const dl = e.target.closest('[data-yt-dl]');
      if (dl) { e.preventDefault(); showYtDownloadDialog({ url: dl.dataset.ytDl, title: dl.dataset.ytDlTitle || '', duration: Number(dl.dataset.ytDlDur) || 0 }); }
    });
    const ytChanSent = $('#ytChanSentinel');
    if (ytChanSent && 'IntersectionObserver' in window) {
      ytChanObserver = new IntersectionObserver((items) => {
        if (items.some((it) => it.isIntersecting) && ytChan && ytChan.hasMore && !ytChan.loading && !ytChan.loadingMore && !ytChan.error) ytChanLoad(false);
      }, { rootMargin: '320px' });
      ytChanObserver.observe(ytChanSent);
    }
    const homeScroll = $('#homeContent');
    if (homeScroll) homeScroll.addEventListener('scroll', updateYtStuck, { passive: true });
    $('#openFileBtn').addEventListener('click', openFileDialog);
    $('#openFolderBtn').addEventListener('click', openFolderDialog);
    $('#emptyOpenFile').addEventListener('click', openFileDialog);
    $('#emptyOpenFolder').addEventListener('click', openFolderDialog);
    $('#settingsBtn').addEventListener('click', () => openSettings('general'));
    const homeQueueBtn = $('#homeQueueBtn');
    if (homeQueueBtn) homeQueueBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleQueue(); });
    const toolsBtn = $('#toolsBtn');
    if (toolsBtn) toolsBtn.addEventListener('click', showToolsDialog);
    $('#updateBtn').addEventListener('click', showWhatsNew);
    $('#clearContinue').addEventListener('click', () => { showConfirm(t('clear_continue_confirm'), t('clear'), () => { collapseContinueSection(); }); });
    const clearRecentBtn = $('#clearRecent');
    if (clearRecentBtn) clearRecentBtn.addEventListener('click', () => { showConfirm(t('clear_recent_confirm'), t('clear'), () => { collapseRecentSection(); }); });
    const recentCards = $('#recentCards');
    if (recentCards) {
      recentCards.addEventListener('click', (e) => {
        const x = e.target.closest('[data-recent-x]');
        if (x) { e.stopPropagation(); removeRecentCard(x.closest('.recent-card'), x.dataset.recentX); return; }
        const card = e.target.closest('[data-recent-play]');
        if (card) playPath(card.dataset.recentPlay);
      });
      recentCards.addEventListener('contextmenu', (e) => {
        const card = e.target.closest('[data-recent-play]');
        if (!card) return;
        e.preventDefault();
        showHomeMenu(card.dataset.recentPlay, e.clientX, e.clientY);
      });
    }
    $('#clearLibrary').addEventListener('click', () => {
      const key = currentTab === 'music' ? 'clear_music_confirm' : currentTab === 'video' ? 'clear_video_confirm' : '';
      const lang = (settings && settings.language) || 'en';
      const dict = I18N[lang];
      const title = currentTab === 'home' ? t('lib_clear_confirm') : (dict && dict[key] ? t(key) : t('clear') + '?');
      showConfirm(title, t('clear'), () => {
        const removed = library.filter((i) => currentTab === 'music' ? i.kind === 'audio' : currentTab === 'video' ? i.kind !== 'audio' : true).map((i) => i.path);
        if (currentTab === 'music') library = library.filter((i) => i.kind !== 'audio');
        else if (currentTab === 'video') library = library.filter((i) => i.kind === 'audio');
        else library = [];
        if (currentTab === 'home') clearAllThumbCache();
        else clearThumbCacheFor(removed);
        saveLibrary();
        collapseLibrarySection(() => renderHome());
      });
    });
    $('#viewToggle').addEventListener('click', (e) => {
      const b = e.target.closest('.vt');
      if (!b) return;
      settings.libraryView = b.dataset.view;
      saveSettings();
      renderHome();
    });
    $('#continueCards').addEventListener('click', (e) => {
      const x = e.target.closest('[data-card-x]');
      if (x) { e.stopPropagation(); removeContinueCard(x.closest('#continueCards .card'), x.dataset.cardX); return; }
      const card = e.target.closest('[data-card-play]');
      if (card) playPath(card.dataset.cardPlay);
    });
    $('#libraryList').addEventListener('click', (e) => {
      const rowRemove = e.target.closest('[data-row-remove]');
      if (rowRemove) {
        e.stopPropagation();
        removeFromLibrary(rowRemove.dataset.rowRemove);
        return;
      }
      const rowPlay = e.target.closest('[data-row-play]');
      if (rowPlay) {
        e.stopPropagation();
        const items = filteredItems();
        const idx = items.findIndex((i) => i.path === rowPlay.dataset.rowPlay);
        if (idx >= 0) playFromList(items, idx); else playPath(rowPlay.dataset.rowPlay);
        return;
      }
      const more = e.target.closest('[data-row-more]');
      if (more) {
        e.stopPropagation();
        const r = more.getBoundingClientRect();
        const rtl = document.documentElement.dir === 'rtl';
        showHomeMenu(more.dataset.rowMore, rtl ? r.right : r.right - 190, r.bottom + 4);
        return;
      }
      const row = e.target.closest('.row[data-play]');
      if (row) {
        const items = filteredItems();
        const idx = items.findIndex((i) => i.path === row.dataset.play);
        if (idx >= 0) playFromList(items, idx); else playPath(row.dataset.play);
      }
    });
    $('#continueCards').addEventListener('contextmenu', (e) => {
      const card = e.target.closest('[data-card-play]');
      if (!card) return;
      e.preventDefault();
      showHomeMenu(card.dataset.cardPlay, e.clientX, e.clientY);
    });
    $('#libraryList').addEventListener('contextmenu', (e) => {
      const row = e.target.closest('.row[data-play]');
      if (!row) return;
      e.preventDefault();
      showHomeMenu(row.dataset.play, e.clientX, e.clientY);
    });
    $('#azIndex').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-letter]');
      if (!b) return;
      const letter = b.dataset.letter;
      const g = document.getElementById('libGroup_' + letter) || document.querySelector('#libraryList .group[data-letter="' + (window.CSS && CSS.escape ? CSS.escape(letter) : letter) + '"]');
      const target = g ? (g.querySelector('.group-head') || g) : null;
      if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
      $$('#azIndex button').forEach((n) => n.classList.toggle('is-on', n === b));
    });
    const homeContent = document.querySelector('#homeView .content');
    if (homeContent) {
      let azRaf = 0;
      homeContent.addEventListener('scroll', () => {
        if (azRaf) return;
        azRaf = requestAnimationFrame(() => {
          azRaf = 0;
          const wrap = $('#libraryList');
          if (!wrap || $('#librarySection').hidden) return;
          const top = homeContent.getBoundingClientRect().top + 18;
          let cur = null;
          $$('.group', wrap).forEach((g) => { const head = g.querySelector('.group-head') || g; if (!cur && head.getBoundingClientRect().bottom > top) cur = g; });
          if (!cur) cur = wrap.querySelector('.group:last-child');
          if (!cur) return;
          const letter = cur.dataset.letter;
          $$('#azIndex button').forEach((n) => n.classList.toggle('is-on', n.dataset.letter === letter));
        });
      });
    }
  }
  function bindWindowControls() {
    $$('[data-win]').forEach((b) => {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const a = b.dataset.win;
        if (!appWindow) return;
        try {
          if (a === 'min') await appWindow.minimize();
          else if (a === 'max') { await toggleChromeFullscreen(); }
          else if (a === 'close') {
            if (IS_SETTINGS_WINDOW) { await appWindow.close(); return; }
            saveProgress(true); saveAll(); await appWindow.close();
          }
        } catch {}
      });
    });
    const homeTop = document.querySelector('#homeView .topbar');
    if (homeTop) homeTop.addEventListener('dblclick', (e) => {
      if (e.target.closest('button, input, select, textarea, a, .update-btn')) return;
      e.preventDefault();
      toggleChromeFullscreen();
    });
    const setTop = document.querySelector('#settingsView .s-top');
    if (setTop) setTop.addEventListener('dblclick', (e) => {
      if (e.target.closest('button, input, select, textarea, a')) return;
      e.preventDefault();
      toggleChromeFullscreen();
    });
    document.addEventListener('mousedown', async (e) => {
      if (e.button !== 0 || !appWindow) return;
      if (e.target.closest('button, input, select, textarea, a, [data-no-drag]')) return;
      if (e.target.hasAttribute && e.target.hasAttribute('data-tauri-drag-region')) return;
      const region = e.target.closest && e.target.closest('[data-tauri-drag-region]');
      if (!region) return;
      try { await appWindow.startDragging(); } catch {}
    });
  }
  function bindDragDrop() {
    const overlay = $('#dropOverlay');
    const queuePanel = $('#queuePanel');
    const queueOpen = () => !!(queuePanel && !queuePanel.hidden);
    const markQueueDrop = (on) => {
      if (!queuePanel) return;
      queuePanel.classList.toggle('is-file-over', !!(on && queueOpen()));
    };
    const handleDrop = async (paths) => {
      if (!Array.isArray(paths) || !paths.length) return;
      markQueueDrop(false);
      if (queueOpen()) { await queueAddPaths(paths); return; }
      const media = await expandPaths(paths);
      if (!media.length) return;
      if (!P.queue.length && !P.active && await openInNewWindowIfNeeded(media)) return;
      await handleFiles(media, { play: true });
    };
    try {
      listen('tauri://drag-enter', () => {
        if (currentMode === 'home' && overlay) overlay.classList.add('is-on');
        markQueueDrop(true);
      }).catch(() => {});
      listen('tauri://drag-over', () => {
        if (currentMode === 'home' && overlay) overlay.classList.add('is-on');
        markQueueDrop(true);
      }).catch(() => {});
      listen('tauri://drag-leave', () => {
        if (overlay) overlay.classList.remove('is-on');
        markQueueDrop(false);
      }).catch(() => {});
      listen('tauri://drag-drop', async (evt) => {
        if (overlay) overlay.classList.remove('is-on');
        const payload = (evt && evt.payload) || {};
        await handleDrop(payload.paths || []);
      }).catch(() => {});
    } catch {}
  }
  function bindKeyboard() {
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const code = e.code || '';
      const lk = (e.key || '').toLowerCase();
      const is = (letter) => code === 'Key' + letter.toUpperCase() || lk === letter;
      const ctrlOnly = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
      if (e.key === 'Escape') {
        if (!$('#langMenu').hidden) { closeLangMenu(); return; }
        const pick = document.querySelector('.pb-pick-menu:not([hidden])');
        if (pick) {
          pick.hidden = true;
          const pb = pick.closest('.pb-pick')?.querySelector('.pb-pick-btn');
          if (pb) { pb.setAttribute('aria-expanded', 'false'); try { pb.focus(); } catch {} }
          return;
        }
        if ($('#modalRoot').children.length) { closeModal(); return; }
        if (IS_SETTINGS_WINDOW || currentMode === 'settings') { closeSettings(); return; }
        if (P.isFs) { e.preventDefault(); toggleFullscreen(false); return; }
        if (anyOverlayOpen()) {
          const qp = $('#queuePanel');
          const focusInQueue = !qp.hidden && qp.contains(document.activeElement);
          closePopovers();
          if (!qp.hidden) collapseQueuePanel();
          if (focusInQueue) {
            const goFocus = () => { const target = currentMode === 'home' ? $('#qPillMain') : $('#queueBtn'); if (target) { try { target.focus(); } catch {} } };
            if (currentMode === 'home') setTimeout(goFocus, 200); else goFocus();
          }
          wakeUi();
          return;
        }
        if (currentMode === 'player') playerBack();
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      if (ctrlOnly && !IS_SETTINGS_WINDOW && (code === 'KeyO' || lk === 'o')) { e.preventDefault(); openFileDialog(); return; }
      if (currentMode !== 'player' || !P.active) return;
      if (anyOverlayOpen() || !$('#langMenu').hidden) {
        if (is('m') && !e.ctrlKey && !e.altKey && !e.metaKey) { toggleMuted(); wakeUi(); }
        if (!$('#langMenu').hidden || $('#modalRoot').children.length) return;
        if (is('t') && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); const tb = $('#tracksBtn'); if (tb) tb.click(); wakeUi(); return; }
        if (is('c') && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          const wasCC = !$('#ccMenu').hidden;
          closePopovers();
          if (wasCC && hasSubs()) toggleCC();
          else if (hasSubs()) toggleCC();
          else { const cb = $('#ccBtn'); if (cb) togglePopover('ccMenu', cb, renderCCMenu); }
          wakeUi();
          return;
        }
        return;
      }
      const step = settings.skipStep || 10;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (code === 'KeyS' || lk === 's')) { e.preventDefault(); takeSnapshot(); wakeUi(); return; }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (code === 'KeyC' || lk === 'c')) { e.preventDefault(); copyFrame(); wakeUi(); return; }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === '0' || code === 'Digit0' || code === 'Numpad0')) { e.preventDefault(); resetDisplayView(); return; }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && is('f')) { e.preventDefault(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) {
        if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          const delta = (e.key === 'ArrowUp' ? 2 : -2) * (e.shiftKey ? 5 : 1);
          subStyle.lift = Math.max(0, Math.min(70, (Number(subStyle.lift) || 0) + delta));
          saveSubStyle(); applySubStyle();
          osd(t('sub_position') + ': ' + subStyle.lift + ' %');
          wakeUi();
        }
        return;
      }
      if (e.shiftKey && is('p')) { e.preventDefault(); nextTrack(-1); wakeUi(); return; }
      if (e.shiftKey && is('n')) { e.preventDefault(); nextTrack(1); wakeUi(); return; }
      if (e.key === '[' || e.key === ']' || code === 'BracketLeft' || code === 'BracketRight') {
        e.preventDefault();
        const right = e.key === ']' || code === 'BracketRight';
        const cur = P.speed || 1;
        const idx = SPEEDS.findIndex((s) => Math.abs(s - cur) < 0.001);
        let next = null;
        if (idx >= 0) next = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, idx + (right ? 1 : -1)))];
        else if (right) next = SPEEDS.find((s) => s > cur) || null;
        else next = SPEEDS.slice().reverse().find((s) => s < cur) || null;
        if (next != null) setSpeed(next);
        wakeUi();
        return;
      }
      if (code === 'Space' || e.key === ' ' || is('k')) { e.preventDefault(); togglePlay(); wakeUi(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); skipBy(-5); wakeUi(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); skipBy(5); wakeUi(); return; }
      if (is('j')) { e.preventDefault(); skipBy(-step); wakeUi(); return; }
      if (is('l')) { e.preventDefault(); skipBy(step); wakeUi(); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); stepVolume(1); wakeUi(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); stepVolume(-1); wakeUi(); return; }
      if (e.key === ',' || code === 'Comma') { e.preventDefault(); invoke('mpv_simple_command', { command: 'frame-back-step' }).catch(() => {}); wakeUi(); return; }
      if (e.key === '.' || code === 'Period') { e.preventDefault(); invoke('mpv_simple_command', { command: 'frame-step' }).catch(() => {}); wakeUi(); return; }
      if (e.key === '?' || (e.shiftKey && (code === 'Slash' || code === 'Digit7'))) { e.preventDefault(); showShortcuts(); wakeUi(); return; }
      if (is('t')) { e.preventDefault(); const b = $('#tracksBtn'); if (b) b.click(); wakeUi(); return; }
      if (is('r')) { e.preventDefault(); P.loop = P.loop === 'off' ? 'all' : 'off'; renderQueue(); renderMoreMenu(); osd(t(P.loop === 'all' ? 'loop_all' : 'loop_off')); wakeUi(); return; }
      if (is('m')) { e.preventDefault(); toggleMuted(); wakeUi(); return; }
      if (is('f')) { e.preventDefault(); toggleFullscreen(); return; }
      if (is('c')) {
        e.preventDefault();
        if (!hasSubs()) { const cb = $('#ccBtn'); if (cb) togglePopover('ccMenu', cb, renderCCMenu); }
        else toggleCC();
        wakeUi(); return;
      }
      if (e.key >= '0' && e.key <= '9' && P.duration) {
        e.preventDefault();
        const pos = (parseInt(e.key, 10) / 10) * P.duration;
        P.time = pos; updateTimes(); updateSeek();
        invoke('mpv_seek', { pos }).catch(() => {});
      }
      wakeUi();
    });
  }
  function bindDocument() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('#upHead')) { installAvailableUpdate(); return; }
      const qpOpen = $('#queuePanel');
      if (currentMode === 'home' && qpOpen && !qpOpen.hidden && !e.target.closest('#queuePanel, #homeQueueBtn, #queuePill, .ctx-menu, .popover, .modal-back, .toast, .lang-menu, #qItemMenu, .card, .row, button, a, input, select, textarea, label, [role="button"]')) {
        closeQueuePanel();
      }
      if (!e.target.closest('.pb-pick')) $$('.pb-pick-menu').forEach((m) => { m.hidden = true; const pb = m.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (pb) pb.setAttribute('aria-expanded', 'false'); });
      const hm = e.target.closest('[data-hm]');
      if (hm) {
        const path = hm.dataset.path;
        const a = hm.dataset.hm;
        closeHomeMenu();
        handleHomeMenuAction(a, path);
        return;
      }
      if (e.target.closest('[data-hm]')) return;
      if (libMenuNode && !e.target.closest('.ctx-menu')) closeHomeMenu();
      if (!$('#langMenu').hidden && !e.target.closest('.lang-menu') && !e.target.closest('#langBtn')) closeLangMenu();
      if (!e.target.closest('#qItemMenu')) closeQueueItemMenu();
      if (P.active && !e.target.closest('.popover, .ctx-menu, #tracksBtn, #speedBtn, #ccBtn, #aoMoreBtn, #queueBtn, #queuePanel, .toast')) closePopovers();
    });
    const flushSliderPersists = () => {
      try { settingsPersist.flush(); } catch {}
      try { subStylePersist.flush(); } catch {}
    };
    document.addEventListener('pointerup', flushSliderPersists, true);
    document.addEventListener('pointercancel', flushSliderPersists, true);
    document.addEventListener('blur', flushSliderPersists, true);
    window.addEventListener('pagehide', flushSliderPersists);
    window.addEventListener('beforeunload', () => { try { saveProgress(true); flushSliderPersists(); saveAll(); } catch {} });
  }

  async function saveWindowBounds() {
    if (!appWindow || !settings.rememberWindow || winMode !== 'normal' || currentMode === 'settings' || customWindowSize) return;
    if (P.isFs || performance.now() < windowTransitionUntil) return;
    try {
      if (typeof appWindow.isMaximized === 'function' && await appWindow.isMaximized()) return;
      if (typeof appWindow.isFullscreen === 'function' && await appWindow.isFullscreen()) return;
      const s = await appWindow.outerSize();
      if (s.width < WIN_MIN_W || s.height < WIN_MIN_H) return;
      const scr = screenPhysicalSize();
      if (scr.w > 0 && s.width > scr.w - 4) return;
      if (scr.h > 0 && s.height > scr.h - 4) return;
      const p = await appWindow.outerPosition();
      if (P.isFs) return;
      store.set('reyna.window.v2', { w: s.width, h: s.height, x: p.x, y: p.y });
    } catch {}
  }
  async function restoreWindowBounds() {
    if (!appWindow) return;
    normalMinApplied = 0;
    await setWindowMinSize(WIN_MIN_W, WIN_MIN_H);
    if (!settings.rememberWindow) return;
    const b = store.get('reyna.window.v2', null);
    if (!validNormalBounds(b)) return;
    try {
      if (tauri.window.PhysicalSize) await appWindow.setSize(new tauri.window.PhysicalSize(b.w, b.h));
      if (typeof b.x === 'number' && typeof b.y === 'number' && tauri.window.PhysicalPosition) await appWindow.setPosition(new tauri.window.PhysicalPosition(b.x, b.y));
    } catch {}
  }
  function ensureWindowResizeHandles() {
    if (!IS_SETTINGS_WINDOW || !appWindow || typeof appWindow.startResizeDragging !== 'function') return;
    if ($('#winResizeHandles')) return;
    const wrap = el('div');
    wrap.id = 'winResizeHandles';
    wrap.className = 'win-resize-handles';
    [['n', 'North'], ['e', 'East'], ['s', 'South'], ['w', 'West'], ['ne', 'NorthEast'], ['nw', 'NorthWest'], ['se', 'SouthEast'], ['sw', 'SouthWest']].forEach(([cls, dir]) => {
      const h = el('div', 'win-resize-h ' + cls);
      h.addEventListener('pointerdown', async (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        try {
          const maxed = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => false) : false;
          if (maxed) {
            await appWindow.unmaximize();
            await syncFullscreenState();
            return;
          }
          await appWindow.startResizeDragging(dir);
        } catch {}
      });
      wrap.appendChild(h);
    });
    document.body.appendChild(wrap);
  }
  async function initSettingsWindow() {
    document.documentElement.classList.add('settings-window');
    document.body.classList.add('settings-window');
    await loadAppVersion();
    await syncLanguage();
    applyTheme();
    applyControlsOpacity();
    applyUiScale();
    applyStaticI18n();
    setMode('settings');
    bindSettings();
    bindModalRoot();
    bindWindowControls();
    ensureWindowResizeHandles();
    try { if (appWindow && typeof appWindow.setResizable === 'function') await appWindow.setResizable(true); } catch {}
    bindKeyboard();
    bindDocument();
    setupUpdaterEvents();
    try {
      if (!settings.recordingDir) {
        const def = await invoke('default_recordings_dir');
        if (def) { settings.recordingDir = def; saveSettings(); }
      }
    } catch { settings.recordingDir = settings.recordingDir || 'Videos\\Reyna Recordings'; }
    try {
      if (!settings.downloadDir) {
        const def = await invoke('default_downloads_dir');
        if (def) { settings.downloadDir = def; saveSettings(); }
      }
    } catch { settings.downloadDir = settings.downloadDir || 'Downloads\\Reyna'; }
    renderSettings(QUERY.get('page') || 'general');
    syncFullscreenState();
    const settingsView = $('#settingsView');
    const replaySettingsEnter = () => {
      if (!settingsView) return;
      settingsView.style.animation = 'none';
      void settingsView.offsetWidth;
      settingsView.style.animation = '';
    };
    let settingsResizeSync = 0;
    window.addEventListener('resize', () => {
      closeLangMenu(); repositionSettingsMenus();
      requestAnimationFrame(() => { refreshSegIndicators(); fitToolbarClusters(); });
      clearTimeout(settingsResizeSync);
      settingsResizeSync = setTimeout(() => { syncFullscreenState(); refreshSegIndicators(); fitToolbarClusters(); }, 120);
    });
    try {
      await listen('settings-page', (evt) => {
        closeModal(); closeLangMenu();
        renderSettings((evt && evt.payload) || 'general');
        replaySettingsEnter();
      });
      await listen('settings-changed', async (evt) => {
        const raw = evt && evt.payload;
        if (!raw || typeof raw !== 'object') return;
        if (isSelfEcho('settings-changed', raw)) return;
        settings = Object.assign({}, DEFAULT_SETTINGS, settings, raw);
        normalizeSettings();
        await syncLanguage();
        applyTheme(); applyControlsOpacity(); applyUiScale();
        applyStaticI18n();
      });
      await listen('substyle-changed', (evt) => applyExternalSubStyle(evt && evt.payload));
    } catch {}
    try { if (appWindow && appWindow.show) await appWindow.show(); } catch {}
    requestAnimationFrame(replaySettingsEnter);
  }
  function repositionSettingsMenus() {
    const menu = $('#langMenu');
    if (menu && !menu.hidden) {
      const btn = $('#langBtn');
      if (btn) positionLangMenu(menu, btn);
    }
  }
  function bindRemoteThumbFallback() {
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      const src = img.currentSrc || img.src || '';
      if (!/i\.ytimg\.com\/vi\/[^/]+\/hq720\.jpg/.test(src) || img.dataset.ytFallback === '1') return;
      img.dataset.ytFallback = '1';
      img.src = src.replace('/hq720.jpg', '/mqdefault.jpg');
    }, true);
  }
  function revealMainWindow() {
    if (mainWindowRevealed || PREVIEW || IS_SETTINGS_WINDOW) return;
    mainWindowRevealed = true;
    const show = () => requestAnimationFrame(() => requestAnimationFrame(async () => {
      try {
        await invoke('show_main_window');
      } catch {
        try { if (appWindow && typeof appWindow.show === 'function') await appWindow.show(); } catch {}
      }
    }));
    const started = Date.now();
    const waitThumbs = () => {
      try { scanLazyFallback(); } catch {}
      const pending = thumbRunning > 0 || thumbQueue.length > 0 || thumbPending.size > 0;
      if (!pending || Date.now() - started > 500) { show(); return; }
      setTimeout(waitThumbs, 30);
    };
    waitThumbs();
  }
  // ---------------------------------------------------------------- navigation history
  const NAV = { ready: false, applying: false, pending: null, hasPending: false };
  const navLastTime = new Map();
  let navScrollTimer = 0;
  function navCapture() {
    if (currentMode === 'player' && P.file) {
      return { reynaNav: 1, mode: 'player', path: P.file.path, t: Math.round(P.time || 0) };
    }
    const host = $('#homeContent');
    const st = { reynaNav: 1, mode: 'home', tab: currentTab, scroll: host ? Math.round(host.scrollTop) : 0 };
    if (currentTab === 'youtube') {
      st.query = ytLastRan || ytQuery || '';
      st.filter = ytFilter || 'all';
      if (ytChan) st.chan = { url: ytChan.url, name: (ytChan.channel && ytChan.channel.name) || '', tab: ytChan.tab || '' };
    }
    return st;
  }
  function navSync() {
    if (!NAV.ready || NAV.applying) return;
    try { history.replaceState(navCapture(), '', location.href); } catch {}
  }
  function navPush(state) {
    if (!NAV.ready || NAV.applying) return;
    try { history.pushState(state || navCapture(), '', location.href); } catch {}
  }
  function navScrollRestore(top) {
    const host = $('#homeContent');
    if (!host) return;
    const put = () => { host.scrollTop = top || 0; };
    put();
    requestAnimationFrame(() => { put(); requestAnimationFrame(put); });
    setTimeout(put, 200);
    setTimeout(put, 520);
  }
  async function navWaitChanLoad() {
    for (let i = 0; i < 26 && ytChan && (ytChan.loading || ytChan.loadingMore); i++) {
      await new Promise((r) => setTimeout(r, 120));
    }
  }
  async function navDrain() {
    if (NAV.applying) return;
    NAV.applying = true;
    try {
      while (NAV.hasPending) {
        NAV.hasPending = false;
        const next = NAV.pending;
        NAV.pending = null;
        try { await navApply(next); } catch {}
      }
    } finally {
      NAV.applying = false;
    }
  }
  async function navApply(st) {
    if (!st || st.reynaNav !== 1) return;
    {
      if (st.mode === 'player' && st.path) {
        let item = library.find((i) => i.path === st.path);
        if (!item && /^https?:/i.test(st.path)) {
          item = libItem(st.path);
          item.kind = 'video';
          item.isUrl = true;
          if (isYouTubeUrl(st.path)) item.quality = normalizeUrlQuality(settings.urlQuality);
          saveLibrary();
        }
        if (!item) return;
        const start = navLastTime.has(st.path) ? navLastTime.get(st.path) : (st.t || 0);
        audioOnlyPath = null;
        await playItem(item, start);
        return;
      }
      if (currentMode === 'player') await leavePlayer();
      else if (currentMode === 'settings') await closeSettings();
      setMode('home');
      currentTab = st.tab || 'home';
      if (currentTab === 'youtube') {
        const q = st.query || '';
        if (q !== (ytLastRan || '')) {
          await runYtSearch(q);
        } else {
          ytQuery = q;
          if (!q && ytResults.length) ytResults = [];
          renderYtResults();
        }
        ytFilter = st.filter || 'all';
        $$('#ytChips .yt-chip').forEach((c) => c.classList.toggle('is-on', c.dataset.ytFilter === ytFilter));
        renderYtResults();
        if (st.chan) {
          if (!ytChan || ytChan.url !== st.chan.url) {
            openYtChannel(st.chan.url, st.chan.name);
            await navWaitChanLoad();
            if (st.chan.tab && ytChan && ytChan.tab !== st.chan.tab) { ytChanSetTab(st.chan.tab); await navWaitChanLoad(); }
          } else if (st.chan.tab && ytChan.tab !== st.chan.tab) {
            ytChanSetTab(st.chan.tab);
            await navWaitChanLoad();
          }
        } else if (ytChan) {
          closeYtChannel();
        }
      } else if (ytChan) {
        closeYtChannel();
      }
      renderHome();
      navScrollRestore(st.scroll || 0);
    }
  }
  function navInit() {
    try { history.replaceState(navCapture(), '', location.href); } catch {}
    NAV.ready = true;
    window.addEventListener('popstate', (ev) => {
      if (!NAV.ready) return;
      if (currentMode === 'player' && P.file) navLastTime.set(P.file.path, P.time || 0);
      NAV.pending = ev.state;
      NAV.hasPending = true;
      navDrain();
    });
    const host = $('#homeContent');
    if (host) host.addEventListener('scroll', () => {
      clearTimeout(navScrollTimer);
      navScrollTimer = setTimeout(() => navSync(), 180);
    }, { passive: true });
    // Mouse side buttons: button 3 is Back (XBUTTON1), button 4 is Forward (XBUTTON2).
    window.addEventListener('mousedown', (e) => {
      if (e.button === 3 || e.button === 4) e.preventDefault();
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button !== 3 && e.button !== 4) return;
      e.preventDefault();
      if (e.button === 3) navGoBack(); else navGoForward();
    });
  }
  function navGoBack() {
    if (history.length > 1) history.back();
  }
  function navGoForward() {
    history.forward();
  }
  async function init() {
    if (!IS_SETTINGS_WINDOW) setTimeout(revealMainWindow, 3000);
    await loadAppVersion();
    await loadSettingsFile();
    await syncLanguage();
    if (!hadSavedProfiles) {
      const mine0 = activeProfile();
      if (mine0 && !mine0.builtin) { mine0.settings = profileSettingsSnapshot(settings); mine0.subStyle = profileSubSnapshot(subStyle); }
    }
    store.set('reyna.profiles', profilesState);
    applyTheme();
    applyControlsOpacity();
    applyUiScale();
    bindProfileSync();
    if (IS_SETTINGS_WINDOW) { await initSettingsWindow(); return; }
    try {
      listen('single-instance-open', (evt) => {
        const files = (evt && Array.isArray(evt.payload) ? evt.payload : []).filter((p) => typeof p === 'string' && p);
        if (files.length) handleForwardedFiles(files);
      }).catch(() => {});
      listen('settings-changed', (evt) => applyExternalSettings(evt && evt.payload)).catch(() => {});
      listen('substyle-changed', (evt) => applyExternalSubStyle(evt && evt.payload)).catch(() => {});
    } catch {}
    applyToolbarCustomization();
    updatePrevNextState();
    try { if (!PREVIEW) await invoke('set_close_to_tray', { enabled: !!settings.closeToTray }); } catch {}
    try {
      if (!settings.snapshotDir) {
        const def = await invoke('default_snapshot_dir');
        if (def) { settings.snapshotDir = def; saveSettings(); }
      }
    } catch { settings.snapshotDir = settings.snapshotDir || 'Pictures\\Reyna\\Snapshots'; }
    try {
      if (!settings.recordingDir) {
        const def = await invoke('default_recordings_dir');
        if (def) { settings.recordingDir = def; saveSettings(); }
      }
    } catch { settings.recordingDir = settings.recordingDir || 'Videos\\Reyna Recordings'; }
    try {
      if (!settings.downloadDir) {
        const def = await invoke('default_downloads_dir');
        if (def) { settings.downloadDir = def; saveSettings(); }
      }
    } catch { settings.downloadDir = settings.downloadDir || 'Downloads\\Reyna'; }
    applyStaticI18n();
    bindHome(); bindPlayer(); bindSettings(); bindModalRoot(); bindWindowControls(); bindKeyboard(); bindDocument();
    bindRemoteThumbFallback();
    restoreWindowBounds();
    try { if (!PREVIEW) invoke('prune_thumbs').catch(() => {}); } catch {}
    let resizeIdleTimer = 0, moveIdleTimer = 0, miniGeomRaf = 0, resizeFitRaf = 0;
    const scheduleResizeFit = () => {
      if (resizeFitRaf) return;
      resizeFitRaf = requestAnimationFrame(() => {
        resizeFitRaf = 0;
        if (currentMode === 'player' && winMode !== 'mini') fitToolbarClusters();
      });
    };
    // One geometry pass per resize event, not a free-running loop: the DOM resize event is
    // already coalesced to one per frame while the window is actually changing size.
    const scheduleMiniGeom = () => {
      if (miniGeomRaf) return;
      miniGeomRaf = requestAnimationFrame(() => {
        miniGeomRaf = 0;
        if (winMode === 'mini' && document.documentElement.classList.contains('is-resizing')) updateMiniIdleGeometry();
      });
    };
    const beginResizeFx = () => {
      if (document.hidden) return;
      resizeQuietUntil = performance.now() + 420;
      document.documentElement.classList.add('is-resizing');
      const miniResize = winMode === 'mini';
      if (!miniResize) scheduleResizeFit();
      if (miniResize) scheduleMiniGeom();
      clearTimeout(resizeIdleTimer);
      resizeIdleTimer = setTimeout(() => {
        document.documentElement.classList.remove('is-resizing');
        resizeQuietUntil = performance.now() + 220;
        if (miniResize) {
          if (miniGeomRaf) { cancelAnimationFrame(miniGeomRaf); miniGeomRaf = 0; }
          updateMiniIdleGeometry();
          return;
        }
        applyAudioLayout();
        repositionOpenPopovers();
        repositionQueueItemMenu();
        saveWindowBounds();
        syncFullscreenState();
        refreshSegIndicators();
        fitToolbarClusters();
      }, 140);
    };
    const finishMoveFx = () => {
      clearTimeout(moveIdleTimer);
      moveIdleTimer = setTimeout(() => { saveWindowBounds(); repositionOpenPopovers(); repositionQueueItemMenu(); }, 140);
    };
    // The DOM resize event is coalesced to one per frame, while Tauri's onResized fires for
    // every WM_SIZE message; during an edge drag that flooded the webview and the work piled
    // up the longer the drag lasted.
    window.addEventListener('resize', beginResizeFx);
    if (appWindow) {
      try { if (appWindow.onMoved) appWindow.onMoved(finishMoveFx); } catch {}
    }
    setupMpvEvents();
    setupUpdaterEvents();
    setupToolEvents();
    bindDragDrop();
    updateSkipLabels();
    if (PREVIEW && !recentList.length) recentList = library.map((i) => i.path).slice(0, 6);
    await pruneMissingFiles();
    pruneFinishedResume();
    migrateRemoteHistoryToLibrary();
    renderHome();
    navInit();
    syncStoredRemoteMeta();
    maybeShowWhatsNewAfterUpdate();
    prefetchMissingUrlMeta();
    try {
      const files = await invoke('startup_files');
      if (files && files.length) await handleFiles(files, { play: true });
    } catch {}
    revealMainWindow();
    if (PREVIEW) {
      const qs = location.search;
      if (qs.includes('demo=player')) demoPlayer(qs.includes('queue=1'));
      else if (qs.includes('demo=audio')) demoAudio(qs.includes('spotlight=1') || qs.includes('spotlight'));
      else if (qs.includes('demo=settings')) openSettings((qs.match(/page=(\w+)/) || [])[1] || 'general');
    }
    setTimeout(() => checkForUpdates(false), 900);
    setInterval(() => checkForUpdates(false), 2 * 60 * 1000);
    const recheckUpdate = async () => {
      if (document.visibilityState === 'hidden') return;
      checkForUpdates(false);
      const changed = await pruneMissingFiles();
      if (changed && currentMode === 'home') renderHome();
    };
    window.addEventListener('focus', recheckUpdate);
    document.addEventListener('visibilitychange', recheckUpdate);
  }  function demoPlayer(withQueue) {
    if (!library.length) return;
    P.file = library[0]; P.duration = 6720; P.time = 1608; P.paused = false; P.volume = 128; P.speed = 1;
    P.tracks = [
      { id: 1, type: 'sub', codec: 'subrip', lang: 'eng', title: '', selected: true, external: false },
      { id: 2, type: 'sub', codec: 'subrip', lang: 'ukr', title: '', selected: false, external: false },
      { id: 3, type: 'audio', codec: 'aac', lang: 'ukr', title: '', selected: true, external: false },
      { id: 4, type: 'video', codec: 'hevc', lang: '', title: '', selected: true, external: false },
    ];
    P.sid = 1; P.aid = 3; P.vid = 4;
    P.queue = library.map(queueEntry); P.qIndex = 0;
    document.body.style.background = 'linear-gradient(150deg,#080818 0%,#1b1440 38%,#34225f 55%,#0b0912 100%)';
    enterPlayer();
    updatePlayerChrome(); updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI(); updateSpeedUI(); updateCC();
    if (location.search.includes('mini=1')) setTimeout(() => enterMiniPlayer(), 0);
    if (withQueue) toggleQueue(true);
    if (location.search.includes('panel=1')) setTimeout(() => { const b = $('#ccBtn'); if (b) { b.hidden = false; togglePopover('ccMenu', b, renderCCMenu); } }, 80);
    clearTimeout(P.idleTimer);
  }
  function demoAudio(spot) {
    const base = library.find((i) => i.kind === 'audio') || library[0];
    if (!base) return;
    const mk = (n, d) => ({ path: 'E:\\Music\\' + n + '.flac', name: n + '.flac', kind: 'audio', duration: d, size: 40000000 });
    const tracks = [base, mk('Tidewire - Mira Solenne', 252), mk('Glass Arcadia - Vela North', 238), mk('Midnight Transit - Kestrel and June', 266), mk('Saltlight - Oriel Dax', 214), mk('Static Bloom - The Palegarden', 245), mk('Afterglow Pier - Sable Meridian', 231)];
    P.file = base; P.duration = 227; P.time = 84; P.paused = false; P.volume = 128; P.speed = 1;
    P.queue = tracks.map((it) => queueEntry(it)); P.qIndex = 0;
    if (location.search.includes('noqueue=1')) { P.queue = []; P.qIndex = -1; }
    P.loop = 'off'; P.shuffle = true;
    settings.spotlightPreferred = !!spot;
    enterPlayer();
    updatePlayerChrome(); updatePlayIcon(); updateTimes(); updateSeek(); updateVolumeUI(); renderQueue();
    clearTimeout(P.idleTimer);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
