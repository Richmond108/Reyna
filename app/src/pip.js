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
  let duration = 0;
  let time = 0;
  function paint() {
    if (!fill) return;
    const pct = duration > 0 ? Math.max(0, Math.min(100, (time / duration) * 100)) : 0;
    fill.style.width = pct + '%';
  }
  async function syncInfo() {
    try {
      const info = await invoke('mpv_get_info');
      if (!info) return;
      if (typeof info.duration === 'number') duration = info.duration;
      if (typeof info['time-pos'] === 'number') time = info['time-pos'];
      paint();
    } catch {}
  }
  try {
    listen('mpv-event', (evt) => {
      const p = (evt && evt.payload) || {};
      if (p.event === 'property-change') {
        if (p.name === 'duration' && typeof p.data === 'number') duration = p.data;
        else if (p.name === 'time-pos' && typeof p.data === 'number') time = p.data;
        paint();
      } else if (p.event === 'file-loaded') {
        invoke('mpv_get_info').then((info) => {
          if (!info) return;
          if (typeof info.duration === 'number') duration = info.duration;
          if (typeof info['time-pos'] === 'number') time = info['time-pos'];
          paint();
        }).catch(() => {});
      }
    }).catch(() => {});
  } catch {}
  syncInfo();
  if (back) back.addEventListener('click', async (e) => {
    e.stopPropagation();
    try { await invoke('exit_pip'); } catch {}
  });
  if (shell) {
    shell.addEventListener('mousedown', async (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      try { await appWindow.startDragging(); } catch {}
    });
    shell.addEventListener('dblclick', async (e) => {
      if (e.target.closest('button')) return;
      try { await invoke('exit_pip'); } catch {}
    });
  }
})();