# Bottom control bar and toolbar editor UX

Research notes for the video player's bottom control bar and toolbar customization dialog. Rules come first, evidence second. Bracketed numbers map to the source URLs at the end.

## 1. Three lane layout
Goal: the center cluster's midpoint sits on the bar's horizontal midpoint for any left or right content, and each side cluster hugs its edge.

| Pitfall | Cause | Fix | Src |
|---|---|---|---|
| Center drifts left or right | flex `justify-content: space-between` centers the middle item in the leftover space between the sides, not in the bar | use the three-track grid below | [27] |
| Center drifts when one side is wide | bare `1fr` equals `minmax(auto, 1fr)`; a side item's min-content size raises that track's floor, so the two side tracks become unequal | `minmax(0, 1fr)` on both side tracks and `min-width: 0` on both lane wrappers | [24][25] |
| Center collides or side items spill | both side lanes want more than `(bar width - center width) / 2` | drop the lowest-priority side controls into More with container queries before collision; never wrap the bar | [16][23] |
| Notch or safe area shifts the center | asymmetric `padding-left` and `padding-right` moves a "centered" track off the viewport midpoint | use one symmetric edge value on both sides: `max(gutter, env(safe-area-inset-left), env(safe-area-inset-right))` | [26] |
| Pill gaps or overflow at edges | bar padding, per-cluster pill backgrounds and negative margins stack surfaces at the edge | one surface owner: the bar owns a full-bleed scrim and clusters stay bare, or the cluster pill sits inside the gutter with no margin and `box-sizing: border-box` | [16] |

```css
.bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  --edge: max(16px, env(safe-area-inset-left), env(safe-area-inset-right));
  padding-inline: var(--edge);
}
.lane-left   { justify-self: start; min-width: 0; }
.lane-right  { justify-self: end; min-width: 0; }
.lane-center { display: flex; justify-content: center; }
```

- Left lane uses `justify-self: start` and right lane uses `justify-self: end`; edge alignment comes from the grid, and the gutter comes only from bar padding [15].
- Side lanes are wrappers with `min-width: 0`. When a side cluster no longer fits, remove its lowest-priority item into More instead of clipping it. Clipping is not a fix because it also cuts focus rings and tooltips, and hover or focus content must stay visible and hoverable [10].
- Prefer no pill per cluster. Apple's toolbar guidance prefers symbols without borders because the container already provides grouping, and warns against extra toolbar backgrounds [16]. If a cluster needs a surface, keep the bar surface full-bleed and end the pill at the gutter, never past it.
- Optical centering: after the cluster box is centered, balance the glyph inside its wrapper. Asymmetric icons such as the play triangle carry more visual weight at the flat edge and look left-heavy when centered by bounding box; nudge the play glyph 1 to 2 px toward its point at 24 px, keep the wrapper geometry unchanged, and check at real size [17][18].
- Center means the center of the player surface, excluding any side panel, and the grid tracks must include the bar's own padding box, not the viewport width.

## 2. Control consistency

| Form | Use for | Rules | Src |
|---|---|---|---|
| Bare icon (standard or subtle) | frequent actions in a dense bar: play/pause, skip, volume, fullscreen | no persistent container; the toolbar is the group; show a hover or focus tile; always pair with a tooltip and an accessible name | [11][14][16][22][23] |
| Rounded square tile (filled, tonal or outlined) | toggles and stateful buttons: captions on, repeat, PiP, active state | pick one shape family; for toggles use the outlined icon when unselected and filled when selected; equal-importance buttons get equal size; 40 px is the Material default, 32 px the dense tier | [11][12][22] |
| Pill with value or label | value and menu controls: speed `1x`, quality, caption language, audio track | label only what needs reading; do not scatter pills among bare icons at the same priority; keep text-labeled actions spaced apart from symbol-only actions | [13][16][22] |
| Connected group or split/menu button | tightly related steps or value plus menu: speed stepper, zoom, aspect ratio | one shared container; a split button is one dominant action plus a menu, and the dominant action is not repeated in the menu; a menu button only opens a menu | [13][22] |

Speed control with two chevrons and a `1x` value:

- Build it as one composite pill, not three loose widgets: `chevron-down | 1x | chevron-up` inside one rounded container using the same height as the icon tiles (40 px; expand hit areas to at least 44 px on touch, and never below 24 px) [7][8][12].
- Structurally this is a standard button group holding two icon buttons and one text button, so it inherits the same shapes and press behavior as the rest of the bar [13]. Let the value open the preset menu; let each chevron step to the previous or next preset and disable it at the minimum or maximum.
- Keep the surface neutral (standard, outlined, subtle or transparent) so it does not compete with the primary action; Fluent reserves stronger emphasis for primary buttons and tells you to use outline, subtle or transparent when many minor actions sit together [22].
- Use the same icon family, 20 to 24 px icon size and stroke weight as neighboring icons, tabular numerals, and a fixed value min-width so the pill does not resize when `1x` changes to `1.25x` [11][17].
- Name each zone for assistive tech: "Slower", "Playback speed 1x, open menu", "Faster"; toggle-style buttons should convey both current state and the action [22][23].
- Across the whole bar, size and spacing follow Fitts's law: acquisition time depends on target size and distance, so keep the most frequent targets large and do not cram adjacent hit zones [5][7].

## 3. Default control density

What current players carry in the bottom bar:

| Player | Default bottom bar | Src |
|---|---|---|
| YouTube desktop | 7 documented action targets: play/pause, next, volume, captions, settings, miniplayer, fullscreen, plus scrubber and time; captions, speed and miniplayer have documented shortcuts | [32][33] |
| mpv (default OSC, `bottombar`) | Menu, playlist previous/next, chapter previous/next, play/pause, volume, subtitle track, audio track, fullscreen (about 10 buttons), plus seek bar, title and two clocks | [29] |
| VLC 3 desktop | Play/pause, previous, stop, next, fullscreen, extended settings, playlist, repeat, random (9 buttons), plus volume slider and seek bar | [30] |

Observed range is 7 to 10 action targets. For a general-purpose player, cap the default bar tighter:

| Tier | Controls | Rationale |
|---|---|---|
| Center, primary | Play/Pause, rendered larger or more prominent when it is the main action | Material sizes create hierarchy; keep play equal to its peers when all actions have equal importance [12] |
| Left, transport | Scrubber with elapsed and total time, previous/next, or skip back/forward when no playlist exists | Users must easily start, stop and restart playback; transport anchors the leading side [1][16] |
| Right, view and utility | Volume/mute, captions toggle, speed pill, fullscreen; More (three dots) as the last item when anything overflows | Important items and the More menu belong on the trailing edge [16] |
| More menu | Quality, audio track, subtitle styling, aspect ratio, loop, screenshot, file info, settings, plus every item displaced by a narrow width | Prioritize less important actions here; do not create it unless needed [4][16] |

- Budget: 6 to 8 action targets plus scrubber and time in the default bar. Group by function and frequency, with at most three groups; too many groups makes a toolbar cluttered [16][23].
- Keep speed as the composite pill in the right lane. If the bar is too narrow, move the whole pill into More before dropping captions or fullscreen.
- More choices increase decision time, and progressive disclosure defers rare or advanced options to a secondary surface [4][6].
- Overflow never wraps to a second row: Fluent turns the last option into an overflow menu button, and Apple collapses items into the system overflow menu as the window narrows [16][23]. Menu rows in More show icon plus text label [23].
- Every toolbar action must also exist as a command outside the toolbar, because users can hide or customize the bar [16].
- Touch and pointer floor: 24 by 24 px minimum with spacing when smaller, 44 by 44 px for enhanced accessibility; a docked player bar should use 40 px visual tiles with 44 px hit areas [7][8].

## 4. Auto hide while playing

| State or event | Rule | Evidence |
|---|---|---|
| Playing, pointer stops moving | Keep controls for about 3 s (2.5 to 3 s) after the last input, then fade over 150 to 200 ms | YouTube's overlay default is about 3 s per third-party player docs [34]; mpv's fade duration is 200 ms [28] |
| Any input: pointer move, key, wheel, tap on video | Show immediately (feedback within 0.1 s) and restart the timer | NN/g timing rules [2]; mpv visibility `auto` shows on mouse move [28] |
| Paused, ended, buffering, scrubbing, or keyboard focus inside the bar | Never hide. Content exposed by click or tap stays until the user clicks or taps outside | NN/g click and tap rules [2] |
| Pointer over the control bar, or any menu, popover or tooltip open | Do not run the hide timer; restart it only after the pointer leaves the bar or the overlay closes | click-exposed content stays until outside dismissal [2] |
| Playback resumes or unpauses | Show controls and start a full timeout on resume; never hide at the moment of resume | derived from YouTube's 3 s idle window [34] and click-exposed persistence [2] |
| Pointer leaves the player surface while playing (desktop) | Hide immediately, no 3 s wait, if no menu is open; the cursor may hide separately | mpv deadzone hides the OSC immediately and cursor autohide defaults to 1000 ms [28] |
| Touch: tap the video while playing with controls visible | Hide immediately on that tap; tap again to show and restart the timer; with controls hidden, show them for the full delay | YouTube tap controls and timer [33][34] |
| User setting | Offer 1 s, 3 s, 5 s, 10 s and Never (or a seconds field); default 3 s. Do not copy mpv's 500 ms default for a general audience | YouTube offers timed hide in its accessibility player [33]; IINA exposes "Auto hide after [ ] s" [35]; mpv uses 500 ms [28] |

Player teardown notes: VLC exposes a "Hide cursor and fullscreen controller after x milliseconds" preference [31]. IINA's On Screen Controller panel has an "Auto hide after [ ] s" field, with layouts that overlap the video and auto-hide after inactivity [35]. PotPlayer has "Auto hide main window skin while video screen is active" under Preferences, General, Skins, and users ask other players to copy its fullscreen-only hiding [36][37].

Implementation rules:

- Timer resets on every pointer move, key press, wheel and tap; repeated reset should not restart the fade if controls are already visible [2][28].
- Prefer hiding controls with the cursor as one unit when the pointer is idle over the video; keep a separate 1000 ms cursor timeout only if needed [28][31].
- Respect `prefers-reduced-motion` and skip the fade for users who request reduced motion; never auto-hide in a "controls always visible" accessibility mode [33][35].
- When the bar hides, it must not shift the video layout; overlay it and keep keyboard shortcuts and focus restoration working.

## 5. Toolbar customization dialog
| Element | Rule | Src |
|---|---|---|
| Preview frame | Render the production bar component at 1:1 (same grid, lane widths, tile sizes, gaps and overflow rules) inside a frame at real player width. If space forces scaling, scale the whole frame uniformly and never reflow the bar, so centering and overflow stay truthful | [16][23][24] |
| Preview lanes | Show the same three lanes as the live bar on the same `minmax(0, 1fr) auto minmax(0, 1fr)` grid. Give each lane a quiet, slightly different background and a label (Left, Center, Right); keep items as raised tiles above that surface and keep the center lane on the bar midpoint | [15][16][24] |
| Drop targets and feedback | Empty or accepting lanes show ghost slots and highlight only while a dragged item can land. Invalid drops show a not-allowed state and return the item to its origin | [19] |
| Palette and item labels | List every available item with real icon plus short text name, including advanced items hidden by default; add search once the list is long. Recognition beats recall | [3][21] |
| Non-drag alternatives | Every drag action has a click or tap path: "+" to add, up/down or move buttons to reorder, remove button or drag-out to delete. Drag alone fails WCAG 2.5.7 | [9][19] |
| Helper instructions | At most one short line such as "Drag to reorder, or use the arrow buttons." Most people try drag and drop unprompted, so helper text cannot replace handles, drop feedback and button alternatives | [19] |
| Apply, cancel, reset | Preview edits live, Cancel or Undo reverts, Done persists, and Reset restores the default set. Keep each command available as a normal menu action too, since the toolbar can be hidden or customized | [16][19][20][38] |
| Overflow in preview | When a lane exceeds capacity, preview the More bucket explicitly and list what would move there; never preview a second row | [16][23] |

Editor checklist:

- Resize the preview from wide to 320 px with the longest left and right clusters: the center item must stay on the midpoint and extra items must flow to More, not overlap.
- Add, remove and reorder every item using keyboard only and using touch only, with no drag.
- Test with long localized labels and with 200 percent zoom; text must stay readable and targets must remain at least 24 px, ideally 44 px [7][8].
- Keep preview and live bar as one shared component; if they are separate, add a visual regression check at three widths.

## Sources

1. NN/g, Video Usability: https://www.nngroup.com/articles/video-usability/
2. NN/g, Timing Guidelines for Exposing Hidden Content: https://www.nngroup.com/articles/timing-exposing-content/
3. NN/g, Memory Recognition and Recall in User Interfaces: https://www.nngroup.com/articles/recognition-and-recall/
4. NN/g, Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/
5. Laws of UX, Fitts's Law: https://lawsofux.com/fittss-law/
6. Laws of UX, Hick's Law: https://lawsofux.com/hicks-law/
7. W3C WAI, Understanding SC 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
8. W3C WAI, Understanding SC 2.5.5 Target Size (Enhanced): https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html
9. W3C WAI, Understanding SC 2.5.7 Dragging Movements: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
10. W3C WAI, Understanding SC 1.4.13 Content on Hover or Focus: https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html
11. Material Design 3, Icon buttons overview: https://m3.material.io/components/icon-buttons/overview
12. Material Design 3, Icon buttons guidelines: https://m3.material.io/components/icon-buttons/guidelines
13. Material Design 3, Button groups overview: https://m3.material.io/components/button-groups/overview
14. Material Design 3, Toolbars overview: https://m3.material.io/components/toolbars/overview
15. MDN, Box alignment in CSS grid layout: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Box_alignment_in_grid_layout
16. Apple HIG, Toolbars: https://developer.apple.com/design/human-interface-guidelines/toolbars
17. Apple HIG, Icons: https://developer.apple.com/design/human-interface-guidelines/icons
18. Rails Designer, Mathematical and optical alignment in design: https://railsdesigner.com/mathematical-optical-alignment-design/
19. Apple HIG, Drag and drop: https://developer.apple.com/design/human-interface-guidelines/drag-and-drop
20. Apple Support, Customize toolbars on Mac: https://support.apple.com/guide/mac-help/customize-toolbars-mchlb294260e/mac
21. Apple Developer, Working with toolbars: https://developer.apple.com/tutorials/app-dev-training/working-with-toolbars
22. Fluent 2, Button usage: https://fluent2.microsoft.design/components/web/react/core/button/usage
23. Fluent 2, Toolbar usage: https://fluent2.microsoft.design/components/web/react/core/toolbar/usage
24. CSS-Tricks, Preventing a Grid Blowout: https://css-tricks.com/preventing-a-grid-blowout
25. MDN, minmax() CSS function: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/minmax
26. MDN, env() CSS function: https://developer.mozilla.org/en-US/docs/Web/CSS/env
27. Web3Templates, Centered logo navbar: https://web3templates.com/blog/create-center-logo-navbar-css-flexbox-tailwindcss
28. mpv manual: https://mpv.io/manual/master/
29. mpv OSC source, default layouts: https://github.com/mpv-player/mpv/blob/master/player/lua/osc.lua
30. VideoLAN Wiki, VLC for dummies, control buttons: https://wiki.videolan.org/Documentation:VLC_for_dummies/
31. Super User, VLC fullscreen controller hide delay: https://superuser.com/questions/242697/how-do-i-change-how-fast-the-controls-on-vlc-in-full-screen-mode-disappear
32. YouTube Help, Keyboard shortcuts: https://support.google.com/youtube/answer/7631406?hl=en
33. YouTube Help, Play and control videos (Android accessibility player): https://support.google.com/youtube/answer/6087602?hl=en
34. Tweaks for YouTube, features (default 3 s hide): https://inzk.dev/tweaks-for-youtube/features
35. IINA issue 5281, OSC auto-hide setting: https://github.com/iina/iina/issues/5281
36. IINA issue 6522, PotPlayer-like fullscreen hiding: https://github.com/iina/iina/issues/6522
37. VideoHelp forum, PotPlayer auto hide interface: https://forum.videohelp.com/threads/390025-Potplayer-any-way-for-disabling-interface-autohidding
38. MacMost, Mac Basics: Customizing Toolbars: https://macmost.com/mac-basics-customizing-toolbars.html
