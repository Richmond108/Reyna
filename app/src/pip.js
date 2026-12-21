// Reyna picture in picture window. The video itself is the mpv child window
// reparented under this window; this page only draws the thin progress bar
// and the return control.
(() => {
  'use strict';
  const tauri = window.__TAURI__;
  if (!tauri) return;
  const invoke = tauri.core.invoke;
  const listen = tauri.event.listen;
  const appWindow = tauri.window.getCurrentWindow();
  const fill = document.getElementById('pipFill');
  const shell = document.getElementById('pipShell');
  const back = document.getElementById('pipBack');
  const back10 = document.getElementById('pipBack10');
  const fwd10 = document.getElementById('pipFwd10');
  const playBtn = document.getElementById('pipPlay');
  const playIcon = document.getElementById('pipPlayIcon');
  const progress = document.getElementById('pipProgress');
  let duration = 0;
  let time = 0;
  let paused = false;
  let seeking = false;
  const RTL_LANGS = new Set(['ar', 'he', 'ur', 'fa']);
  const PIP_LABELS = {
    en: { skip_back_title: 'Back {n} s', skip_fwd_title: 'Forward {n} s', play: 'Play', pause: 'Pause', pip_restore: 'Restore' },
    uk: { skip_back_title: 'Назад на {n} с', skip_fwd_title: 'Уперед на {n} с', play: 'Відтворити', pause: 'Призупинити', pip_restore: 'Відновити' },
    pl: { skip_back_title: 'Wstecz {n} s', skip_fwd_title: 'Do przodu {n} s', play: 'Odtwórz', pause: 'Wstrzymaj', pip_restore: 'Przywróć' },
    ar: { skip_back_title: 'رجوع {n} ثانية', skip_fwd_title: 'تقدّم {n} ثانية', play: 'تشغيل', pause: 'إيقاف مؤقت', pip_restore: 'استعادة' },
    he: { skip_back_title: 'אחורה {n} שניות', skip_fwd_title: 'קדימה {n} שניות', play: 'נגן', pause: 'השהה', pip_restore: 'שחזר' },
    ur: { skip_back_title: 'پیچھے {n} سیکنڈ', skip_fwd_title: 'آگے {n} سیکنڈ', play: 'چلائیں', pause: 'روکیں', pip_restore: 'بحال کریں' },
    fa: { skip_back_title: 'عقب {n} ثانیه', skip_fwd_title: 'جلو {n} ثانیه', play: 'پخش', pause: 'مکث', pip_restore: 'بازیابی' },
  };
  let lang = 'en';
  function normalizePipLang(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PIP_LABELS, value) ? value : 'en';
  }
  function pipT(key, vars) {
    const dict = PIP_LABELS[lang] || PIP_LABELS.en;
    let s = dict[key] || PIP_LABELS.en[key] || key;
    if (vars) for (const k of Object.keys(vars)) s = String(s).replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
    return s;
  }
  function readSavedLanguage() {
    try {
      const raw = localStorage.getItem('reyna.settings');
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved.language === 'string') return saved.language;
      }
    } catch {}
    return 'en';
  }
  function applyPipLabels() {
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL_LANGS.has(lang) ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-pip-label]').forEach((node) => {
      const n = node.dataset.pipN;
      const vars = n !== undefined && n !== '' ? { n } : undefined;
      const label = pipT(node.dataset.pipLabel, vars);
      node.title = label;
      node.setAttribute('aria-label', label);
    });
    paint();
  }
  function setLanguage(value) {
    const next = normalizePipLang(value);
    if (next === lang) return;
    lang = next;
    applyPipLabels();
  }
  const ICON_PLAY = 'M8 5.4v13.2L19 12z';
  const ICON_PAUSE = 'M7.2 5.4h3.5v13.2H7.2zM13.3 5.4h3.5v13.2h-3.5z';
  function paint() {
    if (fill) fill.style.width = (duration > 0 ? Math.max(0, Math.min(100, (time / duration) * 100)) : 0) + '%';
    if (playIcon) playIcon.innerHTML = `<path d="${paused ? ICON_PLAY : ICON_PAUSE}"/>`;
    if (playBtn) {
      const label = pipT(paused ? 'play' : 'pause');
      playBtn.title = label;
      playBtn.setAttribute('aria-label', label);
    }
  }
  function applyInfo(info) {
    if (!info) return;
    if (typeof info.duration === 'number') duration = info.duration;
    if (typeof info['time-pos'] === 'number' && !seeking) time = info['time-pos'];
    if (typeof info.pause === 'boolean') paused = info.pause;
    paint();
  }
  async function syncInfo() {
    try { applyInfo(await invoke('mpv_get_info')); } catch {}
  }
  try {
    listen('mpv-event', (evt) => {
      const p = (evt && evt.payload) || {};
      if (p.event === 'property-change') {
        if (p.name === 'duration' && typeof p.data === 'number') duration = p.data;
        else if (p.name === 'time-pos' && typeof p.data === 'number' && !seeking) time = p.data;
        else if (p.name === 'pause' && typeof p.data === 'boolean') paused = p.data;
        paint();
      } else if (p.event === 'file-loaded') {
        syncInfo();
      }
    }).catch(() => {});
  } catch {}
  lang = normalizePipLang(readSavedLanguage());
  applyPipLabels();
  try {
    listen('settings-changed', (evt) => {
      const p = evt && evt.payload;
      if (p && typeof p.language === 'string') setLanguage(p.language);
    }).catch(() => {});
  } catch {}
  window.addEventListener('storage', (e) => {
    if (!e || e.key === 'reyna.settings' || e.key === null) setLanguage(readSavedLanguage());
  });
  window.addEventListener('focus', () => setLanguage(readSavedLanguage()));
  syncInfo();
  if (back) back.addEventListener('click', async (e) => {
    e.stopPropagation();
    try { await invoke('exit_pip'); } catch {}
  });
  if (playBtn) playBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    paused = !paused;
    paint();
    try { await invoke('mpv_toggle_pause'); } catch {}
  });
  function seekBy(delta) {
    if (!duration) return;
    time = Math.max(0, Math.min(duration - 0.2, time + delta));
    paint();
    invoke('mpv_seek', { pos: time }).catch(() => {});
  }
  if (back10) back10.addEventListener('click', (e) => { e.stopPropagation(); seekBy(-10); });
  if (fwd10) fwd10.addEventListener('click', (e) => { e.stopPropagation(); seekBy(10); });
  function seekToEvent(e) {
    if (!progress || !duration) return;
    const r = progress.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
    time = ratio * duration;
    paint();
    return time;
  }
  if (progress) {
    progress.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      seeking = true;
      try { progress.setPointerCapture(e.pointerId); } catch {}
      seekToEvent(e);
      invoke('mpv_seek', { pos: time }).catch(() => {});
    });
    progress.addEventListener('pointermove', (e) => {
      if (!seeking) return;
      seekToEvent(e);
      invoke('mpv_seek', { pos: time }).catch(() => {});
    });
    const endSeek = () => { seeking = false; };
    progress.addEventListener('pointerup', endSeek);
    progress.addEventListener('pointercancel', endSeek);
  }
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); playBtn && playBtn.click(); }
    else if (e.key === 'ArrowLeft') seekBy(-5);
    else if (e.key === 'ArrowRight') seekBy(5);
  });
  if (shell) {
    shell.addEventListener('mousedown', async (e) => {
      if (e.button !== 0 || e.target.closest('button, .pip-progress')) return;
      try { await appWindow.startDragging(); } catch {}
    });
    shell.addEventListener('dblclick', async (e) => {
      if (e.target.closest('button, .pip-progress')) return;
      try { playBtn && playBtn.click(); } catch {}
    });
  }
})();