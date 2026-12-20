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

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const escAttr = (s) => esc(s).replace(/`/g, '&#96;');

  // ---------------------------------------------------------------- i18n
  const I18N = {
    en: {
      tab_home: 'Home', tab_video: 'Video', tab_music: 'Music',
      open_file: 'Open File', open_folder: 'Open Folder', update: "What's new", whats_new_btn: "What's new",
      continue_watching: 'Continue Watching', library: 'Library', clear: 'Clear',
      list: 'List', grid: 'Grid',
      empty_title: 'Your library is empty', empty_text: 'Drop a video here or open a file to start watching.',
      drop_play: 'Drop to play', settings: 'Settings', back: 'Back', no_file: 'No file loaded',
      playqueue: 'Play queue', tracks: 'Tracks', mute: 'Mute', previous: 'Previous', next: 'Next',
      subtitles: 'Subtitles', snapshot: 'Snapshot', more: 'More', fullscreen: 'Fullscreen',
      shuffle: 'Shuffle', loop_off: 'Loop off', loop_one: 'Repeat one', loop_all: 'Loop on',
      saved: 'Saved', s_general: 'General', s_playback: 'Playback', s_controls: 'Controls',
      s_appearance: 'Appearance', s_about: 'About', made_in_ukraine: 'Made in Ukraine',
      search: 'Search', snapshot_saved: 'Snapshot saved', open_folder_small: 'Open folder',
      min_left: '{n} min left', items: '{n} items', item: '{n} item', queue_empty: 'Your queue is empty',
      queue_no_match: 'No titles match your search', queue_remove: 'Remove from queue', search_queue: 'Search queue',
      subtitles_hidden: 'Subtitles hidden', load_subtitle: 'Load subtitle', delay: 'Delay',
      off_audio_only: 'Off (audio only)', background_playback: 'Background playback', default_label: 'Default',
      sort_queue: 'Sort queue', repeat: 'Repeat', clear_queue: 'Clear queue', sort_az: 'Sorted A to Z', sort_za: 'Sorted Z to A',
      media_info: 'Info', save_snapshot: 'Save snapshot', open_containing: 'Open containing folder',
      loop: 'Loop', add_subtitle: 'Add subtitle file...', off: 'Off', unknown: 'Unknown',
      resume_from: 'Continue from {t}', start_beginning: 'Start from beginning', resume_title: 'Continue watching?',
      lang_label: 'Language', lang_desc: 'Interface language', snap_label: 'Snapshot folder', change: 'Change',
      resume_label: 'Remember position', resume_desc: 'When you reopen a video you did not finish',
      resume_always: 'Continue', resume_always_d: 'Starts at the saved time.',
      resume_ask: 'Ask every time', resume_ask_d: 'Offers to resume when a saved file reopens.',
      resume_never: 'Never', resume_never_d: 'Starts every file from the beginning.', resume_notice: 'Resumed at {t}', resume_from_start: 'From start',
      skip_label: 'Skip step', skip_desc: 'Used by the skip buttons and J / L keys',
      quit_label: 'Close player', quit_desc: 'When the queue ends.',
      style_label: 'Control style', style_desc: 'How buttons on the player bar look',
      style_clean: 'Clean', style_clean_d: 'Bare icons over the video',
      style_bubbly: 'Bubbly', style_bubbly_d: 'Soft round buttons', shortcuts_btn: 'Keyboard shortcuts',
      shortcuts_label: 'Shortcuts', shortcuts_desc: 'Keys that work while a video is open',
      theme_label: 'Accent theme', theme_desc: 'Player and Settings accent colours',
      theme_violet: 'Violet', theme_violet_d: 'Ion Prism default', theme_orchid: 'Orchid', theme_orchid_d: 'Warmer pink violet',
      theme_cobalt: 'Cornflower', theme_cobalt_d: 'Cool blue cyan',
      version_label: 'Version', version_desc: 'Early alpha build', engine_label: 'Built on mpv and FFmpeg',
      engine_desc: 'Playback engine and probes bundled with Reyna', licences_btn: 'Licences', whats_new_btn2: "What's new",
      latest_build: 'You have the latest alpha build.',
      key_play: 'Play / Pause', key_seek_back: 'Skip back', key_seek_fwd: 'Skip forward',
      key_volume: 'Volume up / down', key_mute: 'Mute', key_fs: 'Fullscreen', key_cc: 'Subtitles on / off',
      key_snap: 'Save snapshot', key_back: 'Back / exit fullscreen',
      whats_title: "What's new", whats_sub: 'Reyna 0.1.18', got_it: 'Got it', close: 'Close',
      whats1: 'Real video thumbnails and a two column library with A to Z index',
      whats2: 'Continue Watching remembers your place in every file',
      whats3: 'mpv engine with subtitle tracks, audio tracks, speed and snapshots',
      whats4: 'Playqueue with drag reorder, shuffle and loop',
      whats5: 'English and Ukrainian interface',
      snap_failed: 'Snapshot failed', play_failed: 'Could not play this file', no_media: 'No video or audio files found in this folder',
      lib_clear_confirm: 'Clear the library? Files on disk are not touched.', cancel: 'Cancel',
      remove_library: 'Remove from library', play: 'Play',
      tracks_sub: 'Subtitles', tracks_audio: 'Audio', tracks_video: 'Video', none: 'None', add_sub_file: 'Add subtitle file...',
      on_video_lang: 'Language', track: 'Track',
      match_folder: 'Folder', empty_video: 'No videos yet', empty_music: 'No music yet',
      lang_files: 'Language and files', lang_applies: 'Applies immediately.', open_files_label: 'Open files',
      open_files_desc: 'How does a new file open?', same_window: 'Same window', new_window: 'New window',
      snap_desc: 'Where will snapshots be saved?', window_tray: 'Window and tray', tray_label: 'Close to system tray',
      tray_desc: 'Keeps playback running in the tray; quit from the tray icon.',
      remember_label: 'Remember window size and position', remember_desc: 'Reopens at the same size and in the same place.',
      minitop_label: 'Keep mini player on top', minitop_desc: 'The mini player stays above other windows, even when you switch apps.',
      saved_auto: 'Saved', theme_heading: 'Backdrop',
      theme_arc: 'Lilac', theme_arc_d: '',
      theme_orchid: 'Orchid', theme_orchid_d: '',
      theme_cobalt: 'Cornflower', theme_cobalt_d: '',
      theme_ion: 'Plum', theme_ion_d: '', opacity_heading: 'Opacity',
      op_controls: 'Control board', op_controls_d: 'How transparent the control board is.',
      op_mini: 'Mini player', op_mini_d: 'How transparent the mini player is.',
      toolbar_label: 'Control board', live_preview: 'Live preview', preset_label: 'Preset',
      preset_default: 'Default', preset_minimal: 'Minimal', preset_compact: 'Compact', preset_custom: 'Custom',
      customize_toolbar: 'Customize board', control_style_label: 'Control style',
      ct_title: 'Customize toolbar', ct_saves_cap: 'Saves as your Custom preset. Default stays unchanged.',
      ct_live_preview: 'Live preview', ct_ref_width: 'Preview width 1280 px',
      ct_left_cluster: 'Left cluster', ct_center_cluster: 'Middle', ct_right_cluster: 'Right cluster', ct_drag_reorder: 'Drag to reorder',
      ct_center_locked: 'Center, locked', ct_locked_every: 'Locked in every preset',
      ct_available: 'Available buttons', ct_drag_add: 'Drag onto a cluster to add',
      ct_reset_default: 'Reset to Default', ct_cancel: 'Cancel', ct_done: 'Done',
      ct_cluster_full: 'This group is full (up to 5 buttons). Move one out first.',
      tb_queue: 'Queue', tb_tracks: 'Tracks', tb_volume: 'Volume', tb_speed: 'Speed', tb_snapshot: 'Snapshot', tb_skipback: 'Back', tb_skipfwd: 'Forward', tb_cc: 'Subtitles', tb_record: 'Record', kbd_copyframe: 'Copy snapshot.',
      tb_bookmark: 'Bookmark', tb_mini_player: 'Mini player', tb_pip: 'Picture in picture',
      tb_loop: 'Loop', tb_media_info: 'Info', tb_volume: 'Volume', tb_more: 'More', tb_fullscreen: 'Fullscreen',
      control_style_desc: 'Bare icons or frosted plates.', style_clean_d2: 'Bare white glyphs',
      style_bubbly_d2: 'Frosted circle plates', shortcuts_open: 'Keyboard shortcuts',
      about_updates: 'Updates', about_uptodate: 'Up to date', about_checked: 'Checked just now',
      about_check: 'Check for updates', about_check_desc: 'Downloads and installs from GitHub Releases.',
      about_licences: 'Licences', about_view: 'View licence', about_third: 'Third-party licences',
      about_third_desc: 'Open-source components included with Reyna.', about_view_licences: 'View licences', about_nw: 'GPL-3.0-or-later · No warranty.',
      mini_player: 'Mini player', pip: 'Picture in picture', restore_window: 'Restore window',
      sub_preview_1: 'The forest wakes before sunrise.', sub_preview_2: 'Quiet speaks louder than it seems.',
      sub_track: 'Track', sub_style: 'Style', sub_preset: 'Preset', sub_preset_balanced: 'Balanced', sub_preset_safe: 'Safe', sub_preset_clean: 'Clean',
      sub_size: 'Size', sub_font: 'Font', sub_colour: 'Colour', sub_opacity: 'Opacity', sub_edge: 'Edge',
      sub_edge_shadow: 'Shadow', sub_edge_outline: 'Outline', sub_edge_off: 'Off', sub_strength: 'Strength',
      sub_strength_thin: 'Thin', sub_strength_normal: 'Normal', sub_strength_thick: 'Thick', sub_backplate: 'Backplate',
      sub_override: 'My style over the track style', sub_position: 'Placement', sub_anchor: 'Anchor',
      sub_anchor_lower: 'Lower', sub_anchor_middle: 'Middle', sub_anchor_upper: 'Upper', sub_height: 'Height',
      sub_sync: 'Sync', sub_delay: 'Delay', sub_reset: 'Reset', sub_settings: 'Subtitle settings',
      sub_external: 'External', sub_locked_image: 'This track is image based. It keeps its own look and position; timing still works.',
      sub_locked_ass: 'This track has its own styling.', on: 'On',
      key_frame: 'Frame back / forward', key_position: 'Subtitle placement', key_percent: 'Jump to percent', key_shortcuts: 'Shortcut sheet',
      play_as_audio: 'Play as audio', enqueue: 'Enqueue', queued: 'Added to playqueue', add_favorite: 'Add to favourites',
      add_playlist: 'Add to playlist', add_video_playlist: 'Add to video playlist', mark_unseen: 'Mark as unseen',
      delete_file: 'Delete file', delete_btn: 'Delete', delete_confirm: 'Delete this file? It will be moved to the Recycle Bin.',
      delete_needs_backend: 'Deleting files needs a backend command. Nothing was removed.',
      fav_added: 'Added to favourites', fav_removed: 'Removed from favourites',
      playlist_added: 'Added to playlist', video_playlist_added: 'Added to video playlist', unseen_done: 'Marked as unseen',
      resume_continue: 'Continue', esc_dismiss: 'to dismiss', esc_close: 'to close',
      whats_date: 'v1.0.0-alpha.1.1 · 19 December 2026',
      wn_player: 'Player', wn_subtitles: 'Subtitles', wn_settings: 'Settings and files',
      wn_p1: 'New near-black violet shell with a soft pink crest at the top.',
      wn_p2: 'Left-click the video to pause or resume. Controls and menus do not trigger it.',
      wn_p3: 'CC button in the player bar, with a simple Off menu and a full Subtitles panel.',
      wn_s1: 'Balanced, Safe and Clean style presets, plus fine control over size, colour, opacity, edge, backplate, position and sync.',
      wn_s2: 'Live preview with bright and dark halves and real cue text when available.',
      wn_s3: 'Subtitles lift above the controls and recentre beside the queue drawer.',
      wn_f1: 'Choose your Snapshot folder in General.',
      wn_f2: 'Language picker now matches MarkIt with the full list, English and Ukrainian active.',
      wn_f3: 'Themes get their own faint top light, tuned to stay nearly black.',
      mi_general: 'General', mi_metadata: 'Metadata', mi_codec: 'Codec', mi_statistics: 'Statistics',
      mi_title: 'Title', mi_duration: 'Duration', mi_size: 'Size', mi_resolution: 'Resolution', mi_path: 'Path',
      mi_video: 'Video', mi_audio: 'Audio', mi_subtitles: 'Subtitles', mi_bitrate: 'Bitrate', mi_fps: 'FPS',
      mi_dropped: 'Dropped frames', mi_hwdec: 'Hardware decode', mi_container: 'Container',
      mi_no_metadata: 'No embedded metadata found', copy_details: 'Copy details', details_copied: 'Details copied to clipboard',
      kbd_title: 'Keyboard shortcuts', kbd_sub: 'Player shortcuts. The J / L row follows your Skip step setting.',
      kbd_left_label: 'Playback and volume', kbd_right_label: 'Interface and navigation',
      kbd_play_pause: 'Play or pause.', kbd_frame: 'Step one frame back or forward.',
      kbd_jl: 'Skip back or forward {n} seconds.', kbd_seek: 'Seek back or forward 5 seconds.',
      kbd_volume: 'Increase or decrease volume 5%.', kbd_mute: 'Mute or unmute.', kbd_snapshot: 'Save snapshot.',
      kbd_cc: 'Turn subtitles on or off.', kbd_fs: 'Enter or exit fullscreen.', kbd_esc: 'Exit fullscreen.',
      kbd_tracks: 'Show or hide tracks.', kbd_queue: 'Previous / next queue item.', kbd_loop: 'Loop: on / off.',
      kbd_speed: 'Step playback speed down or up.', kbd_percent: 'Jump to 0 to 90% of video.',
      kbd_open: 'Open a file.', kbd_shortcuts: 'Show keyboard shortcuts.',
      lic_title: 'Licences', lic_sub: 'Reyna uses open-source software. Licence texts and source links are included below.',
      lic_application: 'Application', lic_third: 'Third-party components',
      lic_view: 'View licence', lic_source: 'Source code', lic_back: 'Back',
      lic_app_desc: 'Free software, provided without warranty.',
      lic_mpv_desc: 'Playback engine.',
      lic_ffmpeg_desc: 'Media framework for decoding audio and video formats.',
      lic_inter_desc: 'Interface fallback typeface.', lic_phosphor_desc: 'Interface icon set.',
      lic_source_app: 'Source code for Media Player is distributed with each release. No public repository is published for this alpha build.',
      lic_source_mpv: 'Source code and the Windows build scripts:',
      lic_source_ffmpeg: 'Source code and the Windows build scripts:',
      lic_copy_link: 'Copy link', lic_link_copied: 'Link copied to clipboard',      copy_frame: 'Copy frame', save_frame: 'Save frame', frame_copied: 'Frame copied to clipboard',
      sub_live_preview: 'Live preview', sub_reset_done: 'Style reset', undo: 'Undo',
      subs_card: 'Subtitles and captions', subs_lang_label: 'Preferred subtitle language',
      subs_lang_desc: 'Used when subtitles are shown and a track in this language exists.',
      subs_lang_original: 'Original audio', subs_lang_any: 'Any',
      subs_auto_label: 'Show subtitles automatically',
      subs_auto_desc: 'When subtitles turn on by themselves.', subs_auto_off_d: 'Subtitles never turn on by themselves.', subs_auto_foreign_d: 'When the audio is another language than preferred, or to translate foreign lines.', subs_auto_always_d: 'Always when a subtitle track exists.',
      subs_auto_off: 'Off', subs_auto_foreign: 'Foreign audio only', subs_auto_always: 'Always',
      subs_sdh_label: 'SDH captions', subs_sdh_desc: 'SDH tracks also describe sounds and identify speakers.',
      subs_sdh_standard: 'Standard first', subs_sdh_prefer: 'Prefer SDH', subs_sdh_only: 'SDH only',
      subs_sidecar_label: 'Load matching subtitle files',
      subs_sidecar_desc: "Automatically loads Movie.uk.srt-style files from the video's folder.",
      subs_series_label: 'Remember choice for each series',
      subs_series_desc: 'Reuses the subtitle track you chose on the previous episode.',
      subs_style_label: 'Subtitles', subs_customize: 'Customize',
      subs_no_file: 'No file open. Open a video to customize subtitles.',
      recent_media: 'Recent Media', clear_all: 'Clear all', clear_continue_confirm: 'Clear Continue Watching?', clear_recent_confirm: 'Clear recent files?',
      spotlight: 'Spotlight', leave_spotlight: 'Leave Spotlight', spotlight_hint: 'Spotlight needs a wider window',
      up_next: 'Up Next', lyrics: 'Lyrics', tracks_count: '{n} tracks',
      no_lyrics: 'No lyrics for this track', no_lyrics_h: "Lyrics aren't available for this track.", view_up_next: 'View Up Next',
      nothing_up_next: 'Nothing up next', nothing_up_next_h: 'Add tracks from your library to keep listening.',
      keep_on_top: 'Keep on top',
      pause: 'Pause', remove: 'Remove',
      skip_back_title: 'Back {n} s', skip_fwd_title: 'Forward {n} s',
      mpv_disconnected: 'mpv sidecar disconnected', track_external: 'external',
      osd_speed: 'Speed {v}', osd_volume: 'Volume: {v}%', sec_short: '{n} s',
      dur_hm: '{h} h {m} min', dur_m: '{m} min',
      now: 'Now', now_playing: 'Now playing', sub_style_locked: 'style locked',
      sub_colour_white: 'White', sub_colour_cream: 'Cream', sub_colour_yellow: 'Soft Yellow',
      sub_colour_cyan: 'Cyan', sub_colour_green: 'Soft Green',
      aria_sub_tracks: 'Subtitle tracks', aria_sub_delay: 'Subtitle delay',
      aria_dec_delay: 'Decrease delay', aria_inc_delay: 'Increase delay',
      aria_audio_tracks: 'Audio tracks', aria_video_tracks: 'Video tracks',
      aria_library_sections: 'Library sections', aria_az: 'A to Z', aria_audio_player: 'Audio player',
      aria_open_spotlight: 'Open Spotlight view', seek: 'Seek', aria_playback_controls: 'Playback controls',
      aria_up_next_queue: 'Up Next queue', aria_supporting_pane: 'Supporting pane',
      aria_close_queue: 'Close play queue', aria_queue_items: 'Queue items', aria_queue_controls: 'Play queue controls',
      kbd_to: 'to.', about_version: 'Alpha 1', about_build: 'build 2026.12.19',
      lic_app_title: 'Media Player', lic_ffmpeg_title: 'FFmpeg 9.1 build', lic_ffmpeg_ver: '9.1 build',
      lic_copyright_app: 'Copyright © 2026 Media Player contributors',
      lic_copyright_mpv: 'Copyright © mpv, MPlayer and mplayer2 contributors',
      lic_copyright_ffmpeg: 'Copyright © FFmpeg developers',
      lic_gpl_notice: 'This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.\n\nThis program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.\n\nYou should have received a copy of the GNU General Public License along with this program. If not, see <https://www.gnu.org/licenses/>.',
      lic_text_inter: 'Copyright © 2016 The Inter Project Authors\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1. This licence is available with a FAQ at: https://openfontlicense.org\n\nPermission is granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the conditions of the SIL Open Font License 1.1: the Font Software may not be sold by itself; the copyright notice and this licence must be included with all copies; and the reserved font name "Inter" may not be used for modified versions.\n\nTHE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTY OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE OR NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT.',
      lic_text_phosphor: 'Copyright (c) 2023 Phosphor Icons\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.',
    },
    uk: {
      tab_home: 'Головна', tab_video: 'Відео', tab_music: 'Музика',
      open_file: 'Відкрити файл', open_folder: 'Відкрити теку', update: 'Що нового', whats_new_btn: 'Що нового',
      continue_watching: 'Продовжити перегляд', library: 'Бібліотека', clear: 'Очистити',
      list: 'Список', grid: 'Сітка',
      empty_title: 'Бібліотека порожня', empty_text: 'Перетягніть відео сюди або відкрийте файл, аби почати перегляд.',
      drop_play: 'Відпустіть, аби почати перегляд', settings: 'Налаштування', back: 'Назад', no_file: 'Файл не відкрито',
      playqueue: 'Черед', tracks: 'Доріжки', mute: 'Тихо', previous: 'Попередній', next: 'Наступний',
      subtitles: 'Субтитри', snapshot: 'Знімок', more: 'Більше', fullscreen: 'Повний екран',
      shuffle: 'Перемішати', loop_off: 'Повтор вимкнено', loop_one: 'Повтор одного', loop_all: 'Повтор увімкнено',
      saved: 'Збережено', s_general: 'Загальні', s_playback: 'Відтворення', s_controls: 'Управління',
      s_appearance: 'Вигляд', s_about: 'Про застосунок', made_in_ukraine: 'Зроблено в Україні',
      search: 'Пошук', snapshot_saved: 'Знімок збережено', open_folder_small: 'Відкрити теку',
      min_left: 'залишилось {n} хв', items: '{n} об\'єктів', item: '{n} об\'єкт', queue_empty: 'Черед порожній',
      media_info: 'Відомості', save_snapshot: 'Зберегти знімок', open_containing: 'Відкрити теку з файлом',
      loop: 'Повтор', add_subtitle: 'Додати файл субтитрів...', off: 'Вимкнено', unknown: 'Невідомо',
      resume_from: 'Продовжити з {t}', start_beginning: 'Почати спочатку', resume_title: 'Продовжити перегляд?',
      lang_label: 'Мова', lang_desc: 'Мова інтерфейсу', snap_label: 'Тека знімків', change: 'Змінити',
      resume_label: 'Збереження часу', resume_desc: 'Коли знову відкриваєте недодивлений файл',
      resume_always: 'Продовжувати', resume_always_d: 'Починає з того часу, де зупинили відтворення.',
      resume_ask: 'Питати щоразу', resume_ask_d: 'Пропонує продовжити, коли збережений файл відкривається знову.',
      resume_never: 'Ніколи', resume_never_d: 'Починай кожен файл із початку.', resume_notice: 'Продовжено з {t}', resume_from_start: 'Спочатку',
      skip_label: 'Крок переходу', skip_desc: 'Для кнопок переходу та клавіш J / L',
      quit_label: 'Закривати програвач', quit_desc: 'Коли черед закінчиться.',
      style_label: 'Стиль управління', style_desc: 'Як виглядають кнопки на дошці управління',
      style_clean: 'Чистий', style_clean_d: 'Прості значки поверх відео',
      style_bubbly: 'Округлий', style_bubbly_d: 'М\'які круглі кнопки', shortcuts_btn: 'Клавіатурні скорочення',
      shortcuts_label: 'Скорочення', shortcuts_desc: 'Клавіші, що працюють під час перегляду',
      theme_label: 'Акцентна тема', theme_desc: 'Акцентні краски програвача та налаштувань',
      theme_violet: 'Фіолетова', theme_violet_d: 'Ion Prism, стандарт', theme_orchid: 'Зозулинець', theme_orchid_d: 'Тепліший рожевий фіолет',
      theme_cobalt: 'Синявець', theme_cobalt_d: 'Холодний синій ціан',
      version_label: 'Відміна', version_desc: 'Рання альфа збірка', engine_label: 'Працює на mpv та FFmpeg',
      engine_desc: 'Рушій відтворення й аналіз файлів у комплекті Reyna', licences_btn: 'Ліцензії', whats_new_btn2: 'Що нового',
      latest_build: 'Ви маєте останню альфа збірку.',
      key_play: 'Відтворити / призупинити', key_seek_back: 'Назад', key_seek_fwd: 'Уперед',
      key_volume: 'Гучніше / тихіше', key_mute: 'Без звуку', key_fs: 'Повний екран', key_cc: 'Субтитри увімк / вимк',
      key_snap: 'Зберегти знімок', key_back: 'Назад / вийти з повного екрана',
      whats_title: 'Що нового', whats_sub: 'Reyna 0.1.18', got_it: 'Зрозуміло', close: 'Закрити',
      whats1: 'Справжні мініатюри відео та бібліотека у дві колонки з покажчиком А до Я',
      whats2: 'Продовжити перегляд пам\'ятає позицію в кожному файлі',
      whats3: 'Рушій mpv: доріжки субтитрів, звуку, бистрота відтворення і знімки',
      whats4: 'Черед з перетягуванням, перемішуванням і повтором',
      whats5: 'Англійський та український інтерфейс',
      snap_failed: 'Не вдалося зробити знімок', play_failed: 'Не вдалося відтворити файл', no_media: 'У цій теці немає відео чи аудіофайлів',
      lib_clear_confirm: 'Очистити бібліотеку? Файли на диску не зміняться.', cancel: 'Скасувати',
      remove_library: 'Прибрати з бібліотеки', play: 'Відтворити',
      tracks_sub: 'Субтитри', tracks_audio: 'Звук', tracks_video: 'Відео', none: 'Немає', add_sub_file: 'Додати файл субтитрів...',
      on_video_lang: 'Мова', track: 'Доріжка',
      match_folder: 'Тека', empty_video: 'Відео ще немає', empty_music: 'Музики ще немає',
      lang_files: 'Мова та файли', lang_applies: 'Змінюється відразу.', open_files_label: 'Відкриття файлів',
      open_files_desc: 'Як саме відкривається новий файл?', same_window: 'Те саме вікно', new_window: 'Нове вікно',
      snap_desc: 'Де зберігатимуться знімки?', window_tray: 'Вікно і трей', tray_label: 'Закривати в лоток',
      tray_desc: 'Відтворення триває, коли вікно закрите; вихід через значок унизу праворуч.',
      remember_label: 'Пам’ятати розмір і розміщення вікна', remember_desc: 'Відкривається того самого розміру й у тому самому розміщенні.',
      minitop_label: 'Тримати малограй поверх інших вікон', minitop_desc: 'Малограй лишається поверх інших вікон і тоді, коли ви перемикаєте застосунки.',
      saved_auto: 'Збережено', theme_heading: 'Тло',
      theme_arc: 'Бузок', theme_arc_d: '',
      theme_orchid: 'Зозулинець', theme_orchid_d: '',
      theme_cobalt: 'Синявець', theme_cobalt_d: '',
      theme_ion: 'Сливовий', theme_ion_d: '', opacity_heading: 'Прозорість',
      op_controls: 'Дошка управління', op_controls_d: 'Наскільки прозора дошка управління.',
      op_mini: 'Малограй', op_mini_d: 'Наскільки прозорий весь малограй. Зупиняється на 70%, щоб текст лишався читабельним.',
      toolbar_label: 'Дошка управління', live_preview: 'Живий перегляд', preset_label: 'Набір',
      preset_default: 'Стандартний', preset_minimal: 'Мінімальний', preset_compact: 'Компактний', preset_custom: 'Власний',
      customize_toolbar: 'Настроїти дошку', control_style_label: 'Стиль управління',
      ct_title: 'Настроїти дошку', ct_saves_cap: 'Зберігається як ваш власний набір. Стандартний не змінюється.',
      ct_live_preview: 'Живий перегляд', ct_ref_width: 'Ширина перегляду 1280 px',
      ct_left_cluster: 'Лівий кластер', ct_right_cluster: 'Правий кластер', ct_drag_reorder: 'Перетягніть для порядку',
      ct_center_locked: 'Середина, заблоковано', ct_locked_every: 'Заблоковано в усіх наборах',
      ct_available: 'Доступні кнопки', ct_drag_add: 'Перетягніть у кластер, щоб додати',
      ct_reset_default: 'Скинути до стандарту', ct_cancel: 'Скасувати', ct_done: 'Готово',
      ct_cluster_full: 'Група заповнена (до 5 кнопок). Спершу приберіть одну.',
      tb_queue: 'Черед', tb_tracks: 'Доріжки', tb_volume: 'Гучність', tb_speed: 'Бистрота', tb_snapshot: 'Знімок', tb_skipback: 'Назад', tb_skipfwd: 'Уперед', tb_cc: 'Підписи', tb_record: 'Запис', kbd_copyframe: 'Копіювати знімок.',
      tb_bookmark: 'Закладка', tb_mini_player: 'Малограй', tb_pip: 'Картинка в картинці',
      tb_loop: 'Повтор', tb_media_info: 'Відомості', tb_volume: 'Гучність', tb_more: 'Ще', tb_fullscreen: 'На весь екран',
      control_style_desc: 'Прості значки або матові плашки.', style_clean_d2: 'Прості білі значки',
      style_bubbly_d2: 'Матові круглі плашки', shortcuts_open: 'Скорочення клавіш',
      about_updates: 'Оновлення', about_uptodate: 'Ви маєте останню відміну', about_checked: 'Щойно перевірено',
      about_check: 'Перевірити оновлення', about_check_desc: 'Загрузка з GitHub Releases.',
      about_licences: 'Ліцензії', about_view: 'Переглянути ліцензію', about_third: 'Ліцензії третіх сторін',
      about_third_desc: 'Відкриті компоненти, включені до Reyna.', about_view_licences: 'Переглянути ліцензії', about_nw: 'GPL 3.0 · без гарантій',
      mini_player: 'Малограй', pip: 'Картинка в картинці', restore_window: 'Відновити вікно',
      sub_preview_1: 'Ліс прокидається ще до сходу сонця.', sub_preview_2: 'Тиша говорить гучніше, ніж здається.',
      sub_track: 'Доріжка', sub_style: 'Стиль', sub_preset: 'Набір', sub_preset_balanced: 'Помірний', sub_preset_safe: 'Безпечний', sub_preset_clean: 'Чистий',
      sub_size: 'Розмір', sub_font: 'Черенки', sub_colour: 'Краска', sub_opacity: 'Прозорість', sub_edge: 'Край',
      sub_edge_shadow: 'Тінь', sub_edge_outline: 'Обведення', sub_edge_off: 'Вимкнено', sub_strength: 'Сила',
      sub_strength_thin: 'Тонке', sub_strength_normal: 'Звичайне', sub_strength_thick: 'Товсте', sub_backplate: 'Підкладка',
      sub_override: 'Мій стиль замість стилю доріжки', sub_position: 'Розміщення', sub_anchor: 'Положення',
      sub_anchor_lower: 'Нижче', sub_anchor_middle: 'Посередині', sub_anchor_upper: 'Вище', sub_height: 'Висота',
      sub_sync: 'Синхронізація', sub_delay: 'Затримка', sub_reset: 'Скинути', sub_settings: 'Настроїти',
      sub_external: 'Зовнішні', sub_locked_image: 'Ця доріжка растрова. Вона зберігає власний вигляд і розміщення; час змінювати можна.',
      sub_locked_ass: 'Ця доріжка має власний вигляд.', on: 'Увімк',
      key_frame: 'Кліпанок назад / уперед', key_position: 'Розміщення субтитрів', key_percent: 'Перехід до відсотка', key_shortcuts: 'Список скорочень',
      play_as_audio: 'Відтворити як аудіо', enqueue: 'Додати в черед', queued: 'Додано в черед', add_favorite: 'Додати в улюблені',
      add_playlist: 'Додати в плейліст', add_video_playlist: 'Додати у відеоплейліст', mark_unseen: 'Позначити як небачений',
      delete_file: 'Видалити файл', delete_btn: 'Видалити', delete_confirm: 'Видалити файл? Він переміститься в кошик.',
      delete_needs_backend: 'Для видалення файлів потрібна команда бекенду. Нічого не видалено.',
      fav_added: 'Додано в улюблені', fav_removed: 'Прибрано з улюблених',
      playlist_added: 'Додано в плейліст', video_playlist_added: 'Додано у відеоплейліст', unseen_done: 'Позначено як небачений',
      resume_continue: 'Продовжити', esc_dismiss: 'щоб закрити', esc_close: 'щоб закрити',
      whats_date: 'v1.0.0-alpha.1.1 · 19 грудня 2026',
      wn_player: 'Програвач', wn_subtitles: 'Субтитри', wn_settings: 'Налаштування і файли',
      wn_p1: 'Нова майже чорна фіолетова оболонка з м’яким рожевим сяйвом угорі.',
      wn_p2: 'Клік лівою кнопкою по відео зупиняє або продовжує. Елементи управління та меню не реагують на нього.',
      wn_p3: 'Кнопка CC на дошці програвача з простим меню «Вимкнено» і повною дошкою підписів.',
      wn_s1: 'Набори стилю «Помірний», «Безпечний» і «Чистий», а також точне налаштування розміру, краски, прозорості, краю, підкладки, позиції та синхронізації.',
      wn_s2: 'Живий перегляд зі світлою і темною половинами та справжнім текстом репліки, коли він доступний.',
      wn_s3: 'Субтитри піднімаються над управлінням і стають посередині поруч із чередом.',
      wn_f1: 'Вибір теки знімків у розділі «Загальні».',
      wn_f2: 'Вибір мови тепер відповідає MarkIt: повний список, активні англійська та українська.',
      wn_f3: 'Теми отримали власне легке верхнє світло, налаштоване так, щоб фон лишався майже чорним.',
      mi_general: 'Загальні', mi_metadata: 'Метадані', mi_codec: 'Кодек', mi_statistics: 'Статистика',
      mi_title: 'Назва', mi_duration: 'Тривалість', mi_size: 'Розмір', mi_resolution: 'Роздільність', mi_path: 'Шлях',
      mi_video: 'Відео', mi_audio: 'Звук', mi_subtitles: 'Субтитри', mi_bitrate: 'Бітрейт', mi_fps: 'FPS',
      mi_dropped: 'Пропущені кліпанки', mi_hwdec: 'Апаратне декодування', mi_container: 'Контейнер',
      mi_no_metadata: 'Вбудованих метаданих не знайдено', copy_details: 'Копіювати дані', details_copied: 'Дані скопійовано в буфер обміну',
      kbd_title: 'Клавіатурні скорочення', kbd_sub: 'Скорочення програвача. Рядок J / L відповідає налаштуванню кроку переходу.',
      kbd_left_label: 'Відтворення і гучність', kbd_right_label: 'Інтерфейс і навігація',
      kbd_play_pause: 'Відтворити або призупинити.', kbd_frame: 'Кліпанок назад або уперед.',
      kbd_jl: 'Стрибок назад або уперед на {n} сек.', kbd_seek: 'Назад або уперед на 5 сек.',
      kbd_volume: 'Гучніше або тихіше на 5%.', kbd_mute: 'Без звуку або увімкнути звук.', kbd_snapshot: 'Зберегти знімок.',
      kbd_cc: 'Увімкнути або вимкнути субтитри.', kbd_fs: 'Повний екран: увімк / вимк.', kbd_esc: 'Вийти з повного екрана.',
      kbd_tracks: 'Доріжки: показати / сховати.', kbd_queue: 'Попередній / наступний у череді.', kbd_loop: 'Повтор: увімк / вимк.',
      kbd_speed: 'Бистрота: менше / більше.', kbd_percent: 'Перехід до 0 - 90% відео.',
      kbd_open: 'Відкрити файл.', kbd_shortcuts: 'Показати клавіатурні скорочення.',
      lic_title: 'Ліцензії', lic_sub: 'Медіапрогравач використовує відкрите програмне забезпечення. Тексти ліцензій і посилання на джерела наведено нижче.',
      lic_application: 'Застосунок', lic_third: 'Компоненти третіх сторін',
      lic_view: 'Переглянути ліцензію', lic_source: 'Вихідний код', lic_back: 'Назад',
      lic_app_desc: 'Вільне програмне забезпечення, без гарантій.',
      lic_mpv_desc: 'Рушій відтворення: відтворює відео, звук і субтитри.',
      lic_ffmpeg_desc: 'Медіафреймворк для декодування аудіо- та відеоформатів.',
      lic_inter_desc: 'Резервні черенки інтерфейсу.', lic_phosphor_desc: 'Набір значків інтерфейсу.',
      lic_source_app: 'Вихідний код Медіапрогравача постачається з кожним випуском. Для цієї альфа-збірки публічний репозиторій не опубліковано.',
      lic_source_mpv: 'Вихідний код і скрипти збірки для Windows:',
      lic_source_ffmpeg: 'Вихідний код і скрипти збірки для Windows:',
      lic_copy_link: 'Копіювати посилання', lic_link_copied: 'Посилання скопійовано в буфер обміну',      copy_frame: 'Копіювати знімок', save_frame: 'Зберегти знімок', frame_copied: 'Знімок скопійовано в буфер обміну',
      search_queue: 'Пошук у череді', queue_no_match: 'Немає назв за вашим пошуком', queue_remove: 'Прибрати з череду',
      subtitles_hidden: 'Субтитри приховано', load_subtitle: 'Загрузити субтитри', delay: 'Затримка',
      off_audio_only: 'Вимкнено (лише звук)', background_playback: 'Фонове відтворення', default_label: 'Типово',
      sort_queue: 'Сортувати черед', repeat: 'Повтор', clear_queue: 'Очистити черед', sort_az: 'Сортовано від А до Я', sort_za: 'Сортовано від Я до А',
      sub_live_preview: 'Живий перегляд', sub_reset_done: 'Стиль скинуто', undo: 'Повернути',
      subs_card: 'Субтитри й підписи', subs_lang_label: 'Бажана мова субтитрів',
      subs_lang_desc: 'Використовується, коли показано субтитри і є доріжка цією мовою.',
      subs_lang_original: 'Мова оригіналу', subs_lang_any: 'Будь-яка',
      subs_auto_label: 'Показувати субтитри автоматично',
      subs_auto_desc: 'Лише іноземна мова: коли мова звукової доріжки не збігається з бажаною, або для перекладу іноземних реплік доріжкою Forced.',
      subs_auto_off: 'Вимкнено', subs_auto_foreign: 'Лише іноземна мова', subs_auto_always: 'Завжди',
      subs_sdh_label: 'Субтитри SDH', subs_sdh_desc: 'Доріжки SDH також описують звуки та називають мовців.',
      subs_sdh_standard: 'Стандартні першими', subs_sdh_prefer: 'Перевага SDH', subs_sdh_only: 'Лише SDH',
      subs_sidecar_label: 'Загружати відповідні файли субтитрів',
      subs_sidecar_desc: 'Самочинно загружає підписи з теки відео.',
      subs_series_label: "Запам'ятовувати вибір для кожного серіалу",
      subs_series_desc: 'Повторно використовує вибрану доріжку субтитрів із попереднього епізоду.',
      subs_style_label: 'Підписи', subs_customize: 'Настроїти',
      subs_no_file: 'Файл не відкрито. Відкрийте відео, щоб налаштувати субтитри.',
      recent_media: 'Нещодавні медіа', clear_all: 'Очистити все', clear_continue_confirm: 'Очистити «Продовжити перегляд»?', clear_recent_confirm: 'Очистити нещодавні файли?',
      spotlight: 'Зосередження', leave_spotlight: 'Вийти із зосередження', spotlight_hint: 'Для зосередження потрібне ширше вікно',
      up_next: 'Далі', lyrics: 'Текст пісні', tracks_count: '{n} доріжок',
      no_lyrics: 'Немає тексту для цієї доріжки', no_lyrics_h: 'Текст пісні для цієї доріжки недоступний.',
      view_up_next: 'Переглянути «Далі»', nothing_up_next: 'Далі нічого немає',
      nothing_up_next_h: 'Додайте доріжки зі своєї збірки, щоб продовжити слухати.', keep_on_top: 'Тримати поверх вікон',
      pause: 'Призупинити', remove: 'Прибрати',
      skip_back_title: 'Назад на {n} с', skip_fwd_title: 'Уперед на {n} с',
      mpv_disconnected: 'Зв’язок із mpv втрачено', track_external: 'зовнішня',
      osd_speed: 'Бистрота {v}', osd_volume: 'Гучність: {v}%', sec_short: '{n} с',
      dur_hm: '{h} год {m} хв', dur_m: '{m} хв',
      now: 'Зараз', now_playing: 'Зараз відтворюється', sub_style_locked: 'стиль заблоковано',
      sub_colour_white: 'Білий', sub_colour_cream: 'Кремовий', sub_colour_yellow: 'М’яко-жовтий',
      sub_colour_cyan: 'Блакитний', sub_colour_green: 'М’яко-зелений',
      aria_sub_tracks: 'Доріжки субтитрів', aria_sub_delay: 'Затримка субтитрів',
      aria_dec_delay: 'Зменшити затримку', aria_inc_delay: 'Збільшити затримку',
      aria_audio_tracks: 'Звукові доріжки', aria_video_tracks: 'Відеодоріжки',
      aria_library_sections: 'Розділи збірки', aria_az: 'Від А до Я', aria_audio_player: 'Звуковий програвач',
      aria_open_spotlight: 'Відкрити зосередження', seek: 'Перемотування', aria_playback_controls: 'Управління відтворенням',
      aria_up_next_queue: 'Черед «Далі»', aria_supporting_pane: 'Додаткова область',
      aria_close_queue: 'Закрити черед відтворення', aria_queue_items: 'Елементи череду', aria_queue_controls: 'Управління чередом відтворення',
      kbd_to: 'до.', about_version: 'Альфа 1', about_build: 'збірка 2026.12.19',
      lic_app_title: 'Медіапрогравач', lic_ffmpeg_title: 'FFmpeg 9.1, збірка', lic_ffmpeg_ver: '9.1, збірка',
      lic_copyright_app: 'Авторське право © 2026 учасники проєкту «Медіапрогравач»',
      lic_copyright_mpv: 'Авторське право © учасники mpv, MPlayer і mplayer2',
      lic_copyright_ffmpeg: 'Авторське право © розробники FFmpeg',
      lic_gpl_notice: 'Ця програма є вільним програмним забезпеченням: ви можете поширювати її та/або змінювати на умовах GNU General Public License 3 або, на ваш вибір, пізнішу, опубліковану Фондом вільного програмного забезпечення.\n\nЦя програма поширюється в надії, що вона буде корисною, але БЕЗ БУДЬ-ЯКИХ ГАРАНТІЙ; без неявної гарантії ТОВАРНОЇ ПРИДАТНОСТІ або ПРИДАТНОСТІ ДЛЯ ПЕВНОЇ МЕТИ. Див. GNU General Public License для подробиць.\n\nВи мали отримати копію GNU General Public License разом із цією програмою. Якщо ні, див. <https://www.gnu.org/licenses/>.',
      lic_text_inter: 'Авторське право © 2016 The Inter Project Authors\n\nЦе програмне забезпечення черенків ліцензовано за SIL Open Font License 1.1. Ця ліцензія доступна разом із поширеними запитаннями на: https://openfontlicense.org\n\nДозволяється безкоштовно будь-якій особі, яка отримала копію програмного забезпечення шрифту, використовувати, вивчати, копіювати, об’єднувати, вбудовувати, змінювати, поширювати та продавати змінені й незмінені копії програмного забезпечення шрифту за умов SIL Open Font License 1.1: програмне забезпечення шрифту не можна продавати окремо; повідомлення про авторське право та ця ліцензія мають бути включені до всіх копій; і зарезервовану назву шрифту "Inter" не можна використовувати для змінених версій.\n\nПРОГРАМНЕ ЗАБЕЗПЕЧЕННЯ ШРИФТУ НАДАЄТЬСЯ "ЯК Є", БЕЗ БУДЬ-ЯКИХ ГАРАНТІЙ, ЯВНИХ АБО НЕЯВНИХ, ВКЛЮЧНО З ГАРАНТІЯМИ ТОВАРНОЇ ПРИДАТНОСТІ, ПРИДАТНОСТІ ДЛЯ ПЕВНОЇ МЕТИ ТА НЕПОРУШЕННЯ ПРАВ НА ОБ’ЄКТИ ІНТЕЛЕКТУАЛЬНОЇ ВЛАСНОСТІ, ПАТЕНТИ, ТОРГОВЕЛЬНІ МАРКИ АБО ІНШІ ПРАВА.',
      lic_text_phosphor: 'Авторське право (c) 2023 Phosphor Icons\n\nЦим безоплатно надається дозвіл будь-якій особі, яка отримала копію цього програмного забезпечення та супутніх файлів документації (далі «Програмне забезпечення»), розповсюджувати Програмне забезпечення без обмежень, включно з правами на використання, копіювання, зміну, об’єднання, публікацію, розповсюдження, субліцензування та/або продаж копій Програмного забезпечення, а також дозволяти особам, яким надано Програмне забезпечення, робити це, за таких умов:\n\nЗазначення авторського права та повідомлення про дозвіл мають бути включені до всіх копій або істотних частин Програмного забезпечення.\n\nПРОГРАМНЕ ЗАБЕЗПЕЧЕННЯ НАДАЄТЬСЯ «ЯК Є», БЕЗ БУДЬ-ЯКИХ ГАРАНТІЙ, ЯВНИХ АБО НЕЯВНИХ, ВКЛЮЧНО З ГАРАНТІЯМИ ТОВАРНОЇ ПРИДАТНОСТІ, ПРИДАТНОСТІ ДЛЯ ПЕВНОЇ МЕТИ ТА НЕПОРУШЕННЯ ПРАВ. У ЖОДНОМУ РАЗІ АВТОРИ АБО ВЛАСНИКИ АВТОРСЬКИХ ПРАВ НЕ ВІДПОВІДАЮТЬ ЗА БУДЬ-ЯКІ ПРЕТЕНЗІЇ, ЗБИТКИ АБО ІНШУ ВІДПОВІДАЛЬНІСТЬ, ЧИ ТО ЗА ДОГОВОРОМ, ДЕЛІКТОМ ЧИ ІНШИМ ЧИНОМ, ЩО ВИНИКЛИ З ПРОГРАМНОГО ЗАБЕЗПЕЧЕННЯ, ЙОГО ВИКОРИСТАННЯ АБО ІНШИХ ДІЙ ІЗ НИМ.',
    },
  };
  Object.assign(I18N.en, {
    empty_text_video: 'Drop a video here or open a file to start watching.',
    empty_text_music: 'Drop music here or open a file to start listening.',
    exit_fullscreen: 'Exit fullscreen',
    osd_muted: 'Muted',
    sub_style_desc: 'Subtitles for every file.',
    ui_scale_heading: 'Interface scale',
    ui_scale_desc: 'Size of the whole interface. Applies at once in every window.',
    about_checking: 'Checking for updates...',
    about_found: 'New version {v} is available',
    about_install: 'Update',
    about_downloading: 'Downloading...',
    about_error: 'Could not check for updates',
    about_uptodate_title: 'You are up to date',
    about_checked_now: 'Checked just now',
    about_release_notes: 'What is new',
    update_restart: 'Reyna will restart after installing the update.',
    update_toast_title: 'Update available',
    update_toast_action: 'Update',
      stop: 'Stop', stopped: 'Stopped', original_size: 'Original', close_player: 'Close',
    ct_profile: 'Profile',
    ct_profile_default: 'Default',
    ct_profile_custom: 'My own',
    ct_icon_palette_hint: 'Drag an icon into a lane, drag inside a lane to reorder, drag out to remove.',
    extras_menu: 'Tools',
    extra_url: 'Open URL',
    extra_trim: 'Trim or cut',
    extra_compress: 'Compress video',
    extra_mp3: 'Extract audio to MP3',
    extra_transcribe: 'Text from video',
    extra_display: 'Size and frame',
    extra_record: 'Record',
    extra_mp3_desc: 'Audio track as a separate file.',
    extra_transcribe_desc: 'Recognises speech and saves the text.',
    extra_display_desc: 'Change size, aspect ratio or crop the edges.',
    url_title: 'Open URL',
    url_desc: 'Paste a video or stream link. YouTube links play through yt-dlp when it is available.',
    url_placeholder: 'https://...',
    url_open: 'Open',
    url_failed: 'Could not open this link', url_opening: 'Opening link...',
    trim_title: 'Trim or cut',
    trim_start: 'Start',
    trim_end: 'End',
    trim_lossless: 'No quality loss',
    trim_lossless_desc: 'Fast, with no quality change.',
    trim_export: 'Save as',
    trim_running: 'Cutting...',
    trim_done: 'Saved',
    compress_title: 'Compress video',
    compress_quality: 'Quality',
    compress_high: 'High',
    compress_balanced: 'Balanced',
    compress_small: 'Small',
    compress_fps: 'Frame rate',
    compress_keep: 'Keep original',
    compress_start: 'Start compression',
    compress_running: 'Compressing...',
    compress_done: 'Compressed file saved',
    mp3_title: 'Extract audio to MP3',
    mp3_quality: 'MP3 quality',
    mp3_320: '320 kbps',
    mp3_192: '192 kbps',
    mp3_128: '128 kbps',
    mp3_start: 'Extract MP3',
    mp3_running: 'Extracting...',
    mp3_done: 'MP3 saved',
    transcribe_title: 'Text from video',
    transcribe_language: 'Language',
    transcribe_auto: 'Detect automatically',
    transcribe_model: 'Model',
    transcribe_model_base: 'Base (fast, 141 MB download)',
    transcribe_model_small: 'Small (better, 465 MB download)',
    transcribe_model_state: 'The model downloads on first use.',
    transcribe_start: 'Recognise',
    transcribe_running: 'Recognising...',
    transcribe_done: 'Text saved',
    transcribe_no_engine: 'Speech engine is missing. Download it on first use.',
    display_title: 'Size and frame',
    display_zoom: 'Zoom',
    display_aspect: 'Aspect ratio',
    display_aspect_auto: 'Original',
    display_crop: 'Crop edges',
    display_crop_auto: 'Off',
    display_fit: 'Fit window to video',
    display_deinterlace: 'Deinterlace',
    display_3d: '3D',
    display_3d_off: 'Off',
    display_3d_anaglyph: 'Red and cyan',
    display_wallpaper: 'Set current frame as wallpaper',
    display_reset: 'Reset view',
    record_title: 'Record',
    record_desc: 'Record the stream currently playing to a file in the background.',
    record_start: 'Start recording',
    record_stop: 'Stop recording',
    record_running: 'Recording',
    record_done: 'Recording saved',
    job_failed: 'Task failed',
    job_cancel: 'Cancel task',
    close_panel: 'Close',
    subs_auto_foreign: 'Foreign only',
    tool_no_file: 'Open a file first',
    about_version: '0.1.18',
    wallpaper_set: 'Wallpaper set',
    record_started: 'Recording started',
    canceling: 'Cancelling...',
    lic_ytdlp_desc: 'Resolves YouTube and other site links for mpv.',
    lic_whisper_desc: 'Recognises speech locally.',
    lic_source_ytdlp: 'Source code and release binaries:',
    lic_source_whisper: 'Source code and release binaries:',
    lic_text_whisper: 'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files, to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the condition that the copyright notice and this permission notice are included in all copies. THE SOFTWARE IS PROVIDED AS IS, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.',
    lic_copyright_ytdlp: 'Copyright © yt-dlp contributors',
    lic_copyright_whisper: 'Copyright © ggml-org and whisper.cpp contributors',
    lic_text_ytdlp: 'yt-dlp is free software. Its source code is released under the Unlicense; the prebuilt Windows executable bundles GPLv3+ components and is distributed under GPLv3+. This software is provided without warranty; see the project repository for the full licence text.',
    whats_date: 'v0.1.18 · 20 December 2026',
    wn_player: 'Player', wn_subtitles: 'Subtitles', wn_settings: 'Settings and tools',
    wn_p1: 'Back from Settings now brings the main window to the front instead of leaving it behind, and the main window keeps a solid dark backdrop while resizing so it no longer turns transparent.',
    wn_p2: 'The update button keeps full colour and stays opaque while an update is downloading; the Saved badge in Settings now fades out smoothly.',
    wn_p3: 'Home clear buttons are small, tidy icons sitting next to each section count, and the play triangle in square logo buttons is nudged 1 or 2 pixels right.',
    wn_s1: 'Appearance adds two backdrops: Mint and Meadow, shown as six theme cards in two rows.',
    wn_s2: 'Minimal board controls use Back and Forward by the skip step instead of unclear Previous and Next.',
    wn_s3: 'Customize board shows a neat short accent marker between buttons while dragging.',
    wn_f1: 'Available button tiles now fit captions like Copy snapshot and Open file completely.',
    wn_f2: 'The profile rename prompt is now a small compact dialog, not a wide panel.',
    wn_f3: 'In About, the What is new row uses View changes on its button so it no longer repeats the heading.',

  });
  Object.assign(I18N.uk, {
    tab_home: 'Головна', tab_video: 'Відео', tab_music: 'Музика',
    open_file: 'Відкрити файл', open_folder: 'Відкрити теку', update: 'Що нового', whats_new_btn: 'Що нового',
    continue_watching: 'Продовжити перегляд', library: 'Збірка', clear: 'Очистити',
    list: 'Список', grid: 'Сітка',
    empty_title: 'Збірка порожня', empty_text: 'Перетягніть відео сюди або відкрийте файл, аби почати перегляд.',
    empty_text_video: 'Перетягніть відео сюди або відкрийте файл, аби почати перегляд.',
    empty_text_music: 'Перетягніть музику сюди або відкрийте файл, аби почати слухати.',
    drop_play: 'Відпустіть, аби почати перегляд', settings: 'Настройки', back: 'Назад', no_file: 'Файл не відкрито',
    playqueue: 'Черед', tracks: 'Доріжки', mute: 'Вимкнути звук', previous: 'Попередній', next: 'Наступний',
    subtitles: 'Підписи', snapshot: 'Знімок', more: 'Більше', fullscreen: 'На весь екран', exit_fullscreen: 'Вийти з повного екрана',
    shuffle: 'Перемішати', loop_off: 'Повтор вимкнено', loop_one: 'Повтор одного', loop_all: 'Повтор увімкнено',
    saved: 'Збережено', s_general: 'Загальні', s_playback: 'Відтворення', s_controls: 'Управління',
    s_appearance: 'Вигляд', s_about: 'Про додаток', made_in_ukraine: 'Зроблено в Україні',
    search: 'Пошук', snapshot_saved: 'Знімок збережено', open_folder_small: 'Відкрити теку',
    min_left: 'залишилось {n} хв', items: '{n} елементів', item: '{n} елемент', queue_empty: 'Черед порожній',
    media_info: 'Відомості', save_snapshot: 'Зберегти знімок', open_containing: 'Відкрити теку з файлом',
    loop: 'Повтор', add_subtitle: 'Додати файл підписів...', off: 'Вимкнено', unknown: 'Невідомо',
    resume_from: 'Продовжити з {t}', start_beginning: 'Почати спочатку', resume_title: 'Продовжити перегляд?',
    lang_label: 'Мова', lang_desc: 'Мова інтерфейсу', snap_label: 'Тека знімків', change: 'Змінити',
    resume_label: 'Збереження часу', resume_desc: 'Коли знову відкриваєте недодивлений файл',
    resume_always: 'Продовжувати', resume_always_d: 'Починає з того часу, де зупинили відтворення.',
    resume_ask: 'Питати щоразу', resume_ask_d: 'Питає, чи продовжити, коли файл відкривається знову.',
    resume_never: 'Ніколи', resume_never_d: 'Починай кожен файл із початку.', resume_notice: 'Продовжено з {t}', resume_from_start: 'Спочатку',
    skip_label: 'Стрибок', skip_desc: 'Для кнопок стрибка та клавіш J / L',
    quit_label: 'Закривати програвач', quit_desc: 'Коли черед закінчиться.',
    style_label: 'Стиль управління', style_desc: 'Як виглядають кнопки на дошці управління',
    style_clean: 'Чистий', style_clean_d: 'Прості значки поверх відео',
    style_bubbly: 'Округлий', style_bubbly_d: 'М’які круглі кнопки', shortcuts_btn: 'Скорочення',
    shortcuts_label: 'Скорочення', shortcuts_desc: 'Клавіші, що працюють під час перегляду',
    theme_label: 'Акцентна тема', theme_desc: 'Акцентні краски програвача й настроїв',
    theme_violet: 'Сливова', theme_violet_d: 'Сливова дуга, звичайна', theme_orchid: 'Бузкова', theme_orchid_d: 'Тепліший рожевий бузок',
    theme_cobalt: 'Синявець', theme_cobalt_d: 'Холодний синій і блакить',
    version_label: 'Відміна', version_desc: 'Рання альфа збірка', engine_label: 'Працює на mpv',
    engine_desc: 'Рушій відтворення й аналіз файлів у комплекті Reyna', licences_btn: 'Ліцензії', whats_new_btn2: 'Що нового',
    latest_build: 'Ви маєте останню збірку.',
    key_play: 'Відтворити / призупинити', key_seek_back: 'Назад', key_seek_fwd: 'Уперед',
    key_volume: 'Гучніше / тихіше', key_mute: 'Вимкнути звук', key_fs: 'На весь екран', key_cc: 'Підписи увімк / вимк',
    key_snap: 'Зберегти знімок', key_back: 'Назад / вийти з повного екрана',
    whats_title: 'Що нового', whats_sub: 'Reyna 0.1.18', got_it: 'Зрозуміло', close: 'Закрити',
    whats1: 'Справжні мініатюри відео та збірка у дві колонки з покажчиком від А до Я',
    whats2: 'Продовжити перегляд пам’ятає час у кожному файлі',
    whats3: 'Рушій mpv: доріжки підписів і звуку, бистрота відтворення та знімки',
    whats4: 'Черед з перетягуванням, перемішуванням і повтором',
    whats5: 'Англійський та український інтерфейс',
    snap_failed: 'Не вдалося зробити знімок', play_failed: 'Не вдалося відтворити файл', no_media: 'У цій теці немає відео чи звукових файлів',
    lib_clear_confirm: 'Очистити збірку? Файли на диску не зміняться.', cancel: 'Відмінити',
    remove_library: 'Прибрати зі збірки', play: 'Відтворити',
    tracks_sub: 'Підписи', tracks_audio: 'Звук', tracks_video: 'Відео', none: 'Немає', add_sub_file: 'Додати файл підписів...',
    on_video_lang: 'Мова', track: 'Доріжка',
    match_folder: 'Тека', empty_video: 'Відео ще немає', empty_music: 'Музики ще немає',
    lang_files: 'Мова та файли', lang_applies: 'Змінюється відразу.', open_files_label: 'Відкриття файлів',
    open_files_desc: 'Як саме відкривається новий файл?', same_window: 'Те саме вікно', new_window: 'Нове вікно',
    snap_desc: 'Де зберігатимуться знімки?', window_tray: 'Вікно й лоток', tray_label: 'Закривати в лоток',
    tray_desc: 'Відтворення триває, коли вікно закрите; вихід через значок унизу праворуч.',
    remember_label: 'Пам’ятати розмір і розміщення вікна', remember_desc: 'Відкривається того самого розміру й у тому самому розміщенні.',
    minitop_label: 'Тримати малограй поверх інших вікон', minitop_desc: 'Малограй лишається поверх інших вікон і тоді, коли ви перемикаєте додатки.',
    saved_auto: 'Збережено', theme_heading: 'Тло',
    theme_arc: 'Бузок', theme_arc_d: '',
    theme_orchid: 'Зозулинець', theme_orchid_d: '',
    theme_cobalt: 'Синявець', theme_cobalt_d: '',
    theme_ion: 'Сливовий', theme_ion_d: '', opacity_heading: 'Прозорість',
    op_controls: 'Дошка управління', op_controls_d: 'Наскільки прозора дошка управління.',
    op_mini: 'Малограй', op_mini_d: 'Наскільки прозорий малограй.',
    toolbar_label: 'Дошка управління', live_preview: 'Живий перегляд', preset_label: 'Набір',
    preset_default: 'Звичайний', preset_minimal: 'Найменший', preset_compact: 'Стиснений', preset_custom: 'Свій',
    customize_toolbar: 'Настроїти дошку', control_style_label: 'Стиль управління',
    ct_title: 'Настроїти дошку', ct_saves_cap: 'Зберігається як ваш свій набір. Звичайний не змінюється.',
    ct_live_preview: 'Живий перегляд', ct_ref_width: 'Ширина перегляду 1280 px',
    ct_left_cluster: 'Лівий бік', ct_center_cluster: 'Середина', ct_right_cluster: 'Правий бік', ct_drag_reorder: 'Перетягніть, щоб змінити порядок',
    ct_center_locked: 'Середина, заблоковано', ct_locked_every: 'Заблоковано в усіх наборах',
    ct_available: 'Доступні кнопки', ct_drag_add: 'Перетягніть у бік, щоб додати',
    ct_reset_default: 'Скинути до звичайного', ct_cancel: 'Відмінити', ct_done: 'Готово',
    ct_cluster_full: 'Група заповнена (до 5 кнопок). Спершу приберіть одну.',
    tb_queue: 'Черед', tb_tracks: 'Доріжки', tb_volume: 'Гучність', tb_speed: 'Бистрота', tb_snapshot: 'Знімок', tb_skipback: 'Назад', tb_skipfwd: 'Уперед', tb_cc: 'Підписи', tb_record: 'Запис', kbd_copyframe: 'Копіювати знімок.',
    tb_bookmark: 'Закладка', tb_mini_player: 'Малограй', tb_pip: 'Зображення в зображенні',
    tb_loop: 'Повтор', tb_media_info: 'Відомості', tb_volume: 'Гучність', tb_more: 'Ще', tb_fullscreen: 'На весь екран',
    control_style_desc: 'Прості значки або тьмяні плашки.', style_clean_d2: 'Прості білі значки',
    style_bubbly_d2: 'Тьмяні круглі плашки', shortcuts_open: 'Скорочення клавіш',
    about_updates: 'Оновлення', about_uptodate: 'Ви маєте останню відміну', about_checked: 'Щойно перевірено',
    about_check: 'Перевірити оновлення', about_check_desc: 'Загружає й встановлює з GitHub Releases.',
    about_licences: 'Ліцензії', about_view: 'Переглянути ліцензію', about_third: 'Інші складники',
    about_third_desc: 'Відкриті складники Reyna.', about_view_licences: 'Переглянути ліцензії', about_nw: 'GPL 3.0 · без гарантій',
    mini_player: 'Малограй', pip: 'Зображення в зображенні', restore_window: 'Відновити вікно',
    sub_preview_1: 'Ліс прокидається ще до сходу сонця.', sub_preview_2: 'Тиша говорить гучніше, ніж здається.',
    sub_track: 'Доріжка', sub_style: 'Стиль', sub_preset: 'Набір', sub_preset_balanced: 'Помірний', sub_preset_safe: 'Надійний', sub_preset_clean: 'Чистий',
    sub_size: 'Розмір', sub_font: 'Черенки', sub_colour: 'Краска', sub_opacity: 'Прозорість', sub_edge: 'Край',
    sub_edge_shadow: 'Тінь', sub_edge_outline: 'Обведення', sub_edge_off: 'Вимкнено', sub_strength: 'Сила',
    sub_strength_thin: 'Тонке', sub_strength_normal: 'Звичайне', sub_strength_thick: 'Товсте', sub_backplate: 'Підкладка',
    sub_override: 'Мій стиль замість стилю доріжки', sub_position: 'Розміщення', sub_anchor: 'Положення',
    sub_anchor_lower: 'Нижче', sub_anchor_middle: 'Посередині', sub_anchor_upper: 'Вище', sub_height: 'Висота',
    sub_sync: 'Синхронізація', sub_delay: 'Затримка', sub_reset: 'Скинути', sub_settings: 'Настроїти',
    sub_style_desc: 'Підписи для всіх файлів.',
    sub_external: 'Зовнішня', sub_locked_image: 'Ця доріжка растрова. Вона зберігає власний вигляд і розміщення; час змінювати можна.',
    sub_locked_ass: 'Ця доріжка має власний вигляд.', on: 'Увімк',
    key_frame: 'Кліпанок назад / уперед', key_position: 'Розміщення підписів', key_percent: 'Перехід до відсотка', key_shortcuts: 'Список скорочень',
    play_as_audio: 'Відтворити як звук', enqueue: 'Додати в черед', queued: 'Додано в черед', add_favorite: 'Додати в обрані',
    add_playlist: 'Додати в список', add_video_playlist: 'Додати у відеосписок', mark_unseen: 'Позначити як небачений',
    delete_file: 'Видалити файл', delete_btn: 'Видалити', delete_confirm: 'Видалити файл? Він переміститься в кошик.',
    delete_needs_backend: 'Для видалення файлів потрібна команда бекенду. Нічого не видалено.',
    fav_added: 'Додано в обрані', fav_removed: 'Прибрано з обраних',
    playlist_added: 'Додано в список', video_playlist_added: 'Додано у відеосписок', unseen_done: 'Позначено як небачений',
    resume_continue: 'Продовжити', esc_dismiss: 'щоб закрити', esc_close: 'щоб закрити',
    whats_date: 'v1.0.0-alpha.1.2 · 20 грудня 2026',
    wn_player: 'Програвач', wn_subtitles: 'Підписи', wn_settings: 'Настройки і файли',
    wn_p1: 'Нова майже чорна оболонка з м’яким сяйвом угорі, тепер у чотирьох темах.',
    wn_p2: 'Клік лівою кнопкою по відео зупиняє або продовжує. Елементи управління та меню не реагують на нього.',
    wn_p3: 'Кнопка CC на дошці програвача з простим меню «Вимкнено» і повною дошкою підписів.',
    wn_s1: 'Набори стилю «Помірний», «Надійний» і «Чистий», а також точне настроювання розміру, краски, прозорості, краю, підкладки й позиції.',
    wn_s2: 'Живий перегляд зі світлою і темною половинами та справжнім текстом рядка, коли він доступний.',
    wn_s3: 'Підписи піднімаються над управлінням і стають посередині поруч із чередом.',
    wn_f1: 'Вибір теки знімків у розділі «Загальні».',
    wn_f2: 'Вибір мови тепер відповідає MarkIt: повний список, активні англійська та українська.',
    wn_f3: 'Теми отримали власне верхнє світло, зроблене так, щоб фон лишався майже чорним.',
    mi_general: 'Загальні', mi_metadata: 'Метадані', mi_codec: 'Кодек', mi_statistics: 'Статистика',
    mi_title: 'Назва', mi_duration: 'Тривалість', mi_size: 'Розмір', mi_resolution: 'Роздільність', mi_path: 'Путь',
    mi_video: 'Відео', mi_audio: 'Звук', mi_subtitles: 'Підписи', mi_bitrate: 'Бітрейт', mi_fps: 'FPS',
    mi_dropped: 'Пропущені кліпанки', mi_hwdec: 'Апаратне декодування', mi_container: 'Формат',
    mi_no_metadata: 'Доданих метаданих не знайдено', copy_details: 'Копіювати відомості', details_copied: 'Відомості скопійовано в кишеньку',
    kbd_title: 'Скорочення клавіш', kbd_sub: 'Скорочення програвача. J / L дорівнює вибраному стрибку.',
    kbd_left_label: 'Відтворення і гучність', kbd_right_label: 'Інтерфейс і навігація',
    kbd_play_pause: 'Відтворити або призупинити.', kbd_frame: 'Кліпанок назад або уперед.',
    kbd_jl: 'Стрибок назад або уперед на {n} сек.', kbd_seek: 'Назад або уперед на 5 сек.',
    kbd_volume: 'Гучніше або тихіше на 5%.', kbd_mute: 'Звук: увімк / вимк.', kbd_snapshot: 'Зберегти знімок.',
    kbd_cc: 'Підписи: увімк / вимк.', kbd_fs: 'Повний екран: увімк / вимк.', kbd_esc: 'Вийти з повного екрана.',
    kbd_tracks: 'Доріжки: показати / сховати.', kbd_queue: 'Попередній / наступний у череді.', kbd_loop: 'Повтор: увімк / вимк.',
    kbd_speed: 'Бистрота: менше / більше.', kbd_percent: 'Перехід до 0 - 90% відео.',
    kbd_open: 'Відкрити файл.', kbd_shortcuts: 'Ці скорочення.',
    lic_title: 'Ліцензії', lic_sub: 'Відкрите програмне забезпечення Reyna. Нижче тексти ліцензій і посилання.',
    lic_application: 'Додаток', lic_third: 'Компоненти інших сторін',
    lic_view: 'Переглянути ліцензію', lic_source: 'Вихідний код', lic_back: 'Назад',
    lic_app_desc: 'Вільне програмне забезпечення, без гарантій.',
    lic_mpv_desc: 'Рушій відтворення.',
    lic_ffmpeg_desc: 'Кодування й декодування медіа.',
    lic_inter_desc: 'Запасні черенки інтерфейсу.', lic_phosphor_desc: 'Набір значків інтерфейсу.',
    lic_source_app: 'Вихідний код Reyna додається до кожного випуску.',
    lic_source_mpv: 'Вихідний код і скрипти збірки для Windows:',
    lic_source_ffmpeg: 'Вихідний код і скрипти збірки для Windows:',
    lic_copy_link: 'Копіювати посилання', lic_link_copied: 'Посилання скопійовано в кишеньку',
    copy_frame: 'Копіювати знімок', save_frame: 'Зберегти знімок', frame_copied: 'Знімок скопійовано в кишеньку',
    search_queue: 'Пошук', queue_no_match: 'Немає назв за вашим пошуком', queue_remove: 'Прибрати з череду',
    subtitles_hidden: 'Підписи приховано', load_subtitle: 'Загрузити підписи', delay: 'Затримка',
    off_audio_only: 'Вимкнено (лише звук)', background_playback: 'Тлове відтворення', default_label: 'Звичайно',
    sort_queue: 'Упорядкувати черед', repeat: 'Повтор', clear_queue: 'Очистити черед', sort_az: 'Упорядковано від А до Я', sort_za: 'Упорядковано від Я до А',
    sub_live_preview: 'Живий перегляд', sub_reset_done: 'Стиль скинуто', undo: 'Повернути',
    subs_card: 'Підписи', subs_lang_label: 'Бажана мова',
    subs_lang_desc: 'Яку мову підписів вибирати першою.',
    subs_lang_original: 'Первісна мова', subs_lang_any: 'Первісна мова',
    subs_auto_label: 'Показувати підписи самочинно',
    subs_auto_desc: 'Коли вмикати підписи самі.', subs_auto_off_d: 'Підписи не вмикаються самі.', subs_auto_foreign_d: 'Коли звук іншої мови, ніж бажана, або для перекладу чужомовних рядків.', subs_auto_always_d: 'Завжди, коли є доріжка підписів.',
    subs_auto_off: 'Вимкнено', subs_auto_foreign: 'Чужомовні', subs_auto_always: 'Завжди',
    subs_sdh_label: 'Підписи SDH', subs_sdh_desc: 'Доріжки SDH також описують звуки та називають мовців.',
    subs_sdh_standard: 'Звичайні першими', subs_sdh_prefer: 'Перевага SDH', subs_sdh_only: 'Лише SDH',
    subs_sidecar_label: 'Підписи з теки відео',
    subs_sidecar_desc: 'Файли .srt поруч із відео підхоплюються самі.',
    subs_series_label: 'Пам’ятати вибір для кожного серіалу',
    subs_series_desc: 'Повторно використовує вибрану доріжку підписів із попереднього епізоду.',
    subs_style_label: 'Підписи', subs_customize: 'Настроїти',
    subs_no_file: 'Файл не відкрито. Відкрийте відео, щоб настроїти підписи.',
    recent_media: 'Нещодавні файли', clear_all: 'Очистити все', clear_continue_confirm: 'Очистити «Продовжити перегляд»?', clear_recent_confirm: 'Очистити нещодавні файли?',
    spotlight: 'Зосередження', leave_spotlight: 'Вийти із зосередження', spotlight_hint: 'Для зосередження потрібне ширше вікно',
    up_next: 'Далі', lyrics: 'Текст пісні', tracks_count: '{n} доріжок',
    no_lyrics: 'Немає тексту для цієї доріжки', no_lyrics_h: 'Текст пісні для цієї доріжки недоступний.',
    view_up_next: 'Переглянути «Далі»', nothing_up_next: 'Далі нічого немає',
    nothing_up_next_h: 'Додайте доріжки зі своєї збірки, щоб продовжити слухати.', keep_on_top: 'Тримати поверх вікон',
    pause: 'Призупинити', remove: 'Прибрати',
    skip_back_title: 'Назад на {n} с', skip_fwd_title: 'Уперед на {n} с',
    mpv_disconnected: 'Зв’язок із mpv втрачено', track_external: 'зовнішня',
    osd_speed: 'Бистрота {v}', osd_volume: 'Гучність: {v}%', osd_muted: 'Звук вимкнено', sec_short: '{n} с',
    dur_hm: '{h} год {m} хв', dur_m: '{m} хв',
    now: 'Зараз', now_playing: 'Зараз відтворюється', sub_style_locked: 'стиль заблоковано',
    sub_colour_white: 'Білий', sub_colour_cream: 'Вершковий', sub_colour_yellow: 'Золотий',
    sub_colour_cyan: 'Небесний', sub_colour_green: 'М’ятний',
    aria_sub_tracks: 'Доріжки підписів', aria_sub_delay: 'Затримка підписів',
    aria_dec_delay: 'Зменшити затримку', aria_inc_delay: 'Збільшити затримку',
    aria_audio_tracks: 'Звукові доріжки', aria_video_tracks: 'Відеодоріжки',
    aria_library_sections: 'Розділи збірки', aria_az: 'Від А до Я', aria_audio_player: 'Звуковий програвач',
    aria_open_spotlight: 'Відкрити зосередження', seek: 'Перемотування', aria_playback_controls: 'Управління відтворенням',
    aria_up_next_queue: 'Черед «Далі»', aria_supporting_pane: 'Додаткова область',
    aria_close_queue: 'Закрити черед відтворення', aria_queue_items: 'Елементи череду', aria_queue_controls: 'Управління чередом відтворення',
    kbd_to: 'до.', about_version: '0.1.18', about_build: 'збірка 2026.12.20',
    lic_app_title: 'Програвач Reyna', lic_ffmpeg_title: 'FFmpeg 9.1, збірка', lic_ffmpeg_ver: '9.1, збірка',
    lic_copyright_app: 'Авторське право © 2026 учасники Reyna',
    lic_copyright_mpv: 'Авторське право © учасники mpv, MPlayer і mplayer2',
    lic_copyright_ffmpeg: 'Авторське право © розробники FFmpeg',
    ui_scale_heading: 'Рівень збільшення',
    ui_scale_desc: 'Рівень збільшення всього інтерфейсу.',
    about_checking: 'Перевірка оновлень...',
    about_found: 'Є нова відміна {v}',
    about_install: 'Оновити',
    about_downloading: 'Загрузка...',
    about_error: 'Не вдалося перевірити оновлення',
    about_uptodate_title: 'Ви маєте останню відміну',
    about_checked_now: 'Щойно перевірено',
    about_release_notes: 'Що нового',
    update_restart: 'Reyna перезапуститься після встановлення оновлення.',
    update_toast_title: 'Є оновлення',
    update_toast_action: 'Оновити',
    stop: 'Зупинити', stopped: 'Зупинено', original_size: 'Первісний', close_player: 'Закрити',
    ct_profile: 'Набір',
    ct_profile_default: 'Звичайна',
    ct_profile_custom: 'Своя',
    ct_icon_palette_hint: 'Перетягніть значок у бік, перетягуйте всередині для порядку, витягніть назовні, щоб прибрати.',
    extras_menu: 'Знаряддя',
    extra_url: 'Додати посилання',
    extra_trim: 'Обрізати',
    extra_compress: 'Стиснути відео',
    extra_mp3: 'Витягти звук MP3',
    extra_transcribe: 'Письмо з відео',
    extra_display: 'Розмір',
    extra_record: 'Запис', extra_compress_desc: 'Зменшує розмір файлу.', extra_mp3_desc: 'Звукова доріжка окремо.', extra_transcribe_desc: 'Розпізнає мовлення та зберігає письмо.', extra_display_desc: 'Змінити розмір, домірність або ж обрізати краї.',
    url_title: 'Додати посилання',
    url_desc: 'Посилання на відео, YouTube або потік.',
    url_placeholder: 'https://...',
    url_open: 'Додати',
    url_failed: 'Не вдалося відкрити це посилання', url_opening: 'Відкриваю посилання...', url_opening: 'Відкриваю посилання...',
    trim_title: 'Обрізати',
    trim_start: 'Початок',
    trim_end: 'Кінець',
    trim_lossless: 'Без втрат якості',
    trim_lossless_desc: 'Хутко й без погіршення якості.',
    trim_export: 'Зберегти як',
    trim_running: 'Обрізання...',
    trim_done: 'Збережено',
    compress_title: 'Стиснути відео',
    compress_quality: 'Якість',
    compress_high: 'Висока',
    compress_balanced: 'Звичайна',
    compress_small: 'Мала',
    compress_fps: 'Частота кліпанків',
    compress_keep: 'Залишити початкову',
    compress_start: 'Почати стиснення',
    compress_running: 'Стиснення...',
    compress_done: 'Стиснений файл збережено',
    mp3_title: 'Витягти звук MP3',
    mp3_quality: 'Якість MP3',
    mp3_320: '320 кбіт/с',
    mp3_192: '192 кбіт/с',
    mp3_128: '128 кбіт/с',
    mp3_start: 'Витягти MP3',
    mp3_running: 'Витягання...',
    mp3_done: 'MP3 збережено',
    transcribe_title: 'Письмо з відео',
    transcribe_language: 'Мова',
    transcribe_auto: 'Визначити',
    transcribe_model: 'Модель',
    transcribe_model_base: 'Звичайна (прудка, загрузка 141 МБ)',
    transcribe_model_small: 'Мала (краща, загрузка 465 МБ)',
    transcribe_model_state: 'Модель загружається під час першого використання.',
    transcribe_start: 'Розпізнати',
    transcribe_running: 'Розпізнавання...',
    transcribe_done: 'Письмо збережено',
    transcribe_no_engine: 'Немає рушія мовлення. Він загрузиться під час першого використання.',
    display_title: 'Розмір',
    display_zoom: 'Збільшення',
    display_aspect: 'Домірність',
    display_aspect_auto: 'Первісна',
    display_crop: 'Обрізати краї',
    display_crop_auto: 'Вимкнено',
    display_fit: 'Підігнати вікно під відео',
    display_deinterlace: 'Черезрядкове згладжування',
    display_3d: '3D',
    display_3d_off: 'Вимкнено',
    display_3d_anaglyph: 'Червоний і синій',
    display_wallpaper: 'Поставити кліпанок на шпалери',
    display_reset: 'Скинути вигляд',
    record_title: 'Запис',
    record_desc: 'Записує потік у файл.',
    record_start: 'Почати запис',
    record_stop: 'Зупинити запис',
    record_running: 'Запис',
    record_done: 'Запис збережено',
    job_failed: 'Завдання не вдалося',
    job_cancel: 'Відмінити завдання',
    close_panel: 'Закрити',
    tool_no_file: 'Спершу відкрийте файл',
    about_version: '0.1.18',
    wallpaper_set: 'Шпалери змінено',
    record_started: 'Запис почато',
    canceling: 'Відміняю...',
    lic_ytdlp_desc: 'Загружає відео з YouTube та інших сайтів.',
    lic_whisper_desc: 'Розпізнає мовлення локально.',
    lic_source_ytdlp: 'Вихідний код і готові збірки:',
    lic_source_whisper: 'Вихідний код і готові збірки:',
    lic_text_whisper: 'Цим безоплатно надається дозвіл будь-якій особі, яка отримала копію цього програмного забезпечення та супутніх файлів документації, використовувати, копіювати, змінювати, об’єднувати, публікувати, поширювати, субліцензувати й продавати копії Програмного забезпечення за умови збереження повідомлення про авторське право та цього дозволу в усіх копіях. ПРОГРАМНЕ ЗАБЕЗПЕЧЕННЯ НАДАЄТЬСЯ «ЯК Є», БЕЗ БУДЬ-ЯКИХ ГАРАНТІЙ, ЯВНИХ АБО НЕЯВНИХ.',
    lic_copyright_ytdlp: 'Авторське право © учасники yt-dlp',
    lic_copyright_whisper: 'Авторське право © ggml-org і учасники whisper.cpp',
    lic_text_ytdlp: 'yt-dlp є вільним програмним забезпеченням. Вихідний код випущено під Unlicense; готова збірка для Windows містить складники GPLv3+ і поширюється під GPLv3+. Програмне забезпечення надається без гарантій; повний текст ліцензії дивіться в репозиторії проєкту.',
    whats_date: 'v0.1.18 · 20 грудня 2026',
    wn_player: 'Програвач', wn_subtitles: 'Підписи', wn_settings: 'Настройки і знаряддя',
    wn_p1: '«Назад» у настройках тепер повертає головне вікно на передній план, а під час зміни розміру вікно має суцільне темне тло й більше не стає прозорим.',
    wn_p2: 'Кнопка оновлення не втрачає насиченості й не стає прозорою, поки триває завантаження, а напис «Збережено» в настройках тепер плавно згасає.',
    wn_p3: 'Кнопки очищення на головній тепер маленькі й охайні, стоять поруч із числом біля заголовка розділу, а трикутник гри в квадратних позначках посунуто на один чи два пікселі праворуч.',
    wn_s1: 'У вигляді додано два тла: «М’ята» й «Луг», шість карток тем у два охайні ряди.',
    wn_s2: 'У «Найменшому» наборі дошки замість попереднього й наступного працюють «Назад» і «Уперед» на крок стрибка.',
    wn_s3: '«Настроїти дошку» показує охайну коротку фіолетову позначку між кнопками під час перетягування.',
    wn_f1: 'Плитки доступних кнопок тепер повністю вміщають підписи «Копіювати знімок» і «Відкрити файл».',
    wn_f2: 'Вікно зміни імені обліковки тепер компактне, а не широке на всю панель.',
    wn_f3: 'У розділі «Про додаток» кнопка біля «Що нового» тепер має напис «Переглянути зміни», а не повторює заголовок.',

  });
  Object.assign(I18N.en, {
    profile_label: 'Profile', profile_desc: 'Controls, theme, subtitles and playback.', profile_default: 'Default', profile_mine: 'My profile',
    profile_new: 'New', profile_export: 'Save', profile_import: 'Load', profile_reset: 'Reset', profile_delete: 'Delete',
    profile_name_title: 'Profile name', profile_name_edit: 'Rename profile', profile_name_ph: 'For example, Evening', profile_name_desc: 'The name is stored inside the profile and its file.',
    profile_name_empty: 'Enter a profile name.', profile_name_reserved: 'This name is reserved.', profile_exists: 'A profile with this name already exists.',
    profile_created: 'Profile saved', profile_imported: 'Profile imported', profile_exported: 'Profile saved to file', profile_bad_file: 'This is not a Reyna profile', profile_reset_done: 'Profile reset', profile_deleted: 'Profile deleted', profile_renamed: 'Profile renamed',
    profile_reset_confirm: 'Reset this profile to defaults? Other profiles stay.', profile_delete_confirm: 'Delete this profile?', profile_default_protected: 'The default profile stays.', theme_mint: 'Mint', theme_mint_d: 'Cool mint and aqua', theme_emerald: 'Meadow', theme_emerald_d: 'Deep meadow green and lime', about_changes_view: 'View changes'
  });
  Object.assign(I18N.uk, {
    profile_label: 'Обліковка', profile_desc: 'Управління, тло, підписи та відтворення', profile_default: 'Звичайна', profile_mine: 'Моя обліковка',
    profile_new: 'Нова', profile_export: 'Зберегти', profile_import: 'Загрузити', profile_reset: 'Скинути', profile_delete: 'Видалити',
    profile_name_title: 'Ім’я обліковки', profile_name_edit: 'Змінити ім’я', profile_name_ph: 'Наприклад, Вечірня', profile_name_desc: 'Ім’я зберігається в обліковці та її файлі.',
    profile_name_empty: 'Введіть ім’я обліковки.', profile_name_reserved: 'Це ім’я зарезервоване.', profile_exists: 'Обліковка з таким ім’ям уже є.',
    profile_created: 'Обліковку збережено', profile_imported: 'Обліковку імпортовано', profile_exported: 'Обліковку збережено у файл', profile_bad_file: 'Це не обліковка Reyna', profile_reset_done: 'Обліковку скинуто', profile_deleted: 'Обліковку видалено', profile_renamed: 'Обліковку перейменовано',
    profile_reset_confirm: 'Скинути цю обліковку до стандарту? Інші обліковки лишаться.', profile_delete_confirm: 'Видалити цю обліковку?', profile_default_protected: 'Звичайна обліковка лишається.', theme_mint: 'М’ята', theme_mint_d: 'Прохолодна м’ята й аква', theme_emerald: 'Луг', theme_emerald_d: 'Глибокий зелений луг і лайм', about_changes_view: 'Переглянути зміни'
  });

  I18N.pl = {
  "tab_home": "Główna",
  "tab_video": "Wideo",
  "tab_music": "Muzyka",
  "open_file": "Otwórz plik",
  "open_folder": "Otwórz folder",
  "update": "Co nowego",
  "whats_new_btn": "Co nowego",
  "continue_watching": "Kontynuuj oglądanie",
  "library": "Biblioteka",
  "clear": "Wyczyść",
  "list": "Lista",
  "grid": "Siatka",
  "empty_title": "Twoja biblioteka jest pusta",
  "empty_text": "Upuść wideo tutaj lub otwórz plik, aby zacząć oglądać.",
  "drop_play": "Upuść, aby odtworzyć",
  "settings": "Ustawienia",
  "back": "Wstecz",
  "no_file": "Nie wczytano pliku",
  "playqueue": "Kolejka odtwarzania",
  "tracks": "Ścieżki",
  "mute": "Wycisz",
  "previous": "Poprzednia",
  "next": "Następna",
  "subtitles": "Napisy",
  "snapshot": "Zrzut",
  "more": "Więcej",
  "fullscreen": "Pełny ekran",
  "shuffle": "Losowo",
  "loop_off": "Zapętlanie wył.",
  "loop_one": "Powtórz jeden",
  "loop_all": "Zapętlanie wł.",
  "saved": "Zapisano",
  "s_general": "Ogólne",
  "s_playback": "Odtwarzanie",
  "s_controls": "Sterowanie",
  "s_appearance": "Wygląd",
  "s_about": "O aplikacji",
  "made_in_ukraine": "Stworzone w Ukrainie",
  "search": "Szukaj",
  "snapshot_saved": "Zapisano zrzut",
  "open_folder_small": "Otwórz folder",
  "min_left": "Pozostało {n} min",
  "items": "{n} pozycji",
  "item": "{n} pozycja",
  "queue_empty": "Twoja kolejka jest pusta",
  "queue_no_match": "Brak tytułów pasujących do wyszukiwania",
  "queue_remove": "Usuń z kolejki",
  "search_queue": "Szukaj w kolejce",
  "subtitles_hidden": "Napisy ukryte",
  "load_subtitle": "Wczytaj napisy",
  "delay": "Opóźnienie",
  "off_audio_only": "Wył. (tylko dźwięk)",
  "background_playback": "Odtwarzanie w tle",
  "default_label": "Domyślny",
  "sort_queue": "Sortuj kolejkę",
  "repeat": "Powtórz",
  "clear_queue": "Wyczyść kolejkę",
  "sort_az": "Posortowano od A do Z",
  "sort_za": "Posortowano od Z do A",
  "media_info": "Informacje",
  "save_snapshot": "Zapisz zrzut",
  "open_containing": "Otwórz folder zawierający",
  "loop": "Zapętlanie",
  "add_subtitle": "Dodaj plik napisów...",
  "off": "Wył.",
  "unknown": "Nieznane",
  "resume_from": "Kontynuuj od {t}",
  "start_beginning": "Zacznij od początku",
  "resume_title": "Kontynuować oglądanie?",
  "lang_label": "Język",
  "lang_desc": "Język interfejsu",
  "snap_label": "Folder zrzutów",
  "change": "Zmień",
  "resume_label": "Pamiętaj pozycję",
  "resume_desc": "Gdy ponownie otworzysz niedokończone wideo",
  "resume_always": "Kontynuuj",
  "resume_always_d": "Zaczyna od zapisanej pozycji.",
  "resume_ask": "Pytaj za każdym razem",
  "resume_ask_d": "Proponuje wznowienie po ponownym otwarciu zapisanego pliku.",
  "resume_never": "Nigdy",
  "resume_never_d": "Zawsze zaczyna plik od początku.",
  "resume_notice": "Wznowiono na {t}",
  "resume_from_start": "Od początku",
  "skip_label": "Krok przeskoku",
  "skip_desc": "Używany przez przyciski przeskoku i klawisze J / L",
  "quit_label": "Zamknij odtwarzacz",
  "quit_desc": "Gdy skończy się kolejka.",
  "style_label": "Styl sterowania",
  "style_desc": "Wygląd przycisków na pasku odtwarzacza",
  "style_clean": "Czysty",
  "style_clean_d": "Same ikony na wideo",
  "style_bubbly": "Bąbelki",
  "style_bubbly_d": "Miękkie okrągłe przyciski",
  "shortcuts_btn": "Skróty klawiszowe",
  "shortcuts_label": "Skróty",
  "shortcuts_desc": "Klawisze działające przy otwartym wideo",
  "theme_label": "Motyw akcentu",
  "theme_desc": "Kolory akcentu odtwarzacza i ustawień",
  "theme_violet": "Fiolet",
  "theme_violet_d": "Domyślny Ion Prism",
  "theme_orchid": "Orchidea",
  "theme_orchid_d": "",
  "theme_cobalt": "Chaber",
  "theme_cobalt_d": "",
  "version_label": "Wersja",
  "version_desc": "Wczesna wersja alfa",
  "engine_label": "Oparty na mpv i FFmpeg",
  "engine_desc": "Silnik odtwarzania i sondy dołączone do Reyny",
  "licences_btn": "Licencje",
  "whats_new_btn2": "Co nowego",
  "latest_build": "Masz najnowszą wersję alfa.",
  "key_play": "Odtwórz / Wstrzymaj",
  "key_seek_back": "Przeskocz wstecz",
  "key_seek_fwd": "Przeskocz do przodu",
  "key_volume": "Głośność w górę / w dół",
  "key_mute": "Wycisz",
  "key_fs": "Pełny ekran",
  "key_cc": "Napisy wł. / wył.",
  "key_snap": "Zapisz zrzut",
  "key_back": "Wstecz / wyjście z pełnego ekranu",
  "whats_title": "Co nowego",
  "whats_sub": "Reyna 0.1.18",
  "got_it": "Rozumiem",
  "close": "Zamknij",
  "whats1": "Prawdziwe miniatury wideo i dwukolumnowa biblioteka z indeksem od A do Z",
  "whats2": "Kontynuuj oglądanie pamięta miejsce w każdym pliku",
  "whats3": "Silnik mpv ze ścieżkami napisów, ścieżkami dźwiękowymi, prędkością i zrzutami",
  "whats4": "Kolejka odtwarzania z ręcznym zmienianiem kolejności, losowaniem i zapętlaniem",
  "whats5": "Interfejs w języku angielskim, ukraińskim i polskim",
  "snap_failed": "Nie udało się zapisać zrzutu",
  "play_failed": "Nie można odtworzyć tego pliku",
  "no_media": "Nie znaleziono plików wideo ani audio w tym folderze",
  "lib_clear_confirm": "Wyczyścić bibliotekę? Pliki na dysku zostaną nietknięte.",
  "cancel": "Anuluj",
  "remove_library": "Usuń z biblioteki",
  "play": "Odtwórz",
  "tracks_sub": "Napisy",
  "tracks_audio": "Dźwięk",
  "tracks_video": "Wideo",
  "none": "Brak",
  "add_sub_file": "Dodaj plik napisów...",
  "on_video_lang": "Język",
  "track": "Ścieżka",
  "match_folder": "Folder",
  "empty_video": "Brak wideo",
  "empty_music": "Brak muzyki",
  "lang_files": "Język i pliki",
  "lang_applies": "Zmienia się od razu.",
  "open_files_label": "Otwieranie plików",
  "open_files_desc": "Jak otwierać nowy plik?",
  "same_window": "To samo okno",
  "new_window": "Nowe okno",
  "snap_desc": "Gdzie zapisywać zrzuty?",
  "window_tray": "Okno i zasobnik",
  "tray_label": "Zamknij do zasobnika systemowego",
  "tray_desc": "Utrzymuje odtwarzanie w zasobniku; zakończ z ikony zasobnika.",
  "remember_label": "Pamiętaj rozmiar i położenie okna",
  "remember_desc": "Otwiera się ponownie w tym samym rozmiarze i miejscu.",
  "minitop_label": "Trzymaj mały odtwarzacz na wierzchu",
  "minitop_desc": "Mały odtwarzacz pozostaje nad innymi oknami, nawet po przełączeniu aplikacji.",
  "saved_auto": "Zapisano",
  "theme_heading": "Tło",
  "theme_arc": "Liliowy",
  "theme_arc_d": "",
  "theme_ion": "Śliwka",
  "theme_ion_d": "",
  "opacity_heading": "Przezroczystość",
  "op_controls": "Panel sterowania",
  "op_controls_d": "Jak przezroczysty jest panel sterowania.",
  "op_mini": "Mały odtwarzacz",
  "op_mini_d": "Jak przezroczysty jest mały odtwarzacz.",
  "toolbar_label": "Panel sterowania",
  "live_preview": "Podgląd na żywo",
  "preset_label": "Zestaw",
  "preset_default": "Domyślny",
  "preset_minimal": "Minimalny",
  "preset_compact": "Kompaktowy",
  "preset_custom": "Własny",
  "customize_toolbar": "Dostosuj panel",
  "control_style_label": "Styl sterowania",
  "ct_title": "Dostosuj pasek narzędzi",
  "ct_saves_cap": "Zapisuje jako Twój zestaw Własny. Domyślny pozostaje bez zmian.",
  "ct_live_preview": "Podgląd na żywo",
  "ct_ref_width": "Szerokość podglądu 1280 px",
  "ct_left_cluster": "Lewa grupa",
  "ct_center_cluster": "Środek",
  "ct_right_cluster": "Prawa grupa",
  "ct_drag_reorder": "Przeciągnij, aby zmienić kolejność",
  "ct_center_locked": "Środek, zablokowany",
  "ct_locked_every": "Zablokowane w każdym zestawie",
  "ct_available": "Dostępne przyciski",
  "ct_drag_add": "Przeciągnij na grupę, aby dodać",
  "ct_reset_default": "Przywróć domyślne",
  "ct_cancel": "Anuluj",
  "ct_done": "Gotowe",
  "ct_cluster_full": "Ta grupa jest pełna (do 5 przycisków). Najpierw przenieś jeden poza nią.",
  "tb_queue": "Kolejka",
  "tb_tracks": "Ścieżki",
  "tb_volume": "Głośność",
  "tb_speed": "Prędkość",
  "tb_snapshot": "Zrzut",
  "tb_skipback": "Wstecz",
  "tb_skipfwd": "Do przodu",
  "tb_cc": "Napisy",
  "tb_record": "Nagrywanie",
  "kbd_copyframe": "Skopiuj zrzut.",
  "tb_bookmark": "Zakładka",
  "tb_mini_player": "Mały odtwarzacz",
  "tb_pip": "Obraz w obrazie",
  "tb_loop": "Zapętlanie",
  "tb_media_info": "Informacje",
  "tb_more": "Więcej",
  "tb_fullscreen": "Pełny ekran",
  "control_style_desc": "Same ikony lub szronione płytki.",
  "style_clean_d2": "Same białe ikony",
  "style_bubbly_d2": "Szronione okrągłe płytki",
  "shortcuts_open": "Skróty klawiszowe",
  "about_updates": "Aktualizacje",
  "about_uptodate": "Aktualna wersja",
  "about_checked": "Sprawdzono przed chwilą",
  "about_check": "Sprawdź aktualizacje",
  "about_check_desc": "Pobiera i instaluje z GitHub Releases.",
  "about_licences": "Licencje",
  "about_view": "Zobacz licencję",
  "about_third": "Licencje zewnętrzne",
  "about_third_desc": "Komponenty open source dołączone do Reyny.",
  "about_view_licences": "Zobacz licencje",
  "about_nw": "GPL-3.0-or-later · Bez gwarancji.",
  "mini_player": "Mały odtwarzacz",
  "pip": "Obraz w obrazie",
  "restore_window": "Przywróć okno",
  "sub_preview_1": "Las budzi się przed wschodem słońca.",
  "sub_preview_2": "Cisza mówi głośniej, niż się wydaje.",
  "sub_track": "Ścieżka",
  "sub_style": "Styl",
  "sub_preset": "Zestaw",
  "sub_preset_balanced": "Zrównoważony",
  "sub_preset_safe": "Bezpieczny",
  "sub_preset_clean": "Czysty",
  "sub_size": "Rozmiar",
  "sub_font": "Czcionka",
  "sub_colour": "Kolor",
  "sub_opacity": "Przezroczystość",
  "sub_edge": "Krawędź",
  "sub_edge_shadow": "Cień",
  "sub_edge_outline": "Obrys",
  "sub_edge_off": "Wył.",
  "sub_strength": "Grubość",
  "sub_strength_thin": "Cienka",
  "sub_strength_normal": "Zwykła",
  "sub_strength_thick": "Gruba",
  "sub_backplate": "Podkładka",
  "sub_override": "Mój styl zamiast stylu ścieżki",
  "sub_position": "Położenie",
  "sub_anchor": "Zakotwiczenie",
  "sub_anchor_lower": "Dół",
  "sub_anchor_middle": "Środek",
  "sub_anchor_upper": "Góra",
  "sub_height": "Wysokość",
  "sub_sync": "Synchronizacja",
  "sub_delay": "Opóźnienie",
  "sub_reset": "Resetuj",
  "sub_settings": "Ustawienia napisów",
  "sub_external": "Zewnętrzne",
  "sub_locked_image": "Ta ścieżka jest oparta na obrazie. Zachowuje własny wygląd i położenie; synchronizacja czasu nadal działa.",
  "sub_locked_ass": "Ta ścieżka ma własny styl.",
  "on": "Wł.",
  "key_frame": "Klatka wstecz / do przodu",
  "key_position": "Położenie napisów",
  "key_percent": "Skok do procentu",
  "key_shortcuts": "Okno skrótów",
  "play_as_audio": "Odtwórz jako dźwięk",
  "enqueue": "Dodaj do kolejki",
  "queued": "Dodano do kolejki odtwarzania",
  "add_favorite": "Dodaj do ulubionych",
  "add_playlist": "Dodaj do playlisty",
  "add_video_playlist": "Dodaj do playlisty wideo",
  "mark_unseen": "Oznacz jako nieobejrzane",
  "delete_file": "Usuń plik",
  "delete_btn": "Usuń",
  "delete_confirm": "Usunąć ten plik? Zostanie przeniesiony do Kosza.",
  "delete_needs_backend": "Usuwanie plików wymaga polecenia backendu. Nic nie usunięto.",
  "fav_added": "Dodano do ulubionych",
  "fav_removed": "Usunięto z ulubionych",
  "playlist_added": "Dodano do playlisty",
  "video_playlist_added": "Dodano do playlisty wideo",
  "unseen_done": "Oznaczono jako nieobejrzane",
  "resume_continue": "Kontynuuj",
  "esc_dismiss": "aby zamknąć",
  "esc_close": "aby zamknąć",
  "whats_date": "v0.1.18 · 20 grudnia 2026",
  "wn_player": "Odtwarzacz",
  "wn_subtitles": "Ustawienia i okno",
  "wn_settings": "Język i pasek",
  "wn_p1": "Linia spoczynku małego odtwarzacza dolatuje teraz do docka bez znikania, więc nie znika i nie pojawia się ponownie przy szybkim ruchu kursora.",
  "wn_p2": "Dock i linia spoczynku przekazują sobie linię w tym samym punkcie dopiero po zakończeniu płynnego ruchu, więc pasek postępu pozostaje ciągły.",
  "wn_p3": "Szybkie wjazdy i zjazdy kursora nie tworzą już dwóch linii w małym odtwarzaczu.",
  "wn_s1": "Krawędzie i narożniki okna ustawień można teraz swobodnie przeciągać myszą, żeby zmienić jego rozmiar.",
  "wn_s2": "Okno ustawień otwiera się większe, a przycisk maksymalizacji maksymalizuje i przywraca je zamiast włączać pełny ekran.",
  "wn_s3": "Na wszystkich ośmiu krawędziach okna ustawień działają uchwyty zmiany rozmiaru, a uprawnienia pozwalają maksymalizować, przywracać i przeciągać okno.",
  "wn_f1": "Lista języków trzyma aktywne języki u góry: angielski, ukraiński, polski, a potem resztę w dotychczasowej kolejności.",
  "wn_f2": "Grupy paska mają limit pięciu przycisków i nie zachodzą na siebie, a nadmiarowe przyciski wracają do listy dostępnych.",
  "wn_f3": "Ikona Ścieżki pokazuje warstwy, a polskie podpisy napisów są krótsze i mieszczą się w jednej linii.",
  "mi_general": "Ogólne",
  "mi_metadata": "Metadane",
  "mi_codec": "Kodek",
  "mi_statistics": "Statystyki",
  "mi_title": "Tytuł",
  "mi_duration": "Czas trwania",
  "mi_size": "Rozmiar",
  "mi_resolution": "Rozdzielczość",
  "mi_path": "Ścieżka",
  "mi_video": "Wideo",
  "mi_audio": "Dźwięk",
  "mi_subtitles": "Napisy",
  "mi_bitrate": "Przepływność",
  "mi_fps": "FPS",
  "mi_dropped": "Porzucone klatki",
  "mi_hwdec": "Dekodowanie sprzętowe",
  "mi_container": "Kontener",
  "mi_no_metadata": "Nie znaleziono osadzonych metadanych",
  "copy_details": "Kopiuj szczegóły",
  "details_copied": "Skopiowano szczegóły do schowka",
  "kbd_title": "Skróty klawiszowe",
  "kbd_sub": "Skróty odtwarzacza. Wiersz J / L zależy od ustawienia kroku przeskoku.",
  "kbd_left_label": "Odtwarzanie i głośność",
  "kbd_right_label": "Interfejs i nawigacja",
  "kbd_play_pause": "Odtwórz lub wstrzymaj.",
  "kbd_frame": "Przeskocz o jedną klatkę wstecz lub do przodu.",
  "kbd_jl": "Przeskocz wstecz lub do przodu o {n} s.",
  "kbd_seek": "Przeskocz wstecz lub do przodu o 5 sekund.",
  "kbd_volume": "Zwiększ lub zmniejsz głośność o 5%.",
  "kbd_mute": "Wycisz lub włącz dźwięk.",
  "kbd_snapshot": "Zapisz zrzut.",
  "kbd_cc": "Włącz lub wyłącz napisy.",
  "kbd_fs": "Wejdź w pełny ekran lub z niego wyjdź.",
  "kbd_esc": "Wyjdź z pełnego ekranu.",
  "kbd_tracks": "Pokaż lub ukryj ścieżki.",
  "kbd_queue": "Poprzednia / następna pozycja kolejki.",
  "kbd_loop": "Zapętlanie: wł. / wył.",
  "kbd_speed": "Zmniejsz lub zwiększ prędkość odtwarzania.",
  "kbd_percent": "Przejdź od 0 do 90% wideo.",
  "kbd_open": "Otwórz plik.",
  "kbd_shortcuts": "Pokaż skróty klawiszowe.",
  "lic_title": "Licencje",
  "lic_sub": "Reyna korzysta z oprogramowania open source. Teksty licencji i linki do źródeł znajdują się poniżej.",
  "lic_application": "Aplikacja",
  "lic_third": "Komponenty zewnętrzne",
  "lic_view": "Zobacz licencję",
  "lic_source": "Kod źródłowy",
  "lic_back": "Wstecz",
  "lic_app_desc": "Wolne oprogramowanie, bez gwarancji.",
  "lic_mpv_desc": "Silnik odtwarzania.",
  "lic_ffmpeg_desc": "Framework multimedialny do dekodowania formatów audio i wideo.",
  "lic_inter_desc": "Zastępcza czcionka interfejsu.",
  "lic_phosphor_desc": "Zestaw ikon interfejsu.",
  "lic_source_app": "Kod źródłowy Media Player jest dystrybuowany z każdym wydaniem. Dla tej wersji alfa nie opublikowano publicznego repozytorium.",
  "lic_source_mpv": "Kod źródłowy i skrypty budowania dla Windows:",
  "lic_source_ffmpeg": "Kod źródłowy i skrypty budowania dla Windows:",
  "lic_copy_link": "Kopiuj link",
  "lic_link_copied": "Skopiowano link do schowka",
  "copy_frame": "Kopiuj klatkę",
  "save_frame": "Zapisz klatkę",
  "frame_copied": "Skopiowano klatkę do schowka",
  "sub_live_preview": "Podgląd na żywo",
  "sub_reset_done": "Styl zresetowano",
  "undo": "Cofnij",
  "subs_card": "Napisy i podpisy",
  "subs_lang_label": "Język napisów",
  "subs_lang_desc": "Gdy napisy są widoczne i istnieje taka ścieżka.",
  "subs_lang_original": "Oryginalny",
  "subs_lang_any": "Dowolny",
  "subs_auto_label": "Pokazuj napisy automatycznie",
  "subs_auto_desc": "Kiedy napisy włączają się same.",
  "subs_auto_off_d": "Napisy nigdy nie włączają się same.",
  "subs_auto_foreign_d": "Gdy dźwięk jest obcy lub do tłumaczenia obcych kwestii.",
  "subs_auto_always_d": "Zawsze, gdy istnieje ścieżka napisów.",
  "subs_auto_off": "Wył.",
  "subs_auto_foreign": "Tylko obce",
  "subs_auto_always": "Zawsze",
  "subs_sdh_label": "Podpisy SDH",
  "subs_sdh_desc": "Ścieżki SDH opisują też dźwięki i wskazują mówiących.",
  "subs_sdh_standard": "Najpierw standardowe",
  "subs_sdh_prefer": "Preferuj SDH",
  "subs_sdh_only": "Tylko SDH",
  "subs_sidecar_label": "Wczytuj pasujące pliki napisów",
  "subs_sidecar_desc": "Wczytuje pliki Movie.uk.srt z folderu wideo.",
  "subs_series_label": "Pamiętaj wybór dla każdego serialu",
  "subs_series_desc": "Używa ponownie ścieżki napisów wybranej w poprzednim odcinku.",
  "subs_style_label": "Napisy",
  "subs_customize": "Dostosuj",
  "subs_no_file": "Brak otwartego pliku. Otwórz wideo, aby dostosować napisy.",
  "recent_media": "Ostatnie multimedia",
  "clear_all": "Wyczyść wszystko",
  "clear_continue_confirm": "Wyczyścić Kontynuuj oglądanie?",
  "clear_recent_confirm": "Wyczyścić ostatnie pliki?",
  "spotlight": "Skupienie",
  "leave_spotlight": "Opuść skupienie",
  "spotlight_hint": "Skupienie wymaga szerszego okna",
  "up_next": "Następne",
  "lyrics": "Tekst piosenki",
  "tracks_count": "{n} ścieżek",
  "no_lyrics": "Brak tekstu dla tej ścieżki",
  "no_lyrics_h": "Tekst nie jest dostępny dla tej ścieżki.",
  "view_up_next": "Zobacz Następne",
  "nothing_up_next": "Nic nie jest następne",
  "nothing_up_next_h": "Dodaj utwory z biblioteki, aby dalej słuchać.",
  "keep_on_top": "Trzymaj na wierzchu",
  "pause": "Wstrzymaj",
  "remove": "Usuń",
  "skip_back_title": "Wstecz {n} s",
  "skip_fwd_title": "Do przodu {n} s",
  "mpv_disconnected": "Rozłączono silnik mpv",
  "track_external": "zewnętrzna",
  "osd_speed": "Prędkość {v}",
  "osd_volume": "Głośność: {v}%",
  "sec_short": "{n} s",
  "dur_hm": "{h} godz. {m} min",
  "dur_m": "{m} min",
  "now": "Teraz",
  "now_playing": "Teraz odtwarzane",
  "sub_style_locked": "styl zablokowany",
  "sub_colour_white": "Biały",
  "sub_colour_cream": "Kremowy",
  "sub_colour_yellow": "Łagodny żółty",
  "sub_colour_cyan": "Cyjan",
  "sub_colour_green": "Łagodna zieleń",
  "aria_sub_tracks": "Ścieżki napisów",
  "aria_sub_delay": "Opóźnienie napisów",
  "aria_dec_delay": "Zmniejsz opóźnienie",
  "aria_inc_delay": "Zwiększ opóźnienie",
  "aria_audio_tracks": "Ścieżki dźwiękowe",
  "aria_video_tracks": "Ścieżki wideo",
  "aria_library_sections": "Sekcje biblioteki",
  "aria_az": "Od A do Z",
  "aria_audio_player": "Odtwarzacz audio",
  "aria_open_spotlight": "Otwórz widok skupienia",
  "seek": "Przewijanie",
  "aria_playback_controls": "Sterowanie odtwarzaniem",
  "aria_up_next_queue": "Kolejka Następne",
  "aria_supporting_pane": "Panel pomocniczy",
  "aria_close_queue": "Zamknij kolejkę odtwarzania",
  "aria_queue_items": "Elementy kolejki",
  "aria_queue_controls": "Sterowanie kolejką odtwarzania",
  "kbd_to": "do.",
  "about_version": "0.1.18",
  "about_build": "kompilacja 2026.12.20",
  "lic_app_title": "Odtwarzacz multimedialny",
  "lic_ffmpeg_title": "FFmpeg 9.1, kompilacja",
  "lic_ffmpeg_ver": "9.1, kompilacja",
  "lic_copyright_app": "Copyright © 2026 współtwórcy Media Player",
  "lic_copyright_mpv": "Copyright © współtwórcy mpv, MPlayer i mplayer2",
  "lic_copyright_ffmpeg": "Copyright © twórcy FFmpeg",
  "lic_gpl_notice": "Ten program jest wolnym oprogramowaniem: można go redystrybuować i/lub modyfikować na warunkach GNU General Public License opublikowanej przez Free Software Foundation, w wersji 3 lub (według wyboru) dowolnej późniejszej wersji.\n\nTen program jest rozpowszechniany w nadziei, że będzie przydatny, ale BEZ JAKIEJKOLWIEK GWARANCJI; bez nawet dorozumianej gwarancji PRZYDATNOŚCI HANDLOWEJ lub PRZYDATNOŚCI DO OKREŚLONEGO CELU. Szczegóły w GNU General Public License.\n\nPowinieneś otrzymać kopię GNU General Public License wraz z tym programem. Jeśli nie, zobacz <https://www.gnu.org/licenses/>.",
  "lic_text_inter": "Copyright © 2016 The Inter Project Authors\n\nTo oprogramowanie czcionki jest licencjonowane na warunkach SIL Open Font License w wersji 1.1. Licencja jest dostępna wraz z FAQ pod adresem: https://openfontlicense.org\n\nKażdej osobie, która otrzymała kopię oprogramowania czcionki, udziela się bezpłatnego zezwolenia na używanie, studiowanie, kopiowanie, łączenie, osadzanie, modyfikowanie, redystrybucję i sprzedaż zmodyfikowanych oraz niezmodyfikowanych kopii oprogramowania czcionki, z zastrzeżeniem warunków SIL Open Font License 1.1: oprogramowania czcionki nie wolno sprzedawać osobno; notatka o prawach autorskich i niniejsza licencja muszą być dołączone do wszystkich kopii; a zastrzeżona nazwa czcionki \"Inter\" nie może być używana dla zmodyfikowanych wersji.\n\nOPROGRAMOWANIE CZCIONKI JEST DOSTARCZANE \"TAK JAK JEST\", BEZ JAKIEJKOLWIEK GWARANCJI, WYRAŹNEJ LUB DOROZUMIANEJ, W TYM BEZ OGRANICZEŃ DO GWARANCJI PRZYDATNOŚCI HANDLOWEJ, PRZYDATNOŚCI DO OKREŚLONEGO CELU LUB NIEZŁAMANIA PRAW AUTORSKICH, PATENTU, ZNAKU TOWAROWEGO LUB INNYCH PRAW.",
  "lic_text_phosphor": "Copyright (c) 2023 Phosphor Icons\n\nNiniejszym udziela się bezpłatnego zezwolenia każdej osobie, która otrzyma kopię tego oprogramowania i powiązanych plików dokumentacji (\"Oprogramowanie\"), na korzystanie z Oprogramowania bez ograniczeń, w tym bez ograniczeń praw do używania, kopiowania, modyfikowania, łączenia, publikowania, rozpowszechniania, sublicencjonowania i/lub sprzedaży kopii Oprogramowania oraz zezwalania osobom, którym Oprogramowanie jest dostarczane, na czynienie tego samego, pod następującymi warunkami:\n\nPowyższa notatka o prawach autorskich oraz niniejsza notatka o zezwoleniu muszą być zawarte we wszystkich kopiach lub znacznych częściach Oprogramowania.\n\nOPROGRAMOWANIE JEST DOSTARCZANE \"TAK JAK JEST\", BEZ JAKIEJKOLWIEK GWARANCJI, WYRAŹNEJ LUB DOROZUMIANEJ, W TYM BEZ OGRANICZEŃ DO GWARANCJI PRZYDATNOŚCI HANDLOWEJ, PRZYDATNOŚCI DO OKREŚLONEGO CELU I NIEZŁAMANIA PRAW. W ŻADNYM WYPADKU AUTORZY LUB POSIADACZE PRAW AUTORSKICH NIE PONOSZĄ ODPOWIEDZIALNOŚCI ZA JAKIEKOLWIEK ROSZCZENIA, SZKODY LUB INNE ZOBOWIĄZANIA, CZY TO NA PODSTAWIE UMOWY, CZYWU, CZY INNE, POWSTAŁE Z OPROGRAMOWANIA LUB W ZWIĄZKU Z NIM LUB Z KORZYSTANIEM Z OPROGRAMOWANIA LUB INNYMI CZYNNOŚCIAMI Z NIM ZWIĄZANYMI.",
  "empty_text_video": "Upuść wideo tutaj lub otwórz plik, aby zacząć oglądać.",
  "empty_text_music": "Upuść muzykę tutaj lub otwórz plik, aby zacząć słuchać.",
  "exit_fullscreen": "Wyjdź z pełnego ekranu",
  "osd_muted": "Wyciszono",
  "sub_style_desc": "Napisy dla każdego pliku.",
  "ui_scale_heading": "Skala interfejsu",
  "ui_scale_desc": "Rozmiar całego interfejsu. Zmienia się od razu w każdym oknie.",
  "about_checking": "Sprawdzanie aktualizacji...",
  "about_found": "Dostępna jest nowa wersja {v}",
  "about_install": "Zaktualizuj",
  "about_downloading": "Pobieranie...",
  "about_error": "Nie udało się sprawdzić aktualizacji",
  "about_uptodate_title": "Masz aktualną wersję",
  "about_checked_now": "Sprawdzono przed chwilą",
  "about_release_notes": "Co nowego",
  "update_restart": "Reyna uruchomi się ponownie po zainstalowaniu aktualizacji.",
  "update_toast_title": "Dostępna aktualizacja",
  "update_toast_action": "Zaktualizuj",
  "stop": "Zatrzymaj",
  "stopped": "Zatrzymano",
  "original_size": "Oryginalny",
  "close_player": "Zamknij",
  "ct_profile": "Profil",
  "ct_profile_default": "Domyślny",
  "ct_profile_custom": "Mój własny",
  "ct_icon_palette_hint": "Przeciągnij ikonę na grupę, przeciągaj w grupie, aby zmienić kolejność, przeciągnij poza grupę, aby usunąć.",
  "extras_menu": "Narzędzia",
  "extra_url": "Otwórz adres URL",
  "extra_trim": "Przytnij lub wytnij",
  "extra_compress": "Skompresuj wideo",
  "extra_compress_desc": "Zmniejsza rozmiar pliku.",
  "extra_mp3": "Wyodrębnij dźwięk do MP3",
  "extra_transcribe": "Tekst z wideo",
  "extra_display": "Rozmiar i rama",
  "extra_record": "Nagrywanie",
  "extra_mp3_desc": "Ścieżka dźwiękowa jako osobny plik.",
  "extra_transcribe_desc": "Rozpoznaje mowę i zapisuje tekst.",
  "extra_display_desc": "Zmień rozmiar, proporcje lub przytnij krawędzie.",
  "url_title": "Otwórz adres URL",
  "url_desc": "Wklej link do wideo lub strumienia. Linki YouTube są odtwarzane przez yt-dlp, gdy jest dostępny.",
  "url_placeholder": "https://...",
  "url_open": "Otwórz",
  "url_failed": "Nie można otworzyć tego linku",
  "url_opening": "Otwieranie linku...",
  "trim_title": "Przytnij lub wytnij",
  "trim_start": "Początek",
  "trim_end": "Koniec",
  "trim_lossless": "Bez utraty jakości",
  "trim_lossless_desc": "Szybko, bez zmiany jakości.",
  "trim_export": "Zapisz jako",
  "trim_running": "Przycinanie...",
  "trim_done": "Zapisano",
  "compress_title": "Skompresuj wideo",
  "compress_quality": "Jakość",
  "compress_high": "Wysoka",
  "compress_balanced": "Zrównoważona",
  "compress_small": "Mała",
  "compress_fps": "Liczba klatek na sekundę",
  "compress_keep": "Zachowaj oryginał",
  "compress_start": "Rozpocznij kompresję",
  "compress_running": "Kompresowanie...",
  "compress_done": "Zapisano skompresowany plik",
  "mp3_title": "Wyodrębnij dźwięk do MP3",
  "mp3_quality": "Jakość MP3",
  "mp3_320": "320 kbps",
  "mp3_192": "192 kbps",
  "mp3_128": "128 kbps",
  "mp3_start": "Wyodrębnij MP3",
  "mp3_running": "Wyodrębnianie...",
  "mp3_done": "Zapisano MP3",
  "transcribe_title": "Tekst z wideo",
  "transcribe_language": "Język",
  "transcribe_auto": "Rozpoznawaj automatycznie",
  "transcribe_model": "Model",
  "transcribe_model_base": "Base (szybki, pobieranie 141 MB)",
  "transcribe_model_small": "Small (lepszy, pobieranie 465 MB)",
  "transcribe_model_state": "Model pobiera się przy pierwszym użyciu.",
  "transcribe_start": "Rozpoznaj",
  "transcribe_running": "Rozpoznawanie...",
  "transcribe_done": "Zapisano tekst",
  "transcribe_no_engine": "Brak silnika mowy. Pobierz go przy pierwszym użyciu.",
  "display_title": "Rozmiar i rama",
  "display_zoom": "Powiększenie",
  "display_aspect": "Proporcje",
  "display_aspect_auto": "Oryginalne",
  "display_crop": "Przytnij krawędzie",
  "display_crop_auto": "Wył.",
  "display_fit": "Dopasuj okno do wideo",
  "display_deinterlace": "Usuń przeplot",
  "display_3d": "3D",
  "display_3d_off": "Wył.",
  "display_3d_anaglyph": "Czerwony i cyjan",
  "display_wallpaper": "Ustaw bieżącą klatkę jako tapetę",
  "display_reset": "Resetuj widok",
  "record_title": "Nagrywanie",
  "record_desc": "Nagraj odtwarzany strumień do pliku w tle.",
  "record_start": "Rozpocznij nagrywanie",
  "record_stop": "Zatrzymaj nagrywanie",
  "record_running": "Nagrywanie",
  "record_done": "Zapisano nagranie",
  "job_failed": "Zadanie nie powiodło się",
  "job_cancel": "Anuluj zadanie",
  "close_panel": "Zamknij",
  "tool_no_file": "Najpierw otwórz plik",
  "wallpaper_set": "Ustawiono tapetę",
  "record_started": "Rozpoczęto nagrywanie",
  "canceling": "Anulowanie...",
  "lic_ytdlp_desc": "Rozwiązuje linki YouTube i innych stron dla mpv.",
  "lic_whisper_desc": "Rozpoznaje mowę lokalnie.",
  "lic_source_ytdlp": "Kod źródłowy i wydane pliki binarne:",
  "lic_source_whisper": "Kod źródłowy i wydane pliki binarne:",
  "lic_text_whisper": "Niniejszym udziela się bezpłatnego zezwolenia każdej osobie, która otrzyma kopię tego oprogramowania i powiązanych plików dokumentacji, na korzystanie z Oprogramowania bez ograniczeń, w tym bez ograniczeń praw do używania, kopiowania, modyfikowania, łączenia, publikowania, rozpowszechniania, sublicencjonowania i/lub sprzedaży kopii Oprogramowania, pod warunkiem że notatka o prawach autorskich i niniejsza notatka o zezwoleniu są zawarte we wszystkich kopiach. OPROGRAMOWANIE JEST DOSTARCZANE TAK JAK JEST, BEZ JAKIEJKOLWIEK GWARANCJI, WYRAŹNEJ LUB DOROZUMIANEJ.",
  "lic_copyright_ytdlp": "Copyright © współtwórcy yt-dlp",
  "lic_copyright_whisper": "Copyright © współtwórcy ggml-org i whisper.cpp",
  "lic_text_ytdlp": "yt-dlp jest wolnym oprogramowaniem. Jego kod źródłowy jest udostępniany na licencji Unlicense; gotowy plik wykonywalny dla Windows zawiera komponenty GPLv3+ i jest rozpowszechniany na GPLv3+. To oprogramowanie jest dostarczane bez gwarancji; pełny tekst licencji znajduje się w repozytorium projektu.",
  "profile_label": "Profil",
  "profile_desc": "Sterowanie, motyw, napisy i odtwarzanie.",
  "profile_default": "Domyślny",
  "profile_mine": "Mój profil",
  "profile_new": "Nowy",
  "profile_export": "Zapisz",
  "profile_import": "Wczytaj",
  "profile_reset": "Resetuj",
  "profile_delete": "Usuń",
  "profile_name_title": "Nazwa profilu",
  "profile_name_edit": "Zmień nazwę profilu",
  "profile_name_ph": "Na przykład Wieczór",
  "profile_name_desc": "Nazwa jest zapisywana wewnątrz profilu i jego pliku.",
  "profile_name_empty": "Podaj nazwę profilu.",
  "profile_name_reserved": "Ta nazwa jest zarezerwowana.",
  "profile_exists": "Profil o tej nazwie już istnieje.",
  "profile_created": "Zapisano profil",
  "profile_imported": "Zaimportowano profil",
  "profile_exported": "Zapisano profil do pliku",
  "profile_bad_file": "To nie jest profil Reyny",
  "profile_reset_done": "Zresetowano profil",
  "profile_deleted": "Usunięto profil",
  "profile_renamed": "Zmieniono nazwę profilu",
  "profile_reset_confirm": "Zresetować ten profil do domyślnych? Inne profile pozostaną.",
  "profile_delete_confirm": "Usunąć ten profil?",
  "profile_default_protected": "Profil domyślny pozostaje.",
  "theme_mint": "Mięta",
  "theme_mint_d": "Chłodna mięta i akwamaryn",
  "theme_emerald": "Łąka",
  "theme_emerald_d": "Głęboka zieleń łąki i limonka",
  "about_changes_view": "Zobacz zmiany",
  "items_one": "{n} pozycja",
  "items_few": "{n} pozycje",
  "items_many": "{n} pozycji",
  "items_other": "{n} pozycji",
  "tracks_count_one": "{n} utwór",
  "tracks_count_few": "{n} utwory",
  "tracks_count_many": "{n} utworów",
  "tracks_count_other": "{n} utworów"
};

  Object.assign(I18N.en, {
  "extra_compress_desc": "Shrinks the file size.",
  "about_version": "0.1.18",
  "about_build": "build 2026.12.20",
  "whats_sub": "Reyna 0.1.18",
  "whats_date": "v0.1.18 · 20 December 2026",
  "whats5": "English, Ukrainian and Polish interface",
  "wn_player": "Player",
  "wn_subtitles": "Settings and window",
  "wn_settings": "Language and board",
  "wn_p1": "The mini player idle line now stays visible all the way back to the dock, so it no longer disappears and reappears during a quick mouse move.",
  "wn_p2": "The dock seek rail and the idle line swap at the same spot only after the glide finishes, keeping one continuous progress line.",
  "wn_p3": "Quick pointer passes in and out of the mini player keep the same single line without doubling it.",
  "wn_s1": "You can now drag the edges and corners of the Settings window to resize it freely.",
  "wn_s2": "The Settings window opens larger and its maximize button maximizes and restores the window instead of toggling fullscreen.",
  "wn_s3": "Resize handles sit on all eight edges of Settings, and window permissions now allow maximizing, restoring and edge dragging.",
  "wn_f1": "The language picker keeps available languages above the rest: English, Ukrainian, Polish, then the existing order.",
  "wn_f2": "Toolbar groups hold up to five buttons without overlapping, extra buttons return to Available buttons, and Tracks has its own layers icon.",
  "wn_f3": "Polish subtitle labels and helpers stay short so the subtitle picker and descriptions fit cleanly on one line."
});
  Object.assign(I18N.uk, {
  "about_version": "0.1.18",
  "about_build": "збірка 2026.12.20",
  "whats_sub": "Reyna 0.1.18",
  "whats_date": "v0.1.18 · 20 грудня 2026",
  "whats5": "Інтерфейс англійською, українською та польською",
  "wn_player": "Програвач",
  "wn_subtitles": "Налаштування та вікно",
  "wn_settings": "Мова та дошка",
  "wn_p1": "Лінія спокою у малограї лишається видимою до самого доку, а вона перестала щезати та зʼявлятися знову при швидкому русі мишею.",
  "wn_p2": "Доріжка пошуку у доку передає лінію спокою у точці тільки після завершення плавного ходу, і смуга лишається суцільною.",
  "wn_p3": "Швидкі рухи вказівника за межі малограю більше не роздвоюють її надвоє.",
  "wn_s1": "Вікно настроювання можна розтягувати мишею за краї та роги.",
  "wn_s2": "Кнопка зверху розгортає вікно до розміру робочого столу та повертає його у попередню форму, а не вмикає повний екран.",
  "wn_s3": "Ручки зміни розміру є на восьми краях, а права вікна вже дозволяють охайно тягнути їх.",
  "wn_f1": "Активні мови стоять угорі списку: англійська, українська, польська, далі решта у старому порядку.",
  "wn_f2": "Групи дошки мають обмеження до пʼяти кнопок, а зайві повертаються до списку доступних.",
  "wn_f3": "Іконка «Доріжки» показує шари стосом, а польські субтитри лишаються короткими та вміщаються у рядок."
});

  function t(key, vars) {
    const lang = (settings && settings.language) || 'en';
    let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
    if (lang === 'pl' && vars && typeof vars.n === 'number' && Number.isFinite(vars.n)) {
      const form = new Intl.PluralRules('pl').select(vars.n);
      const variant = I18N.pl[key + '_' + form];
      if (variant) s = variant;
    }
    if (vars) for (const k of Object.keys(vars)) s = String(s).replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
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
    if (cmd === 'startup_files' || cmd === 'dialog_open_media') return [];
    if (cmd === 'dialog_open_folder') return null;
    if (cmd === 'mpv_get_status') return { running: false };
    if (cmd === 'media_thumb') return null;
    if (cmd === 'media_probe') return { duration: 0, width: 0, height: 0, videoCodec: '', audioCodec: '', fps: 0, bitrate: 0, size: 0, container: '' };
    if (cmd === 'mpv_get_info') return { data: {} };
    if (cmd === 'mpv_get_tracks') return [];
    return {};
  }

  // ---------------------------------------------------------------- storage
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
  };
  const DEFAULT_SETTINGS = { language: 'en', resume: 'always', skipStep: 10, quitWhenQueueEnds: false, snapshotDir: '', controlStyle: 'clean', theme: 'ion', uiScale: 100, libraryView: 'list', openFiles: 'same', closeToTray: false, rememberWindow: true, keepMiniOnTop: true, controlsOpacity: 100, miniOpacity: 100, spotlightPreferred: false, toolbarPreset: 'default', toolbarHidden: [], toolbarLayout: null, subLang: 'original', subAuto: 'foreign', subSidecar: true };
  let settings = Object.assign({}, DEFAULT_SETTINGS, store.get('reyna.settings', {}));
  function normalizeSettings() {
    if (settings.subLang == null || settings.subLang === '' || settings.subLang === 'any') settings.subLang = 'original';
    if (!settings.subAuto) settings.subAuto = 'foreign';
    if (typeof settings.subSidecar !== 'boolean') settings.subSidecar = true;
    if (settings.resume !== 'always' && settings.resume !== 'never') settings.resume = 'always';
    if (Number(settings.uiScale) !== 50 && ![75, 90, 100, 110, 125, 150].includes(Number(settings.uiScale))) settings.uiScale = 100;
    settings.uiScale = Number(settings.uiScale) || 100;
    if (settings.theme === 'violet') settings.theme = 'ion';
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
    if (!silent && !PREVIEW) { try { emitEvent('profiles-changed', profilesState); } catch {} }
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
    const prevLang = settings.language === 'uk' ? 'uk' : settings.language === 'pl' ? 'pl' : 'en';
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
    const prevLang = settings.language === 'uk' ? 'uk' : settings.language === 'pl' ? 'pl' : 'en';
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
      }
      updateProfileUi();
    } finally { profileApplying = false; }
  }
  function bindProfileSync() {
    try {
      listen('profiles-changed', (evt) => {
        const st = evt && evt.payload;
        if (!st || typeof st !== 'object' || !Array.isArray(st.profiles)) return;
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
    if (!PREVIEW) { try { emitEvent('substyle-changed', { subStyle: copy }); } catch {} }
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
  const saveSettings = () => {
    store.set('reyna.settings', settings);
    syncActiveProfile();
    if (!PREVIEW) {
      try { invoke('save_settings_file', { json: JSON.stringify(settings) }).catch(() => {}); } catch {}
      emitEvent('settings-changed', settings);
    }
  };
  function applyExternalSettings(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
    settings = Object.assign({}, DEFAULT_SETTINGS, settings, raw);
    normalizeSettings();
    store.set('reyna.settings', settings);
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
      if (appWindow && winMode === 'mini') { appWindow.setAlwaysOnTop(!!settings.keepMiniOnTop).catch(() => {}); }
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
  function pushRecent(path) {
    if (!path) return;
    recentList = [path].concat(recentList.filter((p) => p !== path)).slice(0, 24);
    saveRecent();
  }
  function recentItems() {
    const byPath = new Map(library.map((i) => [i.path, i]));
    return recentList.map((p) => byPath.get(p)).filter(Boolean);
  }
  const saveAll = () => { saveSettings(); saveLibrary(); saveResume(); };
  const isRemotePath = (p) => typeof p === 'string' && /^https?:/i.test(p);
  async function pruneMissingFiles() {
    if (PREVIEW) return false;
    const localItems = library.filter((it) => it && typeof it.path === 'string' && !isRemotePath(it.path));
    if (!localItems.length) return false;
    let flags;
    try { flags = await invoke('paths_exist', { paths: localItems.map((it) => it.path) }); } catch { return false; }
    if (!Array.isArray(flags) || flags.length !== localItems.length) return false;
    const missing = new Set();
    localItems.forEach((it, i) => { if (!flags[i]) missing.add(it.path); });
    if (!missing.size) return false;
    library = library.filter((it) => !(it && missing.has(it.path)));
    let changedResume = false;
    Object.keys(resumeMap).forEach((key) => {
      const entry = resumeMap[key];
      const p = entry && entry.path ? entry.path : key;
      if (missing.has(p)) { delete resumeMap[key]; changedResume = true; }
    });
    recentList = recentList.filter((p) => !missing.has(p));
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
    const video = ['mp4','mkv','avi','mov','wmv','webm','m4v','flv','mpg','mpeg','ts','m2ts','mts','3gp','ogv','vob','asf','rmvb','divx'];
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
  const probeDone = new Set();
  const probeQueued = new Set();
  const probeQueue = [];
  let probeRunning = 0;
  const thumbQueue = [];
  let thumbRunning = 0;
  function requestThumb(path) {
    if (thumbCache.has(path) || thumbQueue.includes(path) || PREVIEW) return;
    thumbQueue.push(path);
    pumpThumbs();
  }
  function pumpThumbs() {
    while (thumbRunning < 2 && thumbQueue.length) {
      const path = thumbQueue.shift();
      thumbRunning++;
      invoke('media_thumb', { path }).then((data) => {
        if (data) { thumbCache.set(path, data); applyThumb(path); }
      }).catch(() => {}).finally(() => { thumbRunning--; pumpThumbs(); });
    }
  }
  function applyThumb(path) {
    const data = thumbCache.get(path);
    if (!data) return;
    $$('[data-thumb-path]').forEach((node) => {
      if (node.getAttribute('data-thumb-path') === path && node.tagName === 'IMG') { node.src = data; node.style.display = 'block'; if (node.parentElement) node.parentElement.classList.add('has-thumb'); }
    });
  }
  function requestProbe(item) {
    if (!item || probeDone.has(item.path) || probeQueued.has(item.path) || PREVIEW) return;
    probeQueued.add(item.path);
    probeQueue.push(item.path);
    pumpProbes();
  }
  function pumpProbes() {
    while (probeRunning < 2 && probeQueue.length) {
      const path = probeQueue.shift();
      probeRunning++;
      invoke('media_probe', { path }).then((info) => {
        probeDone.add(path);
        if (!info) return;
        const item = library.find((i) => i.path === path);
        if (!item) return;
        let changed = false;
        if (info.duration && Math.abs((item.duration || 0) - info.duration) > 1) { item.duration = info.duration; changed = true; }
        if (info.width && item.width !== info.width) { item.width = info.width; changed = true; }
        if (info.height && item.height !== info.height) { item.height = info.height; changed = true; }
        if (changed) { saveLibrary(); refreshVisibleDurations(); if (P.file && P.file.path === path) updatePlayerChrome(); }
      }).catch(() => { probeDone.add(path); }).finally(() => {
        probeQueued.delete(path);
        probeRunning--;
        pumpProbes();
      });
    }
  }
  function refreshVisibleDurations() {
    const byPath = new Map(library.map((i) => [i.path, i]));
    $$('[data-dur-path]').forEach((node) => {
      const item = byPath.get(node.getAttribute('data-dur-path'));
      if (!item) return;
      if (node.classList.contains('rdur')) node.textContent = item.duration ? fmtTime(item.duration) : '';
      else node.textContent = itemMeta(item);
    });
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
    const name = rawName || baseName(path);
    const folder = path.replace(/[\\/][^\\/]+$/, '');
    const item = { path, name, kind: kindOf(path), size: 0, folder, duration: 0, width: 0, height: 0, added: Date.now() };
    library.push(item);
    return item;
  }
  function toast(html, ms = 3200) {
    const root = $('#toastRoot');
    const node = el('div', 'toast', html);
    root.appendChild(node);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(() => node.remove(), ms);
    return node;
  }
  let undoToastNode = null, undoTimer = null;
  function showUndoToast(label, onUndo) {
    if (undoToastNode) undoToastNode.remove();
    clearTimeout(undoTimer);
    const node = el('div', 'toast', `<span class="t-label">${esc(label)}</span><button class="t-btn" type="button">${esc(t('undo'))}</button>`);
    const btn = node.querySelector('.t-btn');
    btn.addEventListener('click', () => {
      node.remove();
      if (undoToastNode === node) undoToastNode = null;
      clearTimeout(undoTimer);
      try { onUndo(); } catch {}
    });
    const root = $('#toastRoot');
    root.appendChild(node);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    undoToastNode = node;
    undoTimer = setTimeout(() => { node.remove(); if (undoToastNode === node) undoToastNode = null; }, 5000);
    return node;
  }
  // ---------------------------------------------------------------- views and language
  let currentTab = 'home';
  let currentMode = 'home';
  let libMenuNode = null;

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', settings.theme || 'ion');
  }
  function uiScale() {
    const v = Number(settings.uiScale) || 100;
    return Math.max(50, Math.min(200, v));
  }
  function applyUiScale() {
    try {
      const v = uiScale();
      document.documentElement.style.zoom = v === 100 ? '' : String(v / 100);
      document.documentElement.setAttribute('data-uiscale', String(v));
    } catch {}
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
      invoke('mpv_set_prop', { name, value }).catch(() => {});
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
    const lang = settings.language || 'en';
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach((n) => { n.textContent = t(n.getAttribute('data-i18n')); });
    $$('[data-i18n-title]').forEach((n) => { n.title = t(n.getAttribute('data-i18n-title')); });
    $$('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', t(n.getAttribute('data-i18n-aria'))); });
    $$('[data-i18n-tip]').forEach((n) => { n.setAttribute('data-tip', t(n.getAttribute('data-i18n-tip'))); });
    $$('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.getAttribute('data-i18n-ph')); });
  }
  function setMode(mode) {
    currentMode = mode;
    document.documentElement.setAttribute('data-mode', mode === 'settings' ? 'home' : mode);
    $('#homeView').hidden = mode !== 'home';
    $('#playerView').hidden = mode !== 'player';
    $('#settingsView').hidden = mode !== 'settings';
  }

  // ---------------------------------------------------------------- home render
  function filteredItems() {
    const all = library.slice();
    const list = currentTab === 'video' ? all.filter((i) => i.kind === 'video')
      : currentTab === 'music' ? all.filter((i) => i.kind === 'audio') : all;
    return list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  }
  function continueList() {
    const byPath = new Map(library.map((i) => [i.path, i]));
    return Object.values(resumeMap)
      .filter((r) => byPath.has(r.path) && r.position > 4 && (!r.duration || r.position < r.duration - 10))
      .sort((a, b) => (b.updated || 0) - (a.updated || 0));
  }
  function renderHome() {
    applyStaticI18n();
    $$('#tabs .tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === currentTab));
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
    if (!items.length) {
      libSec.hidden = true;
      empty.hidden = false;
      const h1 = $('#emptyState h1'), p = $('#emptyState p');
      h1.textContent = t(currentTab === 'music' ? 'empty_music' : currentTab === 'video' ? 'empty_video' : 'empty_title');
      p.textContent = t(currentTab === 'music' ? 'empty_text_music' : currentTab === 'video' ? 'empty_text_video' : 'empty_text');
      const emptyWrap = $('#emptyState');
      if (emptyWrap) emptyWrap.dataset.tab = currentTab;
      const emptyUse = emptyWrap && emptyWrap.querySelector('.empty-mark use');
      if (emptyUse) emptyUse.setAttribute('href', currentTab === 'music' ? '#i-volume' : '#i-logo');
    } else {
      libSec.hidden = false;
      empty.hidden = true;
      $('#libraryCount').textContent = items.length === 1 ? t('item', { n: 1 }) : t('items', { n: items.length });
      renderLibrary(items);
    }
    $$('#viewToggle .vt').forEach((b) => b.classList.toggle('is-on', b.dataset.view === (settings.libraryView || 'list')));
  }
  function renderContinue(list) {
    const byPath = new Map(library.map((i) => [i.path, i]));
    const wrap = $('#continueCards');
    wrap.innerHTML = list.map((r) => {
      const item = byPath.get(r.path);
      const thumb = thumbCache.get(r.path);
      const total = r.duration || item.duration || 0;
      const pct = total > 0 ? Math.min(100, Math.max(0, (r.position / total) * 100)) : 0;
      const remaining = total > 0 ? Math.max(1, Math.round((total - r.position) / 60)) : 0;
      const metaParts = [];
      if (remaining) metaParts.push(t('min_left', { n: remaining }));
      const res = resLabel(item);
      if (res) metaParts.push(res);
      if (!thumb) requestThumb(r.path);
      if (!item.duration) requestProbe(item);
      return `<div class="card" data-card-play="${escAttr(r.path)}" role="button" tabindex="0">
        <div class="art"><div class="ph"><svg class="ic"><use href="#i-${item.kind === 'audio' ? 'volume' : 'play'}"/></svg></div><img data-thumb-path="${escAttr(r.path)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}>
          <button class="card-x" data-card-x="${escAttr(r.path)}" title="${escAttr(t('remove'))}"><svg class="ic"><use href="#i-close"/></svg></button>
        </div>
        <div class="cbody">
          <div class="ctitle">${esc(stemOf(item.name))}</div>
          <div class="cmeta">${esc(metaParts.join(' · '))}</div>
          <div class="cprog"><i style="width:${pct.toFixed(1)}%"></i></div>
        </div>
      </div>`;
    }).join('');
  }
  function renderRecent(list) {
    const wrap = $('#recentCards');
    if (!wrap) return;
    wrap.innerHTML = list.map((item) => {
      const thumb = thumbCache.get(item.path);
      if (!thumb) requestThumb(item.path);
      if (!item.duration) requestProbe(item);
      const metaParts = [];
      const folder = item.folder ? baseName(item.folder) : '';
      if (folder) metaParts.push(folder);
      if (item.duration) metaParts.push(fmtDurShort(item.duration));
      return `<div class="card recent-card" data-recent-play="${escAttr(item.path)}" role="button" tabindex="0">
        <div class="art"><div class="ph"><svg class="ic"><use href="#i-${item.kind === 'audio' ? 'volume' : 'play'}"/></svg></div><img data-thumb-path="${escAttr(item.path)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}>
          <button class="card-x" data-recent-x="${escAttr(item.path)}" title="${escAttr(t('remove'))}" aria-label="${escAttr(t('remove'))}"><svg class="ic"><use href="#i-close"/></svg></button>
        </div>
        <div class="cbody">
          <div class="ctitle">${esc(stemOf(item.name))}</div>
          <div class="cmeta">${esc(metaParts.join(' · '))}</div>
        </div>
      </div>`;
    }).join('');
  }
  function rowHtml(item) {
    const thumb = thumbCache.get(item.path);
    if (!thumb) { requestThumb(item.path); }
    if (!item.duration) requestProbe(item);
    return `<div class="row" data-play="${escAttr(item.path)}" role="button" tabindex="0">
      <div class="rthumb"><svg class="ic"><use href="#i-${item.kind === 'audio' ? 'volume' : 'play'}"/></svg><img data-thumb-path="${escAttr(item.path)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}></div>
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
    const idx = $('#azIndex');
    idx.innerHTML = letters.map((letter) => `<button type="button" data-letter="${escAttr(letter)}" title="${escAttr(letter)}">${esc(letter)}</button>`).join('');
    const first = idx.querySelector('button');
    if (first) first.classList.add('is-on');
  }
  function showHomeMenu(path, x, y) {
    closeHomeMenu();
    const item = library.find((i) => i.path === path);
    const fav = !!(item && Array.isArray(settings.favorites) && settings.favorites.includes(path));
    const node = el('div', 'ctx-menu', `
      <button class="menu-item" data-hm="play" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-play"/></svg><span>${esc(t('play'))}</span></button>
      <button class="menu-item" data-hm="play-audio" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-volume"/></svg><span>${esc(t('play_as_audio'))}</span></button>
      <button class="menu-item" data-hm="enqueue" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-queue"/></svg><span>${esc(t('enqueue'))}</span></button>
      <div class="menu-sep"></div>
      <button class="menu-item${fav ? ' is-on' : ''}" data-hm="favorite" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-check"/></svg><span>${esc(t('add_favorite'))}</span><svg class="mi-check"><use href="#i-check"/></svg></button>
      <button class="menu-item" data-hm="playlist" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-list"/></svg><span>${esc(t('add_playlist'))}</span></button>
      <button class="menu-item" data-hm="video-playlist" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-grid"/></svg><span>${esc(t('add_video_playlist'))}</span></button>
      <button class="menu-item" data-hm="unseen" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-refresh"/></svg><span>${esc(t('mark_unseen'))}</span></button>
      <div class="menu-sep"></div>
      <button class="menu-item" data-hm="folder" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-folder-open"/></svg><span>${esc(t('open_containing'))}</span></button>
      <button class="menu-item danger" data-hm="delete" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-trash"/></svg><span>${esc(t('delete_file'))}</span></button>
      <button class="menu-item" data-hm="info" data-path="${escAttr(path)}"><svg class="mi-ic"><use href="#i-info"/></svg><span>${esc(t('media_info'))}</span></button>
    `);
    node.style.position = 'fixed';
    node.style.left = '0px';
    node.style.top = '0px';
    node.style.visibility = 'hidden';
    document.body.appendChild(node);
    const w = node.offsetWidth || 276, h = node.offsetHeight || 430;
    const k = uiK(); const view = layoutView();
    node.style.left = Math.max(8, Math.min(x / k, view.w - w - 8)) + 'px';
    node.style.top = Math.max(8, Math.min(y / k, view.h - h - 8)) + 'px';
    node.style.visibility = '';
    libMenuNode = node;
  }
  function closeHomeMenu() { if (libMenuNode) { libMenuNode.remove(); libMenuNode = null; } }
  function handleHomeMenuAction(a, path) {
    if (!path) return;
    if (a === 'play') { playPath(path); return; }
    if (a === 'play-audio') { playPath(path, undefined, { audioOnly: true }); return; }
    if (a === 'enqueue') {
      const item = library.find((i) => i.path === path) || libItem(path);
      saveLibrary();
      P.queue.push(queueEntry(item));
      renderQueue();
      toast(esc(t('queued')));
      return;
    }
    if (a === 'favorite') {
      if (!Array.isArray(settings.favorites)) settings.favorites = [];
      const i = settings.favorites.indexOf(path);
      if (i >= 0) { settings.favorites.splice(i, 1); toast(esc(t('fav_removed'))); }
      else { settings.favorites.push(path); toast(esc(t('fav_added'))); }
      saveSettings();
      return;
    }
    if (a === 'playlist' || a === 'video-playlist') {
      if (!['default', 'minimal', 'custom'].includes(settings.toolbarPreset)) settings.toolbarPreset = 'default';
    if (!settings.playlists || typeof settings.playlists !== 'object') settings.playlists = {};
      const key = a === 'video-playlist' ? 'video' : 'playlist';
      if (!Array.isArray(settings.playlists[key])) settings.playlists[key] = [];
      if (!settings.playlists[key].includes(path)) settings.playlists[key].push(path);
      saveSettings();
      toast(esc(t(a === 'video-playlist' ? 'video_playlist_added' : 'playlist_added')));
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
      showConfirm(t('delete_confirm'), t('delete_btn'), async () => {
        try {
          await invoke('delete_to_recycle_bin', { path });
          library = library.filter((i) => i.path !== path);
          delete resumeMap[path];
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
  async function handleFiles(paths, opts = {}) {
    const clean = paths.filter((p) => p && !p.startsWith('-'));
    if (!clean.length) return;
    const items = addToLibrary(clean);
    if (opts.play) {
      const all = clean.map((p) => library.find((i) => i.path === p)).filter(Boolean);
      if (!all.length) return;
      P.queue = all.map(queueEntry);
      P.qIndex = 0;
      renderQueue();
      await playQueueIndex(0);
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
    if (await openInNewWindowIfNeeded(clean)) return;
    await handleFiles(clean, { play: true });
  }
  async function openFileDialog() {
    try {
      const files = await invoke('dialog_open_media');
      if (files && files.length) {
        if (await openInNewWindowIfNeeded(files)) return;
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
    active: false, file: null, paused: true, time: 0, duration: 0, volume: 100, muted: false,
    speed: 1, tracks: [], sid: null, aid: null, vid: null,
    queue: [], qIndex: -1, loop: 'off', shuffle: false, loading: false, ended: false, qSearch: '', qSortDir: 'asc', dropAfter: false,
    idleTimer: null, lastSave: 0, saveTimer: null, dragSrc: -1, dropTarget: -1, isFs: false,
    view: null, videoW: 0, videoH: 0, recording: null, seeking: false, seekHoldUntil: 0,
  };
  let audioOnlyPath = null;
  function queueEntry(item) {
    return { path: item.path, name: item.name, kind: item.kind || kindOf(item.path), duration: item.duration || 0, size: item.size || 0 };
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
      selected: !!t.selected, external: !!t.external, default: !!t.default, forced: !!t.forced,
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
    return map[ch] || (ch + ' ch');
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
    const r = resumeMap[item.path];
    if (!r) return null;
    const dur = r.duration || item.duration || 0;
    if (r.position <= 5) return null;
    if (dur > 0 && r.position >= dur - 10) return null;
    return r;
  }
  async function playItem(item, explicitStart) {
    if (!item) return;
    if (item.isUrl || /^https?:/i.test(item.path || '')) { await doPlay(item, 0); return; }
    const saved = resumeSavedFor(item);
    if (explicitStart !== undefined) { await doPlay(item, explicitStart); return; }
    if (settings.resume === 'never' || !saved) { await doPlay(item, 0); return; }
    await doPlay(item, saved.position);
    showResumeNotice(saved.position);
  }
  async function doPlay(item, startAt) {
    if (currentMode !== 'player') enterPlayer();
    P.file = item;
    pushRecent(item.path);
    P.ended = false;
    P.loading = true;
    const isRemote = /^https?:/i.test(item.path || '');
    P.time = startAt || 0;
    P.duration = item.duration || 0;
    P.tracks = [];
    P.sid = null; P.aid = null; P.vid = null;
    P.speed = 1;
    P.view = null; P.videoW = 0; P.videoH = 0;
    subStyle.delay = 0;
    const spinner = $('#pSpinner'); if (spinner) spinner.hidden = !isRemote;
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
      await invoke('mpv_load', { file: item.path, start: startAt && startAt > 4 ? startAt : null, paused: false });
      await invoke('mpv_set_speed', { speed: P.speed || 1 });
      applySubStyle();
      applyDisplayView();
    } catch (e) {
      P.loading = false;
      const spinner = $('#pSpinner'); if (spinner) spinner.hidden = true;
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
    if (!$('#queuePanel').hidden) renderQueue();
    await playItem(item, explicitStart);
  }
  function playFromList(items, index) {
    audioOnlyPath = null;
    P.queue = items.map(queueEntry);
    P.qIndex = index;
    renderQueue();
    playQueueIndex(index);
  }
  function playPath(path, explicitStart, opts) {
    const item = library.find((i) => i.path === path) || libItem(path);
    audioOnlyPath = opts && opts.audioOnly ? path : null;
    if (P.queue.length === 0 || !P.queue.some((q) => q.path === path)) {
      P.queue = [queueEntry(item)];
      P.qIndex = 0;
    } else {
      P.qIndex = P.queue.findIndex((q) => q.path === path);
    }
    renderQueue();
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
  }
  let winMode = 'normal';
  let savedNormalBounds = null;
  let customWindowSize = false;
  const WIN_MIN_W = 960, WIN_MIN_H = 600;
  function validNormalBounds(b) {
    return !!(b && Number.isFinite(b.w) && Number.isFinite(b.h) && b.w >= WIN_MIN_W && b.h >= WIN_MIN_H);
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
    if (!appWindow || !tauri || !tauri.window) return;
    try {
      if (tauri.window.LogicalSize && appWindow.setMinSize) await appWindow.setMinSize(new tauri.window.LogicalSize(w, h));
    } catch {}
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
    await setWindowMinSize(WIN_MIN_W, WIN_MIN_H);
    if (validNormalBounds(savedNormalBounds)) { await setPhysicalWindowBounds(savedNormalBounds); return; }
    const stored = store.get('reyna.window', null);
    if (validNormalBounds(stored)) { await setPhysicalWindowBounds(stored); return; }
    await setLogicalWindowSize(1280, 800);
    try { if (typeof appWindow.center === 'function') await appWindow.center(); } catch {}
  }
  async function enterMiniPlayer() {
    if (!P.active || !P.file) return;
    if (winMode !== 'normal') await restoreWindowMode();
    const cur = await readWindowBounds();
    if (validNormalBounds(cur)) savedNormalBounds = cur;
    customWindowSize = false;
    winMode = 'mini';
    $('#playerView').classList.add('mini-mode');
    const mini = $('#miniUi');
    if (mini) mini.hidden = false;
    closePopovers();
    renderMiniUi();
    await setWindowMinSize(360, 230);
    await setLogicalWindowSize(520, 320);
    try { if (appWindow && settings.keepMiniOnTop) await appWindow.setAlwaysOnTop(true); } catch {}
    if (appWindow) { try { if (appWindow.setSize) await appWindow.setSize(new tauri.window.LogicalSize(520, 320)); } catch {} }
    try { await invoke('set_main_backdrop', { enabled: false }); } catch {}
    requestAnimationFrame(updateMiniIdleGeometry);
  }
  async function restoreWindowMode(fromEvent) {
    if (winMode === 'normal') return;
    const prev = winMode;
    winMode = 'normal';
    const pv = $('#playerView');
    if (pv) pv.classList.remove('mini-mode');
    const mini = $('#miniUi');
    if (mini) mini.hidden = true;
    try { if (appWindow) await appWindow.setAlwaysOnTop(false); } catch {}
    customWindowSize = false;
    if (prev === 'mini') {
      try { await invoke('set_main_backdrop', { enabled: true }); } catch {}
      await setWindowMinSize(WIN_MIN_W, WIN_MIN_H);
      if (validNormalBounds(savedNormalBounds)) await setPhysicalWindowBounds(savedNormalBounds);
      else await resetWindowToNormalBounds();
      wakeUi();
    }
    applyAudioLayout();
  }
  function leavePlayer() {
    dismissResumeNotice();
    saveProgress(true);
    if (winMode === 'normal') {
      setWindowMinSize(WIN_MIN_W, WIN_MIN_H);
      if (customWindowSize) { customWindowSize = false; resetWindowToNormalBounds(); }
    }
    if (P.active) invoke('mpv_stop').catch(() => {});
    clearTimeout(P.idleTimer);
    if (winMode !== 'normal') restoreWindowMode();
    if (P.isFs) toggleFullscreen(false);
    P.active = false;
    P.paused = true;
    P.file = null;
    setMode('home');
    document.title = 'Reyna';
    renderHome();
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
    if (ext) parts.push(ext.toUpperCase());
    $('#pMeta').textContent = parts.join(' · ');
    const isAudio = P.file.kind === 'audio' || audioOnlyPath === P.file.path;
    $('#playerView').classList.toggle('audio-mode', isAudio);
    const ao = $('#audioOnly');
    if (ao) ao.hidden = !isAudio;
    if (isAudio) renderAudioOnly();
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
    $('#playerView').classList.toggle('style-bubbly', settings.controlStyle === 'bubbly');
  }

  // ---------------------------------------------------------------- mpv events
  function setupMpvEvents() {
    listen('mpv-event', (evt) => {
      const p = (evt && evt.payload) || {};
      if (p.event === 'property-change') handleProp(p.name, p.data);
      else if (p.event === 'file-loaded') onFileLoaded();
      else if (p.event === 'end-file' && p.reason === 'eof') onEndFile();
      else if (p.event === 'end-file' && p.reason === 'error') {
        P.loading = false;
        const spinner = document.getElementById('pSpinner');
        if (spinner) spinner.hidden = true;
        toast(esc(t('play_failed')));
      }
    }).catch(() => {});
    listen('mpv-disconnected', () => { toast(esc(t('mpv_disconnected'))); }).catch(() => {});
  }
  function handleProp(name, data) {
    switch (name) {
      case 'pause':
        P.paused = !!data;
        updatePlayIcon();
        if (P.paused) { clearTimeout(P.idleTimer); $('#playerView').classList.remove('ui-idle'); saveProgress(true); }
        else scheduleIdle();
        break;
      case 'time-pos':
        if (typeof data === 'number' && isFinite(data)) {
          if (P.seeking || Date.now() < (P.seekHoldUntil || 0)) break;
          P.time = data; P.ended = false;
          updateTimes(); updateSeek(); maybeSaveProgress();
        }
        break;
      case 'duration':
        if (typeof data === 'number' && isFinite(data) && data > 0) {
          P.duration = data;
          if (P.file && (!P.file.duration || Math.abs(P.file.duration - data) > 1)) { P.file.duration = data; saveLibrary(); }
          if (P.qIndex >= 0 && P.queue[P.qIndex]) P.queue[P.qIndex].duration = data;
          updateTimes(); updateSeek(); updatePlayerChrome();
        }
        break;
      case 'volume': if (typeof data === 'number') { P.volume = data; updateVolumeUI(); } break;
      case 'mute': P.muted = !!data; updateVolumeUI(); break;
      case 'speed': if (typeof data === 'number') { P.speed = data; updateSpeedUI(); } break;
      case 'sid': P.sid = normTrackId(data); updateCC(); syncSubDelayForCurrent(); break;
      case 'aid': P.aid = normTrackId(data); break;
      case 'vid': P.vid = normTrackId(data); break;
      case 'track-list':
        P.tracks = normalizeTracks(data);
        const selSub = P.tracks.find((tr) => tr.type === 'sub' && tr.selected);
        if (selSub) P.sid = selSub.id;
        updateCC();
        syncSubDelayForCurrent();
        if (!$('#tracksPop').hidden) renderTracksPop();
        break;
      case 'current-tracks/sub': { const prevSid = P.sid; P.sid = data && data.id ? data.id : null; updateCC(); if (prevSid !== P.sid) syncSubDelayForCurrent(); break; }
      case 'paused-for-cache': $('#pSpinner').hidden = !data; break;
      default: break;
    }
  }
  async function onFileLoaded() {
    P.loading = false;
    $('#pSpinner').hidden = true;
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
          if (P.file.isUrl && P.file.kind !== 'audio' && typeof info['media-title'] === 'string' && info['media-title'].trim()) {
            P.file.name = info['media-title'].trim().slice(0, 120) + '.url';
          }
          const dw = info.dwidth, dh = info.dheight;
          if (dw && dh) { P.videoW = dw; P.videoH = dh; }
          if (dw && dh && (!P.file.width || !P.file.height) && P.file.kind !== 'audio') { P.file.width = dw; P.file.height = dh; saveLibrary(); }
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
  }
  function onEndFile() {
    if (!P.file) return;
    P.ended = true;
    P.paused = true;
    updatePlayIcon();
    if (P.file) { delete resumeMap[P.file.path]; saveResume(); }
    if (P.loop === 'one') { doPlay(P.file, 0); return; }
    let next = P.qIndex + 1;
    if (next >= P.queue.length) {
      if (P.loop === 'all' && P.queue.length > 1) next = 0;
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
  function maybeSaveProgress() {
    const now = Date.now();
    if (now - P.lastSave < 1000) return;
    saveProgress(false);
  }
  function saveProgress(force) {
    if (!P.file || !P.duration || P.duration <= 0) return;
    if (force ? false : !(P.time > 5)) return;
    if (P.time <= 5) return;
    if (P.time >= P.duration - 12) return;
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
  function osd(text) {
    const node = $('#pOsd');
    node.textContent = text;
    node.hidden = false;
    clearTimeout(osdTimer);
    osdTimer = setTimeout(() => { node.hidden = true; }, 1200);
  }
  function anyOverlayOpen() {
    return !$('#queuePanel').hidden || !$('#tracksPop').hidden || !$('#speedMenu').hidden || !$('#ccMenu').hidden || !$('#moreMenu').hidden || !$('#ctxMenu').hidden || !$('#qItemMenu').hidden || !$('#snapMenu').hidden || $('#modalRoot').children.length > 0;
  }
  function wakeUi() {
    const pv = $('#playerView');
    pv.classList.remove('ui-idle');
    clearTimeout(P.idleTimer);
    if (!P.active) return;
    if (P.paused || anyOverlayOpen()) return;
    P.idleTimer = setTimeout(() => { if (P.active && !P.paused && !anyOverlayOpen()) pv.classList.add('ui-idle'); }, 650);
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
    ['tracksPop', 'speedMenu', 'ccMenu', 'moreMenu', 'ctxMenu', 'qItemMenu', 'snapMenu'].forEach((id) => {
      if (id !== exceptId) { const n = document.getElementById(id); if (n) closePopoverNode(n, id === 'ctxMenu' || id === 'qItemMenu' || id === 'snapMenu' || id === 'moreMenu' || id === 'speedMenu'); }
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
    let left = ar.right - w;
    if (left < 10) left = 10;
    if (left + w > view.w - 10) left = Math.max(10, view.w - w - 10);
    let top = ar.top - h - 12;
    if (top < 10) top = Math.min(ar.bottom + 10, view.h - h - 10);
    if (top + h > view.h - 10) top = Math.max(10, view.h - h - 10);
    node.style.left = Math.max(10, left) + 'px';
    node.style.top = Math.max(10, top) + 'px';
  }
  function repositionOpenPopovers() {
    ['tracksPop', 'speedMenu', 'ccMenu', 'moreMenu', 'snapMenu'].forEach((id) => {
      const node = document.getElementById(id);
      if (!node || node.hidden) return;
      if (id === 'tracksPop') return;
      const anchor = node._anchor || (node.dataset.anchorId ? document.getElementById(node.dataset.anchorId) : null);
      if (anchor && anchor.isConnected) placePop(node, anchor);
    });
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
  function renderCCMenu() {
    const subs = P.tracks.filter((tr) => tr.type === 'sub');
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
      return `<button class="sp-track ${on ? 'is-sel' : ''}" data-act="cc-pick" data-id="${tr.id}"><span class="sp-radio"></span><span class="sp-tname">${esc(trackLabel('sub', tr, i))}</span><span class="sp-tmeta">${esc(meta + metaLock)}</span>${on ? '<svg class="ic sp-tcheck" aria-hidden="true"><use href="#i-check"/></svg>' : ''}</button>`;
    }).join('');
    const html = `<div class="sp-wrap">
      <header class="sp-head"><div class="sp-title">${esc(t('subtitles'))}</div><button class="sp-x" data-act="cc-close" aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="sp-scroll">
        <section class="sp-sec"><h3>${esc(t('sub_track'))}</h3><div class="sp-tracks">
          <button class="sp-track ${!ccOn() ? 'is-sel' : ''}" data-act="cc-off"><span class="sp-radio"></span><span class="sp-tname">${esc(t('off'))}</span>${!ccOn() ? '<svg class="ic sp-tcheck" aria-hidden="true"><use href="#i-check"/></svg>' : ''}</button>
          ${tracksHtml}
          <button class="sp-load" data-act="cc-add"><span class="sp-plus">+</span><span>${esc(t('load_subtitle'))}...</span></button>
        </div>${(isImage || isAss) ? `<div class="sp-note">${esc(t(isImage ? 'sub_locked_image' : 'sub_locked_ass'))}</div>` : ''}</section>
      </div>
      <footer class="sp-foot"><button class="sp-fbtn primary" data-act="cc-style">${esc(t('subs_customize'))}</button></footer>
    </div>`;
    const menu = $('#ccMenu');
    menu.classList.add('cc-compact');
    menu.innerHTML = html;
    initSegIndicators(menu);
  }
    function renderTracksPop() {
    const subList = P.tracks.filter((tr) => tr.type === 'sub');
    const audioList = P.tracks.filter((tr) => tr.type === 'audio');
    const videoList = P.tracks.filter((tr) => tr.type === 'video');
    const fname = P.file ? P.file.name : '';
    const subOff = !ccOn();
    const selAudioId = P.aid !== null && P.aid !== undefined ? P.aid : ((audioList.find((tr) => tr.selected) || {}).id ?? null);
    const selVideoId = P.vid !== null && P.vid !== undefined ? P.vid : ((videoList.find((tr) => tr.selected) || {}).id ?? null);
    const row = (kind, id, primary, secondary, on) => `<button class="trow${on ? ' sel' : ''}" type="button" role="radio" aria-checked="${on ? 'true' : 'false'}" data-act="track" data-kind="${kind}" data-id="${id}"><div class="tx"><div class="p">${esc(primary)}</div><div class="s">${esc(secondary)}</div></div><span class="ck" aria-hidden="true"><svg class="ic"><use href="#i-check"/></svg></span></button>`;
    const subRows = [row('sub', 'no', t('off'), t('subtitles_hidden'), subOff)]
      .concat(subList.map((tr, i) => row('sub', tr.id, trackName('sub', tr, i), trackMeta('sub', tr), ccOn() && (P.sid === tr.id || (!P.sid && tr.selected)))));
    const audioRows = audioList.length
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
          <div class="col-head"><span class="lbl">${esc(t('tracks_audio'))}</span><span class="tcount">${audioList.length}</span></div>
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
  function showContextMenu(x, y) {
    closePopovers('ctxMenu');
    const node = $('#ctxMenu');
    const k = uiK();
    const view = layoutView();
    const loopOn = P.loop !== 'off';
    const pausedNow = P.paused || P.ended;
    const mi = (icon, label, act, cls = '', key = '', disabled = false) => `<button class="menu-item${disabled ? ' is-disabled' : ''}" data-act="${act}" ${disabled ? 'disabled' : ''}><svg class="mi-ic${cls ? ' ' + cls : ''}"><use href="#${icon}"/></svg><span>${esc(label)}</span>${key ? `<span class="mi-key">${esc(key)}</span>` : ''}</button>`;
    node.innerHTML = `
      ${mi(pausedNow ? 'i-play' : 'i-pause', pausedNow ? t('play') : t('pause'), 'ctx-play', '', 'Space')}
      ${mi('i-prev', t('previous'), 'ctx-prev', '', 'Shift + P', !canStepQueue(-1))}
      ${mi('i-next', t('next'), 'ctx-next', '', 'Shift + N', !canStepQueue(1))}
      <div class="menu-sep"></div>
      ${mi('i-record', P.recording ? t('record_stop') : t('record_start'), 'ctx-record', 'rec')}
      ${mi(P.isFs ? 'i-fs-exit' : 'i-fullscreen', P.isFs ? t('restore_window') : t('fullscreen'), 'ctx-fs', '', 'F')}
      <div class="menu-sep"></div>
      ${mi('i-volume', t('tracks'), 'ctx-tracks', '', 'T')}
      ${mi('i-cc', t('subtitles'), 'ctx-cc', '', 'C')}
      ${mi('i-spot-in', t('original_size'), 'ctx-orig')}
      ${mi('i-sliders', t('extras_menu'), 'ctx-tools')}
      ${mi('i-gear', t('settings'), 'ctx-settings')}
      <div class="menu-sep"></div>
      <button class="menu-item" data-act="ctx-loop-toggle"><svg class="mi-ic"><use href="#i-loop"/></svg><span>${esc(t('loop'))}</span><span class="mi-key">R</span>${loopOn ? '<svg class="mi-check"><use href="#i-check"/></svg>' : ''}</button>
      ${mi('i-copy', t('copy_frame'), 'ctx-copy', '', 'Ctrl + C')}
      ${mi('i-camera', t('save_frame'), 'ctx-snap', '', 'Ctrl + S')}
      <div class="menu-sep"></div>
      ${mi('i-mini', t('mini_player'), 'ctx-mini')}
      ${mi('i-info', t('media_info'), 'ctx-info')}
      <div class="menu-sep"></div>
      ${mi('i-open-file', t('open_file'), 'ctx-open', '', 'Ctrl + O')}
      ${mi('i-close', t('close_player'), 'ctx-leave', '', 'Esc')}`;
    node.hidden = false;
    const w = node.offsetWidth, h = node.offsetHeight;
    node.style.left = Math.max(8, Math.min(x / k, view.w - w - 8)) + 'px';
    node.style.top = Math.max(8, Math.min(y / k - Math.min(h, 80), view.h - h - 8)) + 'px';
    if (parseFloat(node.style.top) < 8) node.style.top = '8px';
    wakeUi();
  }
  function stopPlayback() {
    if (!P.file) return;
    invoke('mpv_stop').catch(() => {});
    P.paused = true; P.ended = true; P.time = 0;
    updatePlayIcon(); updateTimes(); updateSeek();
    osd(t('stopped'));
    wakeUi();
  }
  function togglePlay() {
    if (!P.file) return;
    if (P.ended) { doPlay(P.file, 0); return; }
    P.paused = !P.paused;
    updatePlayIcon();
    invoke('mpv_toggle_pause').catch(() => {});
    wakeUi();
  }
  function skipBy(sec) {
    if (!P.file || !P.duration) return;
    const target = Math.max(0, Math.min(P.duration - 0.2, P.time + sec));
    P.time = target;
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
  function toggleMuted() {
    P.muted = !P.muted;
    updateVolumeUI();
    invoke('mpv_set_mute', { mute: P.muted }).catch(() => {});
    osd(P.muted ? t('osd_muted') : t('osd_volume', { v: Math.round(P.volume) }));
  }
  function setTrack(kind, track) {
    const val = (track === 'no' || track === null || track === undefined || track === 'off') ? 'no' : track;
    if (kind === 'sub') { P.sid = val === 'no' ? null : val; updateCC(); }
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
        await invoke('mpv_add_subtitle', { path: files[0] });
        osd(t('add_subtitle'));
        setTimeout(refreshTracks, 450);
      }
    } catch (e) { toast(esc(String(e))); }
  }
  async function copyFrame() {
    if (!P.file) return;
    try {
      const out = await invoke('mpv_snapshot', { dir: settings.snapshotDir, stem: stemOf(P.file.name) });
      if (out) {
        await invoke('copy_image_to_clipboard', { path: out });
        osd(t('frame_copied'));
      }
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
    btn.addEventListener('click', () => { invoke('open_in_explorer', { path: target }).then(() => node.remove()).catch((err) => { toast(esc(String(err))); }); });
    const root = $('#toastRoot');
    root.appendChild(node);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(() => node.remove(), 5600);
  }
  function showSnapshotToast(path) { showSavedFileToast(t('snapshot_saved'), path); }
  async function showMediaInfo(sourceItem) {
    const target = sourceItem || P.file;
    let info = {}, probe = {};
    if (!sourceItem) { try { info = await invoke('mpv_get_info') || {}; } catch {} }
    try { if (target) probe = await invoke('media_probe', { path: target.path }) || {}; } catch {}
    const unk = t('unknown');
    const dur = info.duration || probe.duration || (target && target.duration) || 0;
    const w = info.dwidth || probe.width || (target && target.width) || 0;
    const h = info.dheight || probe.height || (target && target.height) || 0;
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
    infoCopyText = [fileName, '', copyLines.join('\n').trim()].join('\n').trim();
    const html = `<section class="mi-dlg" role="dialog" aria-modal="true" aria-labelledby="miTitle">
      <header class="mi-head">
        <div class="mi-icon"><svg class="ic"><use href="#i-info"/></svg></div>
        <div class="mi-title"><h1 id="miTitle">${esc(t('media_info'))}</h1><div class="mi-file" title="${escAttr(target ? target.path : '')}">${esc(fileName)}</div></div>
        <button class="mi-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button>
      </header>
      <nav class="mi-tabs" role="tablist" aria-label="${escAttr(t('media_info'))}">
        ${tabs.map(([id, key], i) => `<button type="button" class="mi-tab ${i === 0 ? 'active' : ''}" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" data-mi-tab="${id}">${esc(t(key))}</button>`).join('')}
      </nav>
      <div class="mi-content">
        ${tabs.map(([id, key, body], i) => `<div class="mi-tabpanel" data-mi-panel="${id}" ${i === 0 ? '' : 'hidden'}>${body}</div>`).join('')}
      </div>
      <footer class="mi-foot"><span class="mi-esc"><kbd>Esc</kbd><span>${esc(t('esc_close'))}</span></span><button type="button" class="mi-copy" data-copy-details><svg class="ic"><use href="#i-copy"/></svg>${esc(t('copy_details'))}</button></footer>
    </section>`;
    openModal(html, 'info');
  }  // ---------------------------------------------------------------- queue
  function fmtDurationLong(sec) {
    sec = Math.round(sec || 0);
    if (sec < 60) return t('sec_short', { n: sec });
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h > 0 ? t('dur_hm', { h, m }) : t('dur_m', { m });
  }
  function renderQueue() {
    const wrap = $('#qList');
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
    if (!q.length) {
      wrap.innerHTML = `<div class="q-empty">${esc(t('queue_empty'))}</div>`;
    } else if (!rows.length) {
      wrap.innerHTML = `<div class="q-empty">${esc(t('queue_no_match'))}</div>`;
    } else {
      wrap.innerHTML = rows.map(({ entry, i }) => {
        const item = library.find((x) => x.path === entry.path);
        const thumb = thumbCache.get(entry.path);
        if (!thumb) requestThumb(entry.path);
        const dur = entry.duration || (item && item.duration) || 0;
        const active = i === P.qIndex;
        return `<div class="qrow ${active ? 'is-active' : ''} ${i === P.dragSrc ? 'is-drag-src' : ''} ${i === P.dropTarget ? 'is-drop-target' + (P.dropAfter ? ' is-drop-after' : '') : ''}" role="option" aria-selected="${active ? 'true' : 'false'}"${active ? ' aria-current="true"' : ''} data-qi="${i}" draggable="true">
          <span class="bar" aria-hidden="true"></span>
          <span class="grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>
          <span class="qthumb"><svg class="ic"><use href="#i-${entry.kind === 'audio' ? 'volume' : 'play'}"/></svg><img data-thumb-path="${escAttr(entry.path)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}></span>
          <span class="qname"><span class="qtitle">${esc(stemOf(entry.name))}</span>${active ? '<span class="now">' + esc(t('now')) + '</span>' : ''}</span>
          <span class="qdur">${dur ? fmtTime(dur) : ''}</span>
          <button class="qmore" type="button" draggable="false" data-qmore="${i}" aria-label="${escAttr(t('more'))}"><svg class="ic"><use href="#i-more"/></svg></button>
        </div>`;
      }).join('');
    }
    let total = 0;
    for (const e of q) total += e.duration || 0;
    const n = q.length;
    const countTxt = n === 1 ? t('item', { n: 1 }) : t('items', { n });
    $('#qSub').textContent = n ? countTxt + (total ? ', ' + fmtDurationLong(total) : '') : '';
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
    const sortBtn = $('#qSort');
    if (sortBtn) { sortBtn.setAttribute('aria-label', t('sort_queue')); sortBtn.title = t('sort_queue'); }
    const clearBtn = $('#qClear');
    if (clearBtn) { clearBtn.setAttribute('aria-label', t('clear_queue')); clearBtn.title = t('clear_queue'); }
    const shufBtn = $('#qShuffle');
    if (shufBtn) { shufBtn.setAttribute('aria-label', t('shuffle')); shufBtn.title = t('shuffle'); }
    $$('.qrow', wrap).forEach((node) => {
      const idx = parseInt(node.dataset.qi, 10);
      node.addEventListener('click', (e) => {
        const moreBtn = e.target.closest('[data-qmore]');
        if (moreBtn) { e.stopPropagation(); openQueueItemMenu(parseInt(moreBtn.dataset.qmore, 10), moreBtn); return; }
        closeQueueItemMenu();
        playQueueIndex(idx);
      });
      node.addEventListener('dragstart', (e) => {
        if (e.target.closest('[data-qmore]')) { e.preventDefault(); return; }
        closeQueueItemMenu();
        P.dragSrc = idx; P.dropTarget = -1; P.dropAfter = false;
        if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(idx)); }
        requestAnimationFrame(() => node.classList.add('is-drag-src'));
      });
      node.addEventListener('dragover', (e) => {
        if (P.dragSrc < 0) return;
        e.preventDefault();
        if (P.dragSrc === idx) return;
        const rect = node.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        if (P.dropTarget !== idx || P.dropAfter !== after) {
          P.dropTarget = idx; P.dropAfter = after;
          $$('.qrow', wrap).forEach((n2) => {
            const on = parseInt(n2.dataset.qi, 10) === idx;
            n2.classList.toggle('is-drop-target', on);
            n2.classList.toggle('is-drop-after', on && after);
          });
        }
      });
      node.addEventListener('drop', (e) => {
        e.preventDefault();
        const from = P.dragSrc, to = idx, after = P.dropAfter;
        P.dragSrc = -1; P.dropTarget = -1; P.dropAfter = false;
        if (from >= 0 && from !== to) reorderQueue(from, to, after);
        else renderQueue();
      });
      node.addEventListener('dragend', () => {
        P.dragSrc = -1; P.dropTarget = -1; P.dropAfter = false;
        $$('.qrow', wrap).forEach((n2) => n2.classList.remove('is-drag-src', 'is-drop-target', 'is-drop-after'));
      });
    });
    if (isAudioMode()) renderAudioOnly();
    updatePrevNextState();
  }
  function openQueueItemMenu(idx, anchor) {
    const node = $('#qItemMenu');
    if (!node) return;
    if (!node.hidden && node.dataset.idx === String(idx)) { node.hidden = true; return; }
    node.dataset.idx = String(idx);
    node.innerHTML = `
      <button class="menu-item" type="button" data-act="qmenu-play" data-idx="${idx}"><svg class="mi-ic"><use href="#i-play"/></svg><span>${esc(t('play'))}</span></button>
      <button class="menu-item" type="button" data-act="qmenu-remove" data-idx="${idx}"><svg class="mi-ic"><use href="#i-trash"/></svg><span>${esc(t('queue_remove'))}</span></button>`;
    node.hidden = false;
    node._anchor = anchor;
    const k = uiK();
    const view = layoutView();
    const r = anchor.getBoundingClientRect();
    const w = node.offsetWidth, h = node.offsetHeight;
    let left = r.right / k - w;
    if (left < 8) left = 8;
    if (left + w > view.w - 8) left = view.w - w - 8;
    let top = r.bottom / k + 4;
    if (top + h > view.h - 8) top = r.top / k - h - 4;
    node.style.left = Math.max(8, left) + 'px';
    node.style.top = Math.max(8, top) + 'px';
    wakeUi();
  }
  function closeQueueItemMenu() {
    const node = $('#qItemMenu');
    if (node) node.hidden = true;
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
    renderQueue();
  }
  function sortQueue() {
    if (P.queue.length < 2) return;
    const dir = P.qSortDir === 'desc' ? -1 : 1;
    const current = P.file ? P.file.path : null;
    P.queue = P.queue.slice().sort((a, b) => stemOf(a.name).localeCompare(stemOf(b.name), undefined, { numeric: true, sensitivity: 'base' }) * dir);
    if (current) P.qIndex = P.queue.findIndex((e) => e.path === current);
    P.qSortDir = dir === 1 ? 'desc' : 'asc';
    renderQueue();
    osd(t(dir === 1 ? 'sort_az' : 'sort_za'));
  }
  function removeQueueItem(i) {
    if (i < 0 || i >= P.queue.length) return;
    P.queue.splice(i, 1);
    if (i === P.qIndex) P.qIndex = -1;
    else if (i < P.qIndex) P.qIndex--;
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
    renderQueue();
    osd(t('shuffle'));
  }
  function clearQueue() {
    P.queue = [];
    P.qIndex = -1;
    renderQueue();
  }
  function cycleLoop() {
    P.loop = P.loop === 'off' ? 'one' : P.loop === 'one' ? 'all' : 'off';
    renderQueue();
    osd(t(P.loop === 'one' ? 'loop_one' : P.loop === 'all' ? 'loop_all' : 'loop_off'));
  }
  function toggleQueue(force) {
    const panel = $('#queuePanel');
    const show = force !== undefined ? force : panel.hidden;
    if (show) { renderQueue(); panel.hidden = false; } else panel.hidden = true;
    wakeUi();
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
    let left = r.right / k - w;
    if (left < 8) left = 8;
    if (left + w > view.w - 8) left = view.w - w - 8;
    let top = r.bottom / k + 4;
    if (top + h > view.h - 8) top = r.top / k - h - 4;
    node.style.left = Math.max(8, left) + 'px';
    node.style.top = Math.max(8, top) + 'px';
  }

  // ---------------------------------------------------------------- audio only, mini player and ticks
  let audioTab = 'queue';

  function isAudioMode() {
    return !!(P.file && (P.file.kind === 'audio' || audioOnlyPath === P.file.path) && $('#playerView').classList.contains('audio-mode'));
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
    img.setAttribute('data-thumb-path', path || '');
    const data = path ? thumbCache.get(path) : '';
    if (data) { img.src = data; img.style.display = 'block'; if (holder) holder.classList.add('has-thumb'); }
    else { img.removeAttribute('src'); img.style.display = 'none'; if (holder) holder.classList.remove('has-thumb'); }
    if (path && !thumbCache.has(path)) requestThumb(path);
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
    if (tab === 'lyrics') {
      body.innerHTML = `<div class="ao-empty"><div class="ao-empty-ic"><svg class="ic"><use href="#i-doc"/></svg></div><div class="ao-empty-title">${esc(t('no_lyrics'))}</div><div class="ao-empty-sub">${esc(t('no_lyrics_h'))}</div><button class="ao-empty-btn" type="button" data-aact="tab-queue">${esc(t('view_up_next'))}</button></div>`;
      return;
    }
    const q = P.queue || [];
    const rows = [];
    const rowHtmlFor = (entry, i, active) => {
      const info = trackInfo(entry);
      const dur = entry.duration || info.duration || 0;
      const thumb = thumbCache.get(entry.path);
      if (!thumb) requestThumb(entry.path);
      return `<div class="ao-row ${active ? 'is-current' : ''}" role="button" tabindex="${active ? '-1' : '0'}" data-aqi="${i}"${active ? ' aria-current="true"' : ''}>
        <div class="ao-row-thumb ${thumb ? 'has-thumb' : ''}"><svg class="ic"><use href="#i-volume"/></svg><img data-thumb-path="${escAttr(entry.path)}" alt="" ${thumb ? `src="${thumb}"` : 'style="display:none"'}></div>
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
    pin.classList.toggle('is-on', !!settings.keepMiniOnTop);
    const pinUse = pin.querySelector('use');
    if (pinUse) pinUse.setAttribute('href', settings.keepMiniOnTop ? '#i-pin-filled' : '#i-pin');
    pin.setAttribute('aria-pressed', settings.keepMiniOnTop ? 'true' : 'false');
    pin.title = t('keep_on_top');
    pin.setAttribute('aria-label', t('keep_on_top'));
  }
  async function toggleMiniPin() {
    settings.keepMiniOnTop = !settings.keepMiniOnTop;
    saveSettings();
    updateMiniPin();
    try { if (appWindow && winMode === 'mini') await appWindow.setAlwaysOnTop(!!settings.keepMiniOnTop); } catch {}
  }
  function updateMiniIdleGeometry() {
    const root = $('#miniUi'), bar = $('#miniIdleBar'), rail = $('#miniSeek .mini-rail');
    if (!root || !bar || !rail || root.hidden) return;
    const rr = root.getBoundingClientRect();
    const sr = rail.getBoundingClientRect();
    if (!rr.width || !rr.height || !sr.width) return;
    const bw = bar.offsetWidth || rr.width;
    const bh = bar.offsetHeight || 5;
    bar.style.setProperty('--idle-dx', (sr.left - rr.left).toFixed(2) + 'px');
    bar.style.setProperty('--idle-dy', (sr.top - (rr.bottom - bh)).toFixed(2) + 'px');
    bar.style.setProperty('--idle-sx', Math.max(0.001, sr.width / bw).toFixed(4));
    bar.style.setProperty('--idle-sy', Math.max(0.001, sr.height / bh).toFixed(4));
  }
  function wakeMiniUi() {
    const root = $('#miniUi');
    if (!root) return;
    if (root.classList.contains('mini-idle')) {
      updateMiniIdleGeometry();
      root.classList.remove('mini-idle');
    }
  }
  function idleMiniUi() {
    const root = $('#miniUi');
    if (!root || root.classList.contains('mini-idle')) return;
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
    bar.addEventListener('pointercancel', () => { drag = false; P.seeking = false; P.seekHoldUntil = Date.now() + 200; bar.classList.remove('is-drag'); updateTimes(); updateSeek(); });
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
    if (!node.hidden) { node.hidden = true; return; }
    closePopovers('snapMenu');
    renderSnapMenu();
    node.hidden = false;
    placePop(node, anchor);
    wakeUi();
  }
  // ---------------------------------------------------------------- player binding
  function bindPlayer() {
    const pv = $('#playerView');
    pv.addEventListener('mousemove', () => { if (P.active) wakeUi(); });
    pv.addEventListener('mouseleave', () => {
      if (!P.active || P.paused || anyOverlayOpen()) return;
      clearTimeout(P.idleTimer);
      pv.classList.add('ui-idle');
    });
    pv.addEventListener('wheel', (e) => {
      if (!P.file || e.target.closest('#queuePanel, .popover, .ctx-menu, .lang-menu, .modal-back, select, input[type="range"]')) return;
      e.preventDefault();
      setVolume(P.volume + (e.deltaY < 0 ? 5 : -5));
      osd(t('osd_volume', { v: Math.round(P.volume) }));
      wakeUi();
    }, { passive: false });

    $('#pBack').addEventListener('click', () => { if (winMode !== 'normal') restoreWindowMode(); else leavePlayer(); });
    const timerow = document.querySelector('#playerView .timerow');
    if (timerow) timerow.addEventListener('click', () => { showRemaining = !showRemaining; updateTimes(); });
    $('#playBtn').addEventListener('click', togglePlay);
    $('#skipBackBtn').addEventListener('click', () => skipBy(-(settings.skipStep || 10)));
    $('#skipFwdBtn').addEventListener('click', () => skipBy(settings.skipStep || 10));
    $('#prevBtn').addEventListener('click', () => nextTrack(-1));
    $('#nextBtn').addEventListener('click', () => nextTrack(1));
    $('#queueBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleQueue(); });
    $('#qClose').addEventListener('click', () => toggleQueue(false));
    $('#qLoop').addEventListener('click', cycleLoop);
    $('#qShuffle').addEventListener('click', shuffleQueue);
    $('#qSort').addEventListener('click', sortQueue);
    $('#qClear').addEventListener('click', () => showConfirm(t('clear_queue') + '?', t('clear'), clearQueue));
    const qSearch = $('#qSearch');
    if (qSearch) qSearch.addEventListener('input', () => { P.qSearch = qSearch.value || ''; renderQueue(); });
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
    $('#moreBtn').addEventListener('click', (e) => { e.stopPropagation(); togglePopover('moreMenu', e.currentTarget, renderMoreMenu); });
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
      $('#aoBack').addEventListener('click', () => { if (winMode !== 'normal') restoreWindowMode(); else leavePlayer(); });
      $('#aoSpotlightBtn').addEventListener('click', () => toggleSpotlight());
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
      $('#miniClose').addEventListener('click', () => leavePlayer());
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
        miniRoot.addEventListener('mouseenter', wakeMiniUi);
        miniRoot.addEventListener('mousemove', wakeMiniUi);
        miniRoot.addEventListener('mouseleave', idleMiniUi);
        window.addEventListener('resize', () => requestAnimationFrame(updateMiniIdleGeometry));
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
    const surface = $('#videoSurface');
    let clickTimer = null;
    surface.addEventListener('click', (e) => {
      if (e.button !== 0) return;
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; toggleFullscreen(); return; }
      clickTimer = setTimeout(() => { clickTimer = null; if (P.active) togglePlay(); }, 210);
    });
    surface.addEventListener('contextmenu', (e) => { e.preventDefault(); if (P.file) showContextMenu(e.clientX, e.clientY); });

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
    seekBar.addEventListener('pointercancel', () => { seekDrag = false; P.seeking = false; P.seekHoldUntil = Date.now() + 200; seekBar.classList.remove('is-drag'); updateTimes(); updateSeek(); });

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
        case 'more-snap': case 'ctx-snap': case 'snap-save': closePopovers(); takeSnapshot(); break;
        case 'snap-copy': closePopovers(); copyFrame(); break;
        case 'more-folder': case 'ctx-folder': closePopovers(); if (P.file) invoke('open_in_explorer', { path: P.file.path }).catch(() => {}); break;
        case 'more-mini': case 'ctx-mini': closePopovers(); enterMiniPlayer(); break;
        case 'more-tools': closePopovers(); showToolsDialog(); break;
        case 'more-settings': closePopovers(); openSettings('general'); break;
        case 'ctx-settings': closePopovers(); openSettings('general'); break;
        case 'more-loop': P.loop = P.loop === 'off' ? 'all' : 'off'; renderQueue(); renderMoreMenu(); osd(t(P.loop === 'all' ? 'loop_all' : 'loop_off')); break;
        case 'ctx-loop-toggle': P.loop = P.loop === 'off' ? 'all' : 'off'; renderQueue(); closePopovers(); osd(t(P.loop === 'all' ? 'loop_all' : 'loop_off')); break;
        case 'ctx-copy': closePopovers(); copyFrame(); break;
        case 'ctx-play': closePopovers(); togglePlay(); break;
        case 'ctx-stop': closePopovers(); stopPlayback(); break;
        case 'ctx-prev': closePopovers(); nextTrack(-1); break;
        case 'ctx-next': closePopovers(); nextTrack(1); break;
        case 'ctx-record': closePopovers(); toggleRecording(); break;
        case 'ctx-fs': closePopovers(); toggleFullscreen(); break;
        case 'ctx-tracks': closePopovers(); { const b = $('#tracksBtn'); if (b) b.click(); } break;
        case 'ctx-cc': closePopovers(); { const b = $('#ccBtn'); if (b) b.click(); } break;
        case 'ctx-orig': closePopovers(); originalVideoSize(); break;
        case 'ctx-tools': closePopovers(); showToolsDialog(); break;
        case 'ctx-open': closePopovers(); openFileDialog(); break;
        case 'ctx-leave': closePopovers(); leavePlayer(); break;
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
      saveSubStyle();
      applySubStyle();
      const wrap = r.closest('.sp-slider');
      const valNode = wrap && wrap.querySelector('.sp-val');
      if (valNode) valNode.textContent = val + ' %';
      const cue = document.getElementById('spPreviewCue');
      if (cue) applySubPreview(cue);
    });
    pv.addEventListener('change', (e) => {
      const cb = e.target.closest('input[type="checkbox"][data-sub]');
      if (cb) {
        subStyle[cb.dataset.sub] = cb.checked;
        saveSubStyle(); applySubStyle(); renderCCMenu();
      }
    });
  }
  async function toggleFullscreen(force) {
    const next = force === undefined ? !P.isFs : !!force;
    if (next === P.isFs) return;
    P.isFs = next;
    applyFullscreenUi();
    try { if (appWindow) await appWindow.setFullscreen(next); } catch {}
    closePopovers();
    setTimeout(repositionOpenPopovers, 60);
    setTimeout(syncFullscreenState, 180);
    wakeUi();
  }
  function applyFullscreenUi() {
    const pv = $('#playerView');
    if (pv) pv.classList.toggle('fs', !!P.isFs);
    const use = $('#fsIcon use');
    if (use) use.setAttribute('href', P.isFs ? '#i-fs-exit' : '#i-fullscreen');
    const btn = $('#fullscreenBtn');
    if (btn) btn.title = t(P.isFs ? 'exit_fullscreen' : 'fullscreen');
    $$('#app [data-win="max"] use').forEach((u) => u.setAttribute('href', P.isFs ? '#i-restore' : '#i-max'));
  }
  async function syncFullscreenState() {
    if (!appWindow) return;
    try {
      if (IS_SETTINGS_WINDOW) {
        const maxed = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => false) : false;
        $$('#settingsView [data-win="max"] use').forEach((u) => u.setAttribute('href', maxed ? '#i-restore' : '#i-max'));
        return;
      }
      if (typeof appWindow.isFullscreen !== 'function') return;
      const real = await appWindow.isFullscreen();
      if (!!real !== !!P.isFs) { P.isFs = !!real; applyFullscreenUi(); }
    } catch {}
  }
  async function toggleChromeFullscreen() {
    if (!appWindow) return;
    try {
      if (IS_SETTINGS_WINDOW) {
        if (typeof appWindow.toggleMaximize === 'function') await appWindow.toggleMaximize();
        else {
          const wasMax = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => false) : false;
          if (wasMax) await appWindow.unmaximize();
          else await appWindow.maximize();
        }
        const maxed = typeof appWindow.isMaximized === 'function' ? await appWindow.isMaximized().catch(() => false) : false;
        $$('#settingsView [data-win="max"] use').forEach((u) => u.setAttribute('href', maxed ? '#i-restore' : '#i-max'));
        return;
      }
    } catch {}
    await toggleFullscreen();
  }
  // ---------------------------------------------------------------- modals
  function openModal(html) {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-back" data-modal-back><div class="modal">${html}</div></div>`;
    initSegIndicators(root);
    enableDialogDrag(root.querySelector('.ssd'));
    wakeUi();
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
      dlg.style.left = left0 + 'px'; dlg.style.top = top0 + 'px';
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
    wakeUi();
  }
  function closeModalImmediate() {
    pendingResume = null;
    $('#modalRoot').innerHTML = '';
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
        const label = modalPickOpt.dataset.pickLabel || modalPickOpt.querySelector('.pb-opt-main')?.textContent || val;
        setPickValue(wrap, val, label);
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
        return;
      }
      if (e.target.closest('[data-tool-back]')) { showToolsDialog(); return; }
      if (e.target.closest('[data-url-open]')) { submitUrlDialog(); return; }
      if (e.target.closest('[data-run-trim]')) { submitTrimDialog(); return; }
      if (e.target.closest('[data-run-compress]')) { submitCompressDialog(); return; }
      if (e.target.closest('[data-run-mp3]')) { submitMp3Dialog(); return; }
      if (e.target.closest('[data-run-transcribe]')) { submitTranscribeDialog(); return; }
      const dz = e.target.closest('[data-disp-zoom]');
      if (dz) { const v = viewState(); v.zoom = Math.max(-1, Math.min(2, Math.round(((Number(v.zoom) || 0) + parseFloat(dz.dataset.dispZoom)) * 10) / 10)); applyDisplayView(); showDisplayDialog(); return; }
      const dt = e.target.closest('[data-disp-toggle]');
      if (dt) { const v = viewState(); const key = dt.dataset.dispToggle; v[key] = !v[key]; applyDisplayView(); showDisplayDialog(); return; }
      if (e.target.closest('[data-disp-fit]')) { fitWindowToVideo(); closeModal(); return; }

      if (e.target.closest('[data-disp-reset]')) { P.view = { zoom: 0, aspect: 'auto', crop: 'off', deinterlace: false, stereo: 'off' }; applyDisplayView(); showDisplayDialog(); return; }
      if (e.target.closest('[data-job-cancel]')) {
        if (activeToolJob && activeToolJob.running) {
          activeToolJob.statusText = t('canceling') || 'Cancelling...';
          const st = document.getElementById('jobStatus'); if (st) st.textContent = activeToolJob.statusText;
          invoke('tool_cancel', { jobId: activeToolJob.id }).catch(() => {});
        }
        return;
      }
      if (e.target.closest('[data-job-open]')) {
        if (activeToolJob && activeToolJob.result) invoke('open_in_explorer', { path: activeToolJob.result }).catch(() => {});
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
        const id = tab.dataset.miTab;
        $$('#modalRoot [data-mi-tab]').forEach((b) => {
          const on = b.dataset.miTab === id;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        $$('#modalRoot [data-mi-panel]').forEach((p) => { p.hidden = p.dataset.miPanel !== id; });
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
      saveSubStyle();
      applySubStyle();
      const wrap = r.closest('.sp-slider');
      const valNode = wrap && wrap.querySelector('.sp-val');
      if (valNode) valNode.textContent = val + ' %';
      const cue = $('#ssdCue');
      if (cue) applySubPreview(cue);
    });
    $('#modalRoot').addEventListener('change', (e) => {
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
  let resumeNoteNode = null, resumeNoteTimer = null, resumeNoteOutTimer = null;
  function dismissResumeNotice(immediate) {
    if (resumeNoteTimer) { clearTimeout(resumeNoteTimer); resumeNoteTimer = null; }
    if (resumeNoteOutTimer) { clearTimeout(resumeNoteOutTimer); resumeNoteOutTimer = null; }
    const node = resumeNoteNode;
    resumeNoteNode = null;
    if (!node) return;
    if (immediate) { node.remove(); return; }
    node.classList.add('is-out');
    resumeNoteOutTimer = setTimeout(() => node.remove(), 200);
  }
  function showResumeNotice(pos) {
    dismissResumeNotice(true);
    const host = $('#playerView');
    if (!host) return;
    const node = el('div', 'resume-note', `<span class="rn-tx">${esc(t('resume_notice', { t: fmtTime(pos) }))}</span><button class="rn-x" type="button" aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button>`);
    node.addEventListener('click', (e) => e.stopPropagation());
    node.querySelector('.rn-x').addEventListener('click', (e) => { e.stopPropagation(); dismissResumeNotice(); });
    host.appendChild(node);
    resumeNoteNode = node;
    resumeNoteTimer = setTimeout(dismissResumeNotice, 6000);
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
  function showWhatsNew() {
    const sections = [
      ['wn_player', ['wn_p1', 'wn_p2', 'wn_p3']],
      ['wn_subtitles', ['wn_s1', 'wn_s2', 'wn_s3']],
      ['wn_settings', ['wn_f1', 'wn_f2', 'wn_f3']],
    ];
    const html = `<section class="wn-dlg" role="dialog" aria-modal="true" aria-labelledby="wnTitle">
      <header class="wn-bar"><span class="wn-title" id="wnTitle">${esc(t('whats_title'))}</span><button class="wn-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="wn-body">
        <div class="wn-date">${esc(t('whats_date'))}</div>
        ${sections.map(([titleKey, items]) => `<div class="wn-section"><h3 class="wn-sec-title">${esc(t(titleKey))}</h3><ul class="wn-list">${items.map((k) => `<li>${esc(t(k))}</li>`).join('')}</ul></div>`).join('')}
      </div>
      <footer class="wn-foot"><button class="wn-close" type="button" data-close-modal>${esc(t('close'))}</button></footer>
    </section>`;
    openModal(html);
  }

  const TB_CLUSTER_MAX = 5;
  const TB_ALL = ['queue', 'tracks', 'volume', 'skipback', 'prev', 'play', 'next', 'skipfwd', 'cc', 'speed', 'snapshot', 'originalsize', 'copyframe', 'record', 'mini-player', 'loop', 'media-info', 'tools', 'settings', 'openfile', 'more', 'fullscreen'];
  const TB_DEFAULT_LAYOUT = { left: ['queue', 'tracks', 'volume'], center: ['skipback', 'prev', 'play', 'next', 'skipfwd'], right: ['cc', 'speed', 'snapshot', 'more', 'fullscreen'] };
  const TB_MINIMAL_LAYOUT = { left: ['volume'], center: ['skipback', 'play', 'skipfwd'], right: ['cc', 'more', 'fullscreen'] };
  const TB_LABEL_KEYS = { queue: 'tb_queue', tracks: 'tb_tracks', volume: 'tb_volume', skipback: 'tb_skipback', prev: 'previous', play: 'play', next: 'next', skipfwd: 'tb_skipfwd', cc: 'tb_cc', speed: 'tb_speed', snapshot: 'tb_snapshot', originalsize: 'original_size', copyframe: 'copy_frame', record: 'tb_record', 'mini-player': 'tb_mini_player', loop: 'tb_loop', 'media-info': 'tb_media_info', tools: 'extras_menu', settings: 'settings', openfile: 'open_file', more: 'tb_more', fullscreen: 'tb_fullscreen' };
  const TB_ICON = { queue: 'i-queue', tracks: 'i-tracks', volume: 'i-volume', skipback: 'i-skipback', prev: 'i-prev', play: 'i-play', next: 'i-next', skipfwd: 'i-skipfwd', cc: 'i-cc', snapshot: 'i-camera', originalsize: 'i-spot-in', copyframe: 'i-copy', record: 'i-record', 'mini-player': 'i-mini', loop: 'i-loop', 'media-info': 'i-info', tools: 'i-sliders', settings: 'i-gear', openfile: 'i-open-file', more: 'i-more', fullscreen: 'i-fullscreen' };
  const TB_EXISTING = { queue: '#queueBtn', tracks: '#tracksBtn', volume: '#volCtl', skipback: '#skipBackBtn', prev: '#prevBtn', play: '#playBtn', next: '#nextBtn', skipfwd: '#skipFwdBtn', cc: '#ccBtn', speed: '.speed-ctl', snapshot: '#snapshotBtn', more: '#moreBtn', fullscreen: '#fullscreenBtn' };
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
        right: ['cc', ...(Array.isArray(raw.right) ? raw.right : []), 'more', 'fullscreen'],
      };
    }
    const out = { left: [], center: [], right: [] };
    const seen = new Set();
    ['left', 'center', 'right'].forEach((side) => {
      const list = Array.isArray(src[side]) ? src[side] : [];
      list.forEach((id) => {
        if (!TB_ALL.includes(id) || seen.has(id)) return;
        seen.add(id);
        out[side].push(id);
      });
    });
    if (!seen.size) return tbCloneLayout(TB_DEFAULT_LAYOUT);
    ['left', 'center', 'right'].forEach((side) => { out[side] = out[side].slice(0, TB_CLUSTER_MAX); });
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
    setLbl('#queueBtn', 'playqueue'); setLbl('#tracksBtn', 'tracks'); setLbl('#volCtl', 'tb_volume'); setLbl('#snapshotBtn', 'snapshot'); setLbl('#moreBtn', 'more'); setLbl('#fullscreenBtn', P.isFs ? 'exit_fullscreen' : 'fullscreen'); setLbl('#ccBtn', 'subtitles');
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
      else if (id === 'settings') openSettings('general');
      else if (id === 'openfile') openFileDialog();
      else if (id === 'loop') {
        P.loop = P.loop === 'off' ? 'all' : 'off';
        btn.classList.toggle('is-on', P.loop !== 'off');
        renderQueue(); renderMoreMenu(); osd(t(P.loop === 'off' ? 'loop_off' : 'loop_all'));
      }
    });
    TB_EXTRA[id] = btn;
    return btn;
  }
  function tbBarEl(id) {
    const sel = TB_EXISTING[id];
    if (sel) return document.querySelector('#playerView .controls ' + sel);
    if (['mini-player', 'loop', 'media-info', 'originalsize', 'copyframe', 'record', 'tools', 'settings', 'openfile'].includes(id)) return ensureExtraTbButton(id);
    return null;
  }
  function applyToolbarCustomization() {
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
    if (pvRoot) pvRoot.classList.remove('tb-compact', 'tb-minimal');
    updatePrevNextState();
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
      <div class="pcl l">${layout.left.map(item).join('')}</div>
      <div class="pcl c">${layout.center.map(item).join('')}</div>
      <div class="pcl r">${layout.right.map(item).join('')}</div>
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
      if (toSide !== from && draft[toSide].length >= TB_CLUSTER_MAX) {
        toast(esc(t('ct_cluster_full')));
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
    const cleanupDrag = () => {
      $$('.ct-caret', modal).forEach((n) => n.remove());
      $$('.ct-chip.is-drag', modal).forEach((n) => n.classList.remove('is-drag'));
      modal.querySelectorAll('.ct-zone, #ctAvail').forEach((n) => n.classList.remove('ct-over'));
    };
    const placeCaret = (zone, index) => {
      let caret = zone.querySelector('.ct-caret');
      if (!caret) { caret = document.createElement('span'); caret.className = 'ct-caret'; caret.setAttribute('aria-hidden', 'true'); zone.appendChild(caret); }
      const chips = $$('.ct-chip', zone);
      let x = 4;
      if (index < chips.length) x = chips[index].offsetLeft - 5;
      else if (chips.length) { const last = chips[chips.length - 1]; x = last.offsetLeft + last.offsetWidth + 1; }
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
      for (let i = 0; i < chips.length; i++) { const r = chips[i].getBoundingClientRect(); if (x < r.left + r.width / 2) { idx = i; break; } }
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
      if (!t) return;
      if (t.side === 'avail') { availBox.classList.add('ct-over'); ptrDrag.side = 'avail'; return; }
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
      else renderDraft();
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
      activeProfile = 'default';
      draft = tbCloneLayout(TB_DEFAULT_LAYOUT);
      initialDraft = JSON.stringify(draft);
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
    const opts = (options || []).map(([v, l]) => [String(v), String(l)]);
    const val = opts.some((o) => o[0] === String(value)) ? String(value) : (opts[0] ? opts[0][0] : '');
    const cur = (opts.find((o) => o[0] === val) || ['', ''])[1];
    return `<div class="pb-pick tool-pick${extraClass ? ' ' + extraClass : ''}" id="${escAttr(id)}" data-value="${escAttr(val)}"${attrs ? ' ' + attrs : ''}><button class="pb-select pb-pick-btn tool-pick-btn" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="pb-pick-val">${esc(cur)}</span><svg class="ic chev"><use href="#i-chevron"/></svg></button><div class="pb-pick-menu tool-pick-menu" role="listbox" hidden>${opts.map(([v, l]) => `<button type="button" class="pb-pick-opt ${v === val ? 'is-on' : ''}" data-pick-opt="${escAttr(v)}" data-pick-label="${escAttr(l)}" role="option" aria-selected="${v === val ? 'true' : 'false'}"><span class="pb-opt-main">${esc(l)}</span>${v === val ? '<svg class="ic pb-opt-check"><use href="#i-check"/></svg>' : ''}</button>`).join('')}</div></div>`;
  }
  function toolPickValue(id) {
    const w = document.getElementById(id);
    return w && w.dataset ? String(w.dataset.value || '') : '';
  }
  function setPickValue(wrap, value, label) {
    if (!wrap) return;
    const opts = Array.from(wrap.querySelectorAll('.pb-pick-opt'));
    const target = String(value);
    const match = opts.find((o) => o.dataset.pickOpt === target);
    const val = match ? target : (opts[0] ? opts[0].dataset.pickOpt : target);
    wrap.dataset.value = val;
    const text = label || (match ? (match.dataset.pickLabel || match.textContent.trim()) : val);
    const valNode = wrap.querySelector('.pb-pick-val');
    if (valNode) valNode.textContent = text;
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
  function urlTitle(url) {
    try { const u = new URL(url); const last = u.pathname.split('/').filter(Boolean).pop() || u.hostname; return decodeURIComponent(last).slice(0, 80); } catch { return url.slice(0, 80); }
  }
  async function playUrl(url) {
    const item = { path: url, name: urlTitle(url), kind: 'video', duration: 0, folder: '', isUrl: true };
    audioOnlyPath = null;
    P.queue = [queueEntry(item)];
    P.qIndex = 0;
    renderQueue();
    await playItem(item, 0);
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
      </div>
    </section>`;
    swapModal(html);
  }
  function showUrlDialog() {
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="urlTitle2">
      <header class="tools-head"><div><h2 id="urlTitle2">${esc(t('url_title'))}</h2><p class="helper">${esc(t('url_desc'))}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body"><input class="fld-input" id="urlInput" type="url" placeholder="${escAttr(t('url_placeholder'))}" autocomplete="off" spellcheck="false"><div class="tool-actions"><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button><button class="btn primary" type="button" data-url-open>${esc(t('url_open'))}</button></div></div>
    </section>`;
    swapModal(html);
    const input = $('#urlInput');
    if (input) {
      setTimeout(() => input.focus(), 30);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitUrlDialog(); } });
    }
  }
  function submitUrlDialog() {
    const input = $('#urlInput');
    const url = input ? input.value.trim() : '';
    if (!/^https?:\/\/\S+$/i.test(url)) { toast(esc(t('url_failed'))); return; }
    closeModalImmediate();
    osd(t('url_opening'));
    playUrl(url).catch((err) => toast(esc(t('url_failed') + ': ' + String(err || ''))));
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
  function showCompressDialog() {
    const file = currentLocalFile();
    if (!file) { toast(esc(t('tool_no_file'))); return; }
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="cmpTitle2">
      <header class="tools-head"><div><h2 id="cmpTitle2">${esc(t('compress_title'))}</h2><p class="helper">${esc(file.name || file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body">
        <div class="tool-lab">${esc(t('compress_quality'))}${pickHtml('cmpQuality', [['high', t('compress_high')], ['balanced', t('compress_balanced')], ['small', t('compress_small')]], 'balanced')}</div>
        <div class="tool-lab">${esc(t('compress_fps'))}${pickHtml('cmpFps', [['0', t('compress_keep')], ['60', '60'], ['30', '30'], ['24', '24']], '0')}</div>
        <div class="tool-actions"><button class="btn secondary" type="button" data-close-modal>${esc(t('cancel'))}</button><button class="btn primary" type="button" data-run-compress>${esc(t('compress_start'))}</button></div>
      </div>
    </section>`;
    swapModal(html);
  }
  async function submitCompressDialog() {
    const file = currentLocalFile();
    if (!file) return;
    const quality = toolPickValue('cmpQuality') || 'balanced';
    const fps = parseInt(toolPickValue('cmpFps') || '0', 10) || 0;
    const outPath = await pickToolOutput(t('compress_title'), stemOf(file.name || 'media') + '_compressed.mp4', 'mp4');
    if (outPath === null) return;
    closeModal();
    const args = { path: file.path, quality, fps: fps > 0 ? fps : null, duration: P.duration || file.duration || 0 };
    if (outPath) args.outPath = outPath;
    runToolJob('compress_title', 'tool_compress', args);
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
  function showTranscribeDialog() {
    const file = currentLocalFile();
    if (!file) { toast(esc(t('tool_no_file'))); return; }
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="trTitle2">
      <header class="tools-head"><div><h2 id="trTitle2">${esc(t('transcribe_title'))}</h2><p class="helper">${esc(file.name || file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body">
        <div class="tool-lab">${esc(t('transcribe_language'))}${pickHtml('trLang', [['auto', t('transcribe_auto')], ['uk', 'Українська'], ['en', 'English'], ['pl', 'Polski']], 'auto')}</div>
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
    const language = toolPickValue('trLang') || 'auto';
    const model = toolPickValue('trModel') || 'base';
    const suffix = language === 'uk' ? '_uk' : language === 'en' ? '_en' : language === 'pl' ? '_pl' : '_transcript';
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
  function showDisplayDialog() {
    if (!P.active || !P.file) { toast(esc(t('tool_no_file'))); return; }
    const v = viewState();
    const zoomPct = Math.round(((Number(v.zoom) || 0) + 1) * 100);
    const opt = (val, label, cur) => `<option value="${escAttr(val)}" ${cur === val ? 'selected' : ''}>${esc(label)}</option>`;
    const html = `<section class="tool-dlg" role="dialog" aria-modal="true" aria-labelledby="dispTitle">
      <header class="tools-head"><div><h2 id="dispTitle">${esc(t('display_title'))}</h2><p class="helper">${esc(P.file.name || P.file.path)}</p></div><button class="lic-x" type="button" data-close-modal aria-label="${escAttr(t('close'))}"><svg class="ic"><use href="#i-close"/></svg></button></header>
      <div class="tool-body">
        <div class="tool-row2">
          <div class="tool-lab">${esc(t('display_zoom'))}<div class="zoom-row"><button class="btn secondary zoom-btn" type="button" data-disp-zoom="-0.1">−</button><span class="zoom-val" id="dispZoomVal">${zoomPct}%</span><button class="btn secondary zoom-btn" type="button" data-disp-zoom="0.1">+</button></div></div>
          <div class="tool-lab">${esc(t('display_aspect'))}${pickHtml('dispAspect', [['auto', t('display_aspect_auto')], ...ASPECT_OPTIONS], v.aspect, '', 'data-disp="aspect"')}</div>
        </div>
        <div class="tool-row2">
          <div class="tool-lab">${esc(t('display_crop'))}${pickHtml('dispCrop', [['off', t('display_crop_auto')], ...CROP_OPTIONS], v.crop, '', 'data-disp="crop"')}</div>
          <div class="tool-lab">${esc(t('display_3d'))}${pickHtml('dispStereo', [['off', t('display_3d_off')], ['anaglyph', t('display_3d_anaglyph')]], v.stereo, '', 'data-disp="stereo"')}</div>
        </div>
        <div class="tool-toggles">
          <button class="btn secondary" type="button" data-disp-reset>${esc(t('display_reset'))}</button>
        </div>
        <div class="tool-actions"><button class="btn secondary" type="button" data-tool-back>${esc(t('back'))}</button></div>
      </div>
    </section>`;
    swapModal(html);
  }
  async function originalVideoSize() {
    if (!appWindow) return;
    if (winMode !== 'normal') await restoreWindowMode();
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
      const tw = Math.max(160, Math.round(w * factor));
      const th = Math.max(90, Math.round(h * factor));
      await setWindowMinSize(240, 135);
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
  async function toggleRecording() {
    if (!P.file) return;
    try {
      if (P.recording) {
        await invoke('mpv_set_prop', { name: 'stream-record', value: '' });
        const done = P.recording;
        P.recording = null;
        showSavedFileToast(t('record_done'), done);
      } else {
        const stem = stemOf(P.file.name || 'stream');
        const path = await invoke('recording_path', { stem });
        await invoke('mpv_set_prop', { name: 'stream-record', value: path });
        P.recording = path;
        showSavedFileToast(t('record_started'), path, 'i-record');
      }
    } catch (e) { toast(esc(String(e))); }
    const dlg = document.querySelector('#modalRoot .tools-dlg');
    if (dlg) showToolsDialog();
  }
  function jobDialogHtml() {
    const job = activeToolJob;
    if (!job) return '';
    const title = t(job.titleKey);
    const pct = Math.max(0, Math.min(100, job.percent || 0));
    let body = '';
    if (job.running) {
      body = `<div class="job-bar ${job.percent > 0 ? '' : 'is-indeterminate'}"><i id="jobBar" style="width:${pct}%"></i></div><div class="job-row"><span id="jobStatus">${esc(job.statusText || t(job.titleKey))}</span><span id="jobPct">${job.percent > 0 ? pct + '%' : ''}</span></div><div class="tool-actions"><button class="btn secondary" type="button" data-job-cancel>${esc(t('job_cancel'))}</button></div>`;
    } else if (job.result) {
      body = `<div class="job-path" title="${escAttr(job.result)}">${esc(job.result)}</div><div class="tool-actions"><button class="btn secondary" type="button" data-job-open>${esc(t('open_folder_small'))}</button><button class="btn primary" type="button" data-close-modal>${esc(t('close'))}</button></div>`;
    } else {
      body = `<div class="job-error">${esc(job.error || t('job_failed'))}</div><div class="tool-actions"><button class="btn primary" type="button" data-close-modal>${esc(t('close'))}</button></div>`;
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
    activeToolJob = { id: jobId, titleKey, running: true, result: '', error: '', percent: 0, statusText: '' };
    openModal(jobDialogHtml());
    try {
      const res = await invoke(cmd, Object.assign({}, args, { jobId }));
      activeToolJob.running = false;
      activeToolJob.result = res || '';
      refreshJobDialog();
      if (res) toast(esc(t(titleKey) + ': ' + res), 5000);
    } catch (err) {
      activeToolJob.running = false;
      activeToolJob.error = String(err || '');
      refreshJobDialog();
      toast(esc(t('job_failed') + ': ' + String(err || '')), 5000);
    }
  }
  async function setupToolEvents() {
    try {
      await listen('tool-progress', (evt) => {
        const p = (evt && evt.payload) || {};
        if (!activeToolJob || p.jobId !== activeToolJob.id) return;
        if (typeof p.percent === 'number') activeToolJob.percent = p.percent;
        if (p.text && !/^\d+%$/.test(String(p.text))) activeToolJob.statusText = String(p.text);
        const bar = document.getElementById('jobBar');
        if (bar) bar.style.width = Math.max(0, Math.min(100, activeToolJob.percent || 0)) + '%';
        const pctNode = document.getElementById('jobPct');
        if (pctNode) pctNode.textContent = activeToolJob.percent > 0 ? activeToolJob.percent + '%' : '';
        const barWrap = document.querySelector('.job-bar');
        if (barWrap) barWrap.classList.toggle('is-indeterminate', !(activeToolJob.percent > 0));
        const st = document.getElementById('jobStatus');
        if (st && activeToolJob.statusText) st.textContent = activeToolJob.statusText;
      });
    } catch {}
  }  function showShortcuts() {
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
  const LIC_TEXTS = {
    app: { titleKey: 'lic_app_title', licence: 'GPL-3.0-or-later', copyKey: 'lic_copyright_app', textKey: 'lic_gpl_notice' },
    mpv: { title: 'mpv 0.42.x', licence: 'GPL-3.0-or-later', copyKey: 'lic_copyright_mpv', textKey: 'lic_gpl_notice' },
    ffmpeg: { titleKey: 'lic_ffmpeg_title', licence: 'GPL-3.0-or-later', copyKey: 'lic_copyright_ffmpeg', textKey: 'lic_gpl_notice' },
    inter: { title: 'Inter', licence: 'SIL OFL 1.1', textKey: 'lic_text_inter' },
    phosphor: { title: 'Phosphor Icons', licence: 'MIT', textKey: 'lic_text_phosphor' },
    ytdlp: { title: 'yt-dlp', licence: 'Unlicense / GPL-3.0', copyKey: 'lic_copyright_ytdlp', textKey: 'lic_text_ytdlp' },
    whisper: { title: 'whisper.cpp', licence: 'MIT', copyKey: 'lic_copyright_whisper', textKey: 'lic_text_whisper' },
  };
  const LIC_SOURCES = {
    app: { titleKey: 'lic_app_title', roleKey: 'lic_source_app', urls: [] },
    mpv: { title: 'mpv 0.42.x', roleKey: 'lic_source_mpv', urls: ['https://github.com/mpv-player/mpv', 'https://github.com/shinchiro/mpv-winbuild-cmake'] },
    ffmpeg: { titleKey: 'lic_ffmpeg_title', roleKey: 'lic_source_ffmpeg', urls: ['https://github.com/FFmpeg/FFmpeg', 'https://github.com/BtbN/FFmpeg-Builds'] },
    ytdlp: { title: 'yt-dlp', roleKey: 'lic_source_ytdlp', urls: ['https://github.com/yt-dlp/yt-dlp'] },
    whisper: { title: 'whisper.cpp', roleKey: 'lic_source_whisper', urls: ['https://github.com/ggml-org/whisper.cpp'] },
  };
  function showLicences() {
    const row = (id, name, ver, licence, descKey, hasSource) => `<div class="lic-row${id === 'inter' ? ' gap-lg' : ''}">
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
          ${row('app', t('lic_app_title'), '', 'GPL-3.0-or-later', 'lic_app_desc', true)}
        </div>
        <div class="lic-group"><div class="lic-sec">${esc(t('lic_third'))}</div>
          ${row('mpv', 'mpv', '0.42.x', 'GPL-3.0-or-later', 'lic_mpv_desc', true)}
          ${row('ffmpeg', 'FFmpeg', t('lic_ffmpeg_ver'), 'GPL-3.0-or-later', 'lic_ffmpeg_desc', true)}
          ${row('ytdlp', 'yt-dlp', '2026.12.12', 'Unlicense / GPL-3.0', 'lic_ytdlp_desc', true)}
          ${row('whisper', 'whisper.cpp', 'b5907', 'MIT', 'lic_whisper_desc', true)}
          ${row('inter', 'Inter', '', 'SIL OFL 1.1', 'lic_inter_desc', false)}
          ${row('phosphor', 'Phosphor Icons', '', 'MIT', 'lic_phosphor_desc', false)}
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
      bodyHtml = `<p class="lic-detail-role">${esc(t(meta.roleKey))}</p>` + (urls.length
        ? `<div class="lic-links-list">${urls.map((u) => `<div class="lic-url-row"><a class="lic-url" href="${escAttr(u)}" target="_blank" rel="noopener">${esc(u)}</a><button class="lic-copy-link" type="button" data-copy-url="${escAttr(u)}">${esc(t('lic_copy_link'))}</button></div>`).join('')}</div>`
        : '');
    } else {
      const text = meta.copyKey ? t(meta.copyKey) + '\n\n' + t(meta.textKey) : t(meta.textKey);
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
  const ENABLED_LANGS = ['en', 'uk', 'pl'];
  async function openSettings(page) {
    const target = page || currentSettingsPage || 'general';
    if (IS_SETTINGS_WINDOW) { renderSettings(target); return; }
    closePopovers(); closeLangMenu(); closeHomeMenu();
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
    const w = v === 'bubbly';
    return ic('skipback', w) + ic('prev', w) + `<span class="tplay"><svg class="tpi"><use href="#i-play"/></svg></span>` + ic('next', w) + ic('skipfwd', w);
  }
  const UI_SCALES = [50, 75, 90, 100, 110, 125, 150];
  let updaterState = { status: 'idle', version: '', body: '', date: '', error: '', done: 0, total: 0, progress: 0 };
  let updateToastNode = null;
  function updateToastText() {
    if (!updateToastNode) return;
    const label = updateToastNode.querySelector('.t-label');
    const btn = updateToastNode.querySelector('.t-btn');
    if (updaterState.status === 'found') {
      if (label) label.textContent = t('update_toast_title') + ': ' + updaterState.version;
      if (btn) { btn.textContent = t('update_toast_action'); btn.disabled = false; }
    } else if (updaterState.status === 'downloading') {
      if (label) label.textContent = t('about_downloading') + ' ' + (updaterState.progress || 0) + '%';
      if (btn) { btn.textContent = t('about_install'); btn.disabled = true; }
    }
  }
  function updateHeadButton() {
    const btn = document.getElementById('upHead');
    if (!btn) return;
    const label = btn.querySelector('.update-label');
    const st = updaterState.status;
    if (label) label.textContent = t('about_updates');
    if (st === 'found') {
      btn.hidden = false;
      btn.classList.remove('downloading');
      btn.title = t('update_toast_title') + ': ' + updaterState.version;
      btn.setAttribute('aria-label', t('update_toast_title') + ': ' + updaterState.version);
    } else if (st === 'downloading') {
      btn.hidden = false;
      btn.classList.add('downloading');
      btn.title = t('about_downloading') + ' ' + (updaterState.progress || 0) + '%';
      btn.setAttribute('aria-label', btn.title);
    } else {
      btn.hidden = true;
      btn.classList.remove('downloading');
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
      btn.innerHTML = `<svg class="ic"><use href="#i-refresh"/></svg><span>${esc(t('about_check'))}</span>`;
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
      btn.innerHTML = `<svg class="ic"><use href="#i-refresh"/></svg><span>${esc(t('about_install'))}</span>`;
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
    if (updateToastNode) updateToastNode.remove();
    const node = el('div', 'toast update-toast', `<span class="t-label">${esc(t('update_toast_title'))}: ${esc(version)}</span><button class="t-btn" type="button">${esc(t('update_toast_action'))}</button>`);
    const btn = node.querySelector('.t-btn');
    btn.addEventListener('click', () => installAvailableUpdate());
    $('#toastRoot').appendChild(node);
    while ($('#toastRoot').children.length > 3) $('#toastRoot').removeChild($('#toastRoot').firstChild);
    updateToastNode = node;
    setTimeout(() => { if (updateToastNode === node) { node.remove(); updateToastNode = null; } }, 25000);
  }
  async function installAvailableUpdate() {
    if (PREVIEW || updaterState.status === 'downloading') return;
    updaterState.status = 'downloading';
    updaterState.done = 0; updaterState.total = 0; updaterState.progress = 0;
    updateAboutUi(); updateToastText(); updateHeadButton();
    try {
      await invoke('install_update');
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
      const curLang = LANGS.find((l) => l.code === settings.language) || LANGS[0];
      const flag = `<img src="flags/${curLang.flag}" alt="">`;
      const langName = curLang.native;
      const langSecond = curLang.eng;
      const snap = shortSnapPath(settings.snapshotDir || '');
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
      const uiLang = settings.language === 'uk' ? 'uk' : settings.language === 'pl' ? 'pl' : 'en';
      let preferredSub = settings.subLang || 'original';
      if (preferredSub === 'any') preferredSub = 'original';
      const subLangOpts = [['original', t('subs_lang_original')], ['uk', 'Українська'], ['en', 'English'], ['pl', 'Polski']];
      const subLangCurrent = (subLangOpts.find(([v]) => v === preferredSub) || subLangOpts[0])[1];
      const subFlag = (v) => v === 'uk' ? '<span class="flag"><img src="flags/ua.png" alt=""></span>' : v === 'en' ? '<span class="flag"><img src="flags/us.png" alt=""></span>' : v === 'pl' ? '<span class="flag"><img src="flags/pl.png" alt=""></span>' : '<span class="flag flag-auto"><svg class="ic"><use href="#i-globe"/></svg></span>';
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
                    <div class="pb-pick-menu" role="listbox" hidden>
                      ${subLangOpts.map(([v, l]) => `<button type="button" class="pb-pick-opt ${preferredSub === v ? 'is-on' : ''}" data-sub-lang="${v}" role="option" aria-selected="${preferredSub === v ? 'true' : 'false'}"><span class="pb-opt-main">${subFlag(v)}<span class="pb-lbl">${esc(l)}</span></span>${preferredSub === v ? '<svg class="ic pb-opt-check"><use href="#i-check"/></svg>' : ''}</button>`).join('')}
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
      const styles = [['clean', 'style_clean', 'style_clean_d2'], ['bubbly', 'style_bubbly', 'style_bubbly_d2']];
      if (extra) extra.innerHTML = `<button class="hrow-btn" type="button" data-sact="shortcuts"><svg class="ic"><use href="#i-kbd"/></svg><span>${esc(t('shortcuts_open'))}</span></button>`;
      html = `
        <div class="cstack">
          <section class="card ccard">
            <div class="ccard-head"><h2 class="row-title">${esc(t('toolbar_label'))}</h2></div>
            <div class="stage ${settings.controlStyle === 'bubbly' ? 'stage-bubbly' : ''}" id="tbStage">${tbCardPreviewHtml(tbPresetLayout(settings.toolbarPreset || 'default'))}</div>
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
                <div class="tpv ${v === 'bubbly' ? 'bubbly' : 'clean'}"><div class="tctrl">${previewControls(v)}</div></div>
              </button>`).join('')}
            </div>
          </section>
        </div>`;
    } else if (page === 'appearance') {
      const themes = [
        ['ion', 'theme_ion', 'theme_ion_d', '#070613', '#111026', '#1B193C', '#F5F5F7', '#A9A9B4', '#5DCCFF', '#9390FF', '#FF7BCB'],
        ['orchid', 'theme_orchid', 'theme_orchid_d', '#120713', '#1D0D20', '#2A1430', '#FFF4FB', '#CDB0C6', '#FF7BC0', '#E56BFF', '#A28BFF'],
        ['arc', 'theme_arc', 'theme_arc_d', '#0A0614', '#130D22', '#1D1533', '#F7F3FF', '#B9AFD0', '#7F9BFF', '#B882FF', '#FF72C2'],
        ['cobalt', 'theme_cobalt', 'theme_cobalt_d', '#050B1A', '#0B152A', '#12213F', '#F2F7FF', '#A9BAD9', '#56C8FF', '#8A96FF', '#E77FD8'],
        ['mint', 'theme_mint', 'theme_mint_d', '#04100C', '#091C16', '#0F2E23', '#F2FFF9', '#9EC9BB', '#3DDC97', '#5FE0D0', '#7AD8FF'],
        ['emerald', 'theme_emerald', 'theme_emerald_d', '#04110B', '#081A13', '#0D2B1F', '#F4FFF8', '#A8CDB9', '#34D399', '#6EE7B7', '#BEF264'],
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
              <div class="app-ver"><span class="vname">${esc(t('about_version'))}</span><span> · </span><span>${esc(t('about_build'))}</span></div>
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
              <div class="licrow"><div><div class="row-title">${esc(t('whats_new_btn2'))}</div><p class="helper">${esc(t('about_version'))} · ${esc(t('about_build'))}</p></div><button class="btn-soft" data-sact="whatsnew">${esc(t('about_changes_view'))}</button></div>
            </section>
          </div>
        </div>`;
    }
    body.innerHTML = html;
    updateProfileUi();
    initSegIndicators(body);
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
  }  function closeLangMenu() { const m = $('#langMenu'); if (m) { m.hidden = true; m.innerHTML = ''; } }
  function renderLangList(query) {
    const list = $('#langList');
    if (!list) return;
    const q = (query || '').toLowerCase().trim();
    const ordered = ENABLED_LANGS.map((c) => LANGS.find((l) => l.code === c)).filter(Boolean).concat(LANGS.filter((l) => !ENABLED_LANGS.includes(l.code)));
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
  function openLangMenu(anchor) {
    const menu = $('#langMenu');
    menu.innerHTML = `<div class="lang-list" id="langList"></div><div class="lang-search"><svg class="ic"><use href="#i-search"/></svg><input id="langSearch" placeholder="${escAttr(t('search'))}" autocomplete="off" spellcheck="false"></div>`;
    menu.hidden = false;
    renderLangList('');
    const k = uiK(); const view = layoutView();
    const r = anchor.getBoundingClientRect();
    const w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(view.w - w - 8, r.right / k - w)) + 'px';
    menu.style.top = Math.max(8, Math.min(view.h - h - 8, r.bottom / k + 6)) + 'px';
    const input = $('#langSearch');
    if (input) setTimeout(() => input.focus(), 0);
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
    stage.innerHTML = tbCardPreviewHtml(tbPresetLayout(settings.toolbarPreset || 'default'));
    stage.classList.toggle('stage-bubbly', settings.controlStyle === 'bubbly');
  }
  function bindSettings() {
    $('#sBack').addEventListener('click', closeSettings);
    $('#sNav').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-page]');
      if (b) renderSettings(b.dataset.page);
    });
    const host = $('#settingsView');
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
          if (out) toast(esc(t('profile_exported')));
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
        settings.controlStyle = b.dataset.val; saveSettings(); applyControlStyle();
        $$('.ctl-tile[data-sact="style"]').forEach((n) => n.classList.toggle('sel', n === b));
        const stage = $('#tbStage'); if (stage) stage.classList.toggle('stage-bubbly', settings.controlStyle === 'bubbly');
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
            const pathNode = $('.folder-path'); if (pathNode) { pathNode.textContent = shortSnapPath(dir); pathNode.title = dir; }
            showSaved();
          }
        } catch (err) { toast(esc(String(err))); }
      }
    });
    $('#langMenu').addEventListener('click', (e) => {
      const opt = e.target.closest('.lang-opt');
      if (!opt || opt.disabled) return;
      settings.language = opt.dataset.code;
      saveSettings();
      closeLangMenu();
      applyLanguage();
      showSaved();
    });
    $('#langMenu').addEventListener('input', (e) => {
      if (e.target.id === 'langSearch') renderLangList(e.target.value);
    });
    host.addEventListener('change', (e) => {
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
        applyUiScale();
        saveSettings();
        showSaved();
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
      applyControlsOpacity();
      saveSettings();
      showSaved();
    });
  }  // ---------------------------------------------------------------- home + window + keys
  function bindHome() {
    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (!b) return;
      currentTab = b.dataset.tab;
      renderHome();
    });
    $('#openFileBtn').addEventListener('click', openFileDialog);
    $('#openFolderBtn').addEventListener('click', openFolderDialog);
    $('#emptyOpenFile').addEventListener('click', openFileDialog);
    $('#emptyOpenFolder').addEventListener('click', openFolderDialog);
    $('#settingsBtn').addEventListener('click', () => openSettings('general'));
    const toolsBtn = $('#toolsBtn');
    if (toolsBtn) toolsBtn.addEventListener('click', showToolsDialog);
    $('#updateBtn').addEventListener('click', showWhatsNew);
    $('#clearContinue').addEventListener('click', () => { showConfirm(t('clear_continue_confirm'), t('clear'), () => { resumeMap = {}; saveResume(); renderHome(); }); });
    const clearRecentBtn = $('#clearRecent');
    if (clearRecentBtn) clearRecentBtn.addEventListener('click', () => { showConfirm(t('clear_recent_confirm'), t('clear'), () => { recentList = []; saveRecent(); renderHome(); }); });
    const recentCards = $('#recentCards');
    if (recentCards) {
      recentCards.addEventListener('click', (e) => {
        const x = e.target.closest('[data-recent-x]');
        if (x) { e.stopPropagation(); recentList = recentList.filter((p) => p !== x.dataset.recentX); saveRecent(); renderHome(); return; }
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
      showConfirm(t('lib_clear_confirm'), t('clear'), () => { library = []; resumeMap = {}; saveLibrary(); saveResume(); renderHome(); });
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
      if (x) { e.stopPropagation(); delete resumeMap[x.dataset.cardX]; saveResume(); renderHome(); return; }
      const card = e.target.closest('[data-card-play]');
      if (card) playPath(card.dataset.cardPlay);
    });
    $('#libraryList').addEventListener('click', (e) => {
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
        showHomeMenu(more.dataset.rowMore, r.right - 190, r.bottom + 4);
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
    const handleDrop = async (paths) => {
      if (!Array.isArray(paths) || !paths.length) return;
      const media = await expandPaths(paths);
      if (!media.length) return;
      if (await openInNewWindowIfNeeded(media)) return;
      await handleFiles(media, { play: true });
    };
    try {
      listen('tauri://drag-enter', () => {
        if (currentMode === 'home' && overlay) overlay.classList.add('is-on');
      }).catch(() => {});
      listen('tauri://drag-over', () => {
        if (currentMode === 'home' && overlay) overlay.classList.add('is-on');
      }).catch(() => {});
      listen('tauri://drag-leave', () => {
        if (overlay) overlay.classList.remove('is-on');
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
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      const code = e.code || '';
      const lk = (e.key || '').toLowerCase();
      const is = (letter) => code === 'Key' + letter.toUpperCase() || lk === letter;
      const ctrlOnly = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
      if (ctrlOnly && !IS_SETTINGS_WINDOW && (code === 'KeyO' || lk === 'o')) { e.preventDefault(); openFileDialog(); return; }
      if (e.key === 'Escape') {
        if (!$('#langMenu').hidden) { closeLangMenu(); return; }
        const pick = document.querySelector('.pb-pick-menu:not([hidden])');
        if (pick) { pick.hidden = true; const pb = pick.closest('.pb-pick')?.querySelector('.pb-pick-btn'); if (pb) pb.setAttribute('aria-expanded', 'false'); return; }
        if ($('#modalRoot').children.length) { closeModal(); return; }
        if (IS_SETTINGS_WINDOW || currentMode === 'settings') { closeSettings(); return; }
        if (P.isFs) { e.preventDefault(); toggleFullscreen(false); return; }
        if (anyOverlayOpen()) { closePopovers(); const qp = $('#queuePanel'); if (!qp.hidden) toggleQueue(false); wakeUi(); return; }
        if (currentMode === 'player' && P.active && settings.spotlightPreferred && $('#playerView').classList.contains('audio-mode') && canSpotlight()) { toggleSpotlight(false); return; }
        if (currentMode === 'player') leavePlayer();
        return;
      }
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
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && is('f')) { e.preventDefault(); if ($('#playerView').classList.contains('audio-mode')) toggleSpotlight(); return; }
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
      if (e.key === 'ArrowUp') { e.preventDefault(); setVolume(P.volume + 5); osd(t('osd_volume', { v: Math.round(P.volume) })); wakeUi(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); setVolume(P.volume - 5); osd(t('osd_volume', { v: Math.round(P.volume) })); wakeUi(); return; }
      if (e.key === ',' || code === 'Comma') { e.preventDefault(); invoke('mpv_simple_command', { command: 'frame-back-step' }).catch(() => {}); wakeUi(); return; }
      if (e.key === '.' || code === 'Period') { e.preventDefault(); invoke('mpv_simple_command', { command: 'frame-step' }).catch(() => {}); wakeUi(); return; }
      if (e.key === '?' || (e.shiftKey && (code === 'Slash' || code === 'Digit7'))) { e.preventDefault(); showShortcuts(); wakeUi(); return; }
      if (is('t')) { e.preventDefault(); const b = $('#tracksBtn'); if (b) b.click(); wakeUi(); return; }
      if (is('r')) { e.preventDefault(); P.loop = P.loop === 'off' ? 'all' : 'off'; renderQueue(); renderMoreMenu(); osd(t(P.loop === 'all' ? 'loop_all' : 'loop_off')); wakeUi(); return; }
      if (is('m')) { e.preventDefault(); toggleMuted(); wakeUi(); return; }
      if (is('f')) { e.preventDefault(); toggleFullscreen(); wakeUi(); return; }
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
      if (!e.target.closest('#qItemMenu') && !e.target.closest('[data-qmore]')) closeQueueItemMenu();
      if (P.active && !e.target.closest('.popover, .ctx-menu, #tracksBtn, #speedBtn, #ccBtn, #moreBtn, #aoMoreBtn, #queueBtn, #queuePanel, .toast')) closePopovers();
    });
    window.addEventListener('beforeunload', () => { try { saveProgress(true); saveAll(); } catch {} });
  }

  async function saveWindowBounds() {
    if (!appWindow || !settings.rememberWindow || winMode !== 'normal' || currentMode === 'settings' || customWindowSize) return;
    try {
      const s = await appWindow.outerSize();
      if (s.width < WIN_MIN_W || s.height < WIN_MIN_H) return;
      const p = await appWindow.outerPosition();
      store.set('reyna.window', { w: s.width, h: s.height, x: p.x, y: p.y });
    } catch {}
  }
  async function restoreWindowBounds() {
    if (!appWindow) return;
    await setWindowMinSize(WIN_MIN_W, WIN_MIN_H);
    if (!settings.rememberWindow) return;
    const b = store.get('reyna.window', null);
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
        try { await appWindow.startResizeDragging(dir); } catch {}
      });
      wrap.appendChild(h);
    });
    document.body.appendChild(wrap);
  }
  async function initSettingsWindow() {
    document.documentElement.classList.add('settings-window');
    document.body.classList.add('settings-window');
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
    renderSettings(QUERY.get('page') || 'general');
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
      clearTimeout(settingsResizeSync);
      settingsResizeSync = setTimeout(syncFullscreenState, 120);
    });
    try {
      await listen('settings-page', (evt) => {
        closeModal(); closeLangMenu();
        renderSettings((evt && evt.payload) || 'general');
        replaySettingsEnter();
      });
      await listen('settings-changed', (evt) => {
        const raw = evt && evt.payload;
        if (!raw || typeof raw !== 'object') return;
        settings = Object.assign({}, DEFAULT_SETTINGS, settings, raw);
        normalizeSettings();
        applyTheme(); applyControlsOpacity(); applyUiScale();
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
      if (btn) {
        const k = uiK(); const view = layoutView(); const r = btn.getBoundingClientRect();
        const w = menu.offsetWidth, h = menu.offsetHeight;
        menu.style.left = Math.max(8, Math.min(view.w - w - 8, r.right / k - w)) + 'px';
        menu.style.top = Math.max(8, Math.min(view.h - h - 8, r.bottom / k + 6)) + 'px';
      }
    }
  }
  async function init() {
    await loadSettingsFile();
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
    applyStaticI18n();
    bindHome(); bindPlayer(); bindSettings(); bindModalRoot(); bindWindowControls(); bindKeyboard(); bindDocument();
    restoreWindowBounds();
    let resizeIdleTimer = 0, moveIdleTimer = 0;
    const beginResizeFx = () => {
      document.documentElement.classList.add('is-resizing');
      clearTimeout(resizeIdleTimer);
      resizeIdleTimer = setTimeout(() => {
        document.documentElement.classList.remove('is-resizing');
        applyAudioLayout();
        repositionOpenPopovers();
        repositionQueueItemMenu();
        saveWindowBounds();
        syncFullscreenState();
        if (!IS_SETTINGS_WINDOW && appWindow && typeof appWindow.isMaximized === 'function') {
          appWindow.isMaximized().then((m) => { if (m && !P.isFs) toggleFullscreen(true); }).catch(() => {});
        }
      }, 140);
    };
    const finishMoveFx = () => {
      clearTimeout(moveIdleTimer);
      moveIdleTimer = setTimeout(() => { saveWindowBounds(); repositionOpenPopovers(); repositionQueueItemMenu(); }, 140);
    };
    if (appWindow) {
      try { if (appWindow.onResized) appWindow.onResized(beginResizeFx); } catch {}
      try { if (appWindow.onMoved) appWindow.onMoved(finishMoveFx); } catch {}
    }
    setupMpvEvents();
    setupUpdaterEvents();
    setupToolEvents();
    bindDragDrop();
    updateSkipLabels();
    if (PREVIEW && !recentList.length) recentList = library.map((i) => i.path).slice(0, 6);
    await pruneMissingFiles();
    renderHome();
    window.addEventListener('resize', beginResizeFx);
    try {
      const files = await invoke('startup_files');
      if (files && files.length) await handleFiles(files, { play: true });
    } catch {}
    if (PREVIEW) {
      const qs = location.search;
      if (qs.includes('demo=player')) demoPlayer(qs.includes('queue=1'));
      else if (qs.includes('demo=audio')) demoAudio(qs.includes('spotlight=1') || qs.includes('spotlight'));
      else if (qs.includes('demo=settings')) openSettings((qs.match(/page=(\w+)/) || [])[1] || 'general');
    }
    setTimeout(() => checkForUpdates(false), 1800);
    setInterval(() => checkForUpdates(false), 10 * 60 * 1000);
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