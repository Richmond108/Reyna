# Settings UX: Dropdowns, Account Card, Style Tiles, Contrast, Tools Dialogs

**Project:** PlayAria desktop settings · **Date:** 2026-12-20 · **Scope:** dark Windows WebView2 UI.  
**Method:** official design-system guidance, WCAG 2.2, platform docs and real app help pages. Contrast ratios were computed from WCAG relative luminance against the stated dark surfaces.

## 1. Custom select / dropdown in a dark desktop app

Use a menu for actions; use a select, dropdown or combobox when collecting a value ([Fluent 2 menu](https://fluent2.microsoft.design/components/web/react/core/menu/usage), [Fluent 2 dropdown](https://fluent2.microsoft.design/components/web/react/core/dropdown/usage)).

| Part | Rule | Source |
| --- | --- | --- |
| Trigger | 36-40px high, 12px horizontal padding, 13-14px value text, chevron at right. Reference: 32px is the compact desktop menu baseline; 48dp is the touch target; 24x24px is the WCAG floor. | [Material 1 desktop specs](https://m1.material.io/components/menus.html), [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| Menu rows | 36px recommended, 32px minimum on desktop; 48dp only for touch. 8px top/bottom menu padding; 12-16px horizontal row padding. | [Material 1 specs](https://m1.material.io/components/menus.html), [Material 3 specs](https://m3.material.io/components/menus/specs) |
| Hover | Subtle neutral fill, about 6-8% white. Hover treatment is supplemental and need not reach 3:1, but must not erase selected or focus cues. | [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| Selected | Tinted row plus a leading checkmark: two independent cues, not color alone. Checkmark and selected indicator need at least 3:1 against adjacent colors. | [Material 3 lists](https://m3.material.io/components/lists/accessibility), [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| Checkmark | Reserve a fixed leading column (16px icon + 8px gap) so all labels align. Apple places the check next to the label; Material uses a leading check. | [Apple HIG menus](https://developers.apple.com/design/human-interface-guidelines/components/menus-and-actions/menus), [Material 3 lists](https://m3.material.io/components/lists/accessibility) |
| Focus ring | Use `:focus-visible` only: 2px solid outline, 2px outside the edge; if inset, use 3px. Needs 3:1 against adjacent colors and 3:1 change from the unfocused state. Mouse clicks show no ring. | [MDN `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible), [WCAG 2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| When outline is appropriate | Always for keyboard focus; never rely on hover or a color change alone. When the popup is open, the active option needs a visible highlight; focus returns to the trigger on close. | [WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html), [ARIA APG combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) |
| Native select on WebView2 | WebView2 renders with the Edge engine, so native selects use Chromium/OS popups. The native listbox shadow, corners, background and padding cannot be styled, and option CSS is limited. | [WebView2 docs](https://learn.microsoft.com/en-us/microsoft-edge/webview2/), [Microsoft Edge blog](https://blogs.windows.com/msedgedev/2022/05/05/styling-select-elements-for-real/) |
| Stylable native path | Prefer `appearance: base-select` on the select and `::picker(select)` on its popup. This exposes a top-layer, anchor-positioned picker with native select semantics in Chromium 135 and later. Keep a native fallback for older fixed WebView2 runtimes. | [Chrome customizable select](https://developer.chrome.com/blog/a-customizable-select) |
| Fully custom fallback | If building a custom select, implement the APG select-only combobox: `role="combobox"`, `aria-expanded`, listbox/option roles, `aria-selected`, Down/Up/Escape/Enter and typeahead. A custom widget without those is an accessibility regression. | [ARIA APG combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [Microsoft Edge blog](https://blogs.windows.com/msedgedev/2022/05/05/styling-select-elements-for-real/) |

**Dropdown rules**
- Keep the field label visible while the menu is open, disable unavailable items instead of removing them, and support keyboard typeahead ([NN/g dropdown guidelines](https://www.nngroup.com/articles/drop-down-menus/)).
- Avoid dropdowns for very long lists or values users know by heart; typing can be faster ([NN/g dropdown guidelines](https://www.nngroup.com/articles/drop-down-menus/)).

## 2. Profile / account switcher card

Target: one identity block, one primary action, one quiet exit. Everything else belongs behind Manage account.

| Element | Rule | Source |
| --- | --- | --- |
| Surface | One card, 12-16px padding, 8-12px radius, a subtle fill or single hairline. No nested cards. Use fewer borders and de-emphasize secondary elements. | [Refactoring UI](https://refactoringui.com/) |
| Identity row | Avatar 32-40px at left; name at 14px semibold; email or plan at 12px secondary on one truncated line. Not all elements are equal: the identity should carry the most weight. | [Refactoring UI](https://refactoringui.com/), [Obsidian settings](https://help.obsidian.md/settings) |
| Helper text | At most one short status line and only when it adds information, such as "Sync paused" or "Free plan". No welcome paragraph, no repeated email, no feature list. Disclose details on request; provide a message only if necessary. | [NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [Apple HIG action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets) |
| Actions | Primary "Manage account" as filled or tonal button; "Sign out" as a text or tertiary button placed apart. Use one filled button for the most important action and text buttons for the lowest priority. | [Material 3 buttons](https://m3.material.io/components/buttons/guidelines), [Apple HIG alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) |
| Labels | Use specific verb phrases of one to three words: "Manage account", "Sign out", "Sign in". Avoid "OK" and bare "Manage". Obsidian uses "Manage" and "Log out"; Figma uses "Settings" and "Log out". | [Apple HIG alerts](https://developer.apple.com/design/human-interface-guidelines/alerts), [Obsidian settings](https://help.obsidian.md/settings), [Figma accounts](https://help.figma.com/hc/en-us/articles/360041064554-Log-in-add-accounts-or-log-out) |
| Exit placement | Put Sign out last, separated by spacing or a divider, never styled as the primary action. Fluent places dangerous actions last; Refactoring UI prefers spacing over extra borders. | [Fluent 2 menu](https://fluent2.microsoft.design/components/web/react/core/menu/usage), [Refactoring UI](https://refactoringui.com/) |
| Multi-account | Show "Switch account" only if multiple accounts are truly supported. Figma allows up to 10 signed-in accounts and switches without logging out; with one account, do not draw a fake switcher. | [Figma switch accounts](https://help.figma.com/hc/en-us/articles/1500005165741-Switch-between-accounts), [Figma login and logout](https://help.figma.com/hc/en-us/articles/360041064554-Log-in-add-accounts-or-log-out) |
| Signed out | Show one concise value line and a primary "Sign in" button; no disabled Manage button. State why signing in helps and indicate when someone is signed in. | [Apple HIG Sign in with Apple](https://developer.apple.com/design/human-interface-guidelines/sign-in-with-apple) |
| Destructive work | Keep "Delete account" inside Manage account with a confirmation step; do not place it on the summary card. Use confirmation dialogs for serious consequences and offer undo where possible. | [NN/g confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog) |

**Real app patterns:** Obsidian shows username and email with Manage and Log out ([Obsidian help](https://help.obsidian.md/settings)); Spotify puts Log out in the profile menu ([Spotify support](https://support.spotify.com/us/article/how-to-log-out)); Figma uses an avatar/name account menu with Settings and Log out, and Log out signs out only the current account ([Figma help](https://help.figma.com/hc/en-us/articles/360041064554-Log-in-add-accounts-or-log-out)).

**To make the card lighter**
- Delete any helper sentence that repeats the name, email or button label; move plan, storage and billing details into Manage account ([NN/g progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [Refactoring UI](https://refactoringui.com/)).
- Replace a second border or inner panel with 8-12px of spacing, and reduce action weight before adding more decoration ([Refactoring UI](https://refactoringui.com/)).

## 3. Style choice tiles (Clean vs Rounded)

Style choice is a single-choice, mutually exclusive setting, so use real radio semantics and always keep one option selected ([NN/g checkboxes vs radio](https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/)).

| Aspect | Rule | Source |
| --- | --- | --- |
| Radio and title | Top-left on one row: radio first, title immediately to its right, left aligned. Do not center the pair. Radio labels sit right of the input and stay top aligned when text wraps. | [Carbon radio](https://carbondesignsystem.com/building-blocks/core/components/radio-button/guidelines), [Salt selectable card](https://saltdesignsystem.com/salt/patterns/selectable-card) |
| Title alignment | Left-align titles across the whole tile group. Centered labels are harder to compare; left-justified options are easier to scan. | [Salt selectable card](https://saltdesignsystem.com/salt/patterns/selectable-card), [NN/g dropdowns](https://www.nngroup.com/articles/drop-down-menus/) |
| Preview area | Place the preview below the radio/title row, full tile width, with a fixed aspect ratio and equal height across all tiles. Show real controls: a button, input, toggle or sample card in that style. Images should span the card width and stay consistent across the group. | [Salt selectable card](https://saltdesignsystem.com/salt/patterns/selectable-card), [Carbon tiles](https://carbondesignsystem.com/building-blocks/core/components/tile/guidelines) |
| Click target | Make the whole tile one target; clicking anywhere selects. Generous click zones reduce errors. | [Salt selectable card](https://saltdesignsystem.com/salt/patterns/selectable-card), [NN/g radio buttons](https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/) |
| Hover | Highlight the entire tile subtly to signal that it is selectable. Hover is supplemental and not subject to the 3:1 state rule. | [Salt selectable card](https://saltdesignsystem.com/salt/patterns/selectable-card), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| Selected, light treatment | Keep a 1px border in every state and change only fill, dot and border color: filled radio + 8-12% accent tint + slightly lighter 1px border. No 2-3px accent frame. A non-color indicator is mandatory; do not rely on border or color alone. | [Salt selectable card](https://saltdesignsystem.com/salt/patterns/selectable-card), [Material 3 lists](https://m3.material.io/components/lists/accessibility), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| Selected cues | Use the radio dot, a tinted surface and a bolder title or check state. The selected indicator itself needs 3:1 against adjacent colors. | [Material 3 lists](https://m3.material.io/components/lists/accessibility), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) |
| Focus | A `:focus-visible` 2px ring outside the whole tile, not merely a border color change. | [WCAG 2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html), [MDN `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible) |
| Copy | Parallel titles such as "Clean" and "Rounded"; descriptions under six words and similar in length. Labels must be clear, distinct and comprehensive. | [Salt selectable card](https://saltdesignsystem.com/salt/patterns/selectable-card), [NN/g radio buttons](https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/) |

**Tiles rules**
- Offer 2-4 presets at once; decision time rises with the number and complexity of choices ([Laws of UX, Hick's law](https://lawsofux.com/hicks-law/)).
- The selected look should feel quieter than it sounds: the filled radio does the work, the tint confirms it, and the 1px border simply keeps the tile legible. This follows the two-cue rule and the fewer-borders tactic ([Material 3 lists](https://m3.material.io/components/lists/accessibility), [Refactoring UI](https://refactoringui.com/)).

## 4. Secondary text contrast in dark menus

Normal text needs 4.5:1; large text (18pt, or 14pt bold) needs 3:1; thresholds are not rounded ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)). Keyboard shortcuts are still text, so 12-13px shortcuts need 4.5:1 too, against base, hover and selected surfaces ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)).

| Role on menu surface `#1e1e1e` | Token and composited hex | Contrast | Verdict |
| --- | --- | --- | --- |
| Left label, primary | `#f3f3f3` or white at 0.90 | 15.02:1 / 13.73:1 | Use for option labels |
| Right shortcut, default | `rgba(255,255,255,0.60)` -> `#a5a5a5` | 6.77:1 | Recommended, visibly dimmer |
| Right shortcut on `#252526` | `rgba(255,255,255,0.60)` -> `#a8a8a8` | 6.44:1 | Recommended |
| Right shortcut on `#3a3a3a` hover | `rgba(255,255,255,0.60)` -> `#b0b0b0` | 5.24:1 | Still passes |
| Hard floor on `#1e1e1e` family | `rgba(255,255,255,0.50)` -> `#8f8f8f` | 5.15:1 on `#1e1e1e`, 4.93:1 on `#252526`, 4.43:1 on `#333333` | Base only; fails on lighter hover rows |
| Too faint | `rgba(255,255,255,0.45)` -> `#838383` | 4.40:1 on `#1e1e1e` | Fails, do not use |

**Menu text rules**
- Use about 0.82-0.90 white for labels and 0.58-0.62 white for shortcuts; avoid a blanket `opacity` on the whole row, and set the shortcut color explicitly so every state surface can be verified ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)).
- Use the right secondary slot only for real keyboard shortcuts that perform the same action, not for metadata or hints ([Fluent 2 menu](https://fluent2.microsoft.design/components/web/react/core/menu/usage)).
- Recheck the right column against hover and selected fills; on `#333333`, 0.50 white drops to 4.43:1 and fails ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)).
- Disabled items are exempt from contrast, but keep them visible so the menu keeps spatial consistency ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [NN/g dropdowns](https://www.nngroup.com/articles/drop-down-menus/)).

## 5. Tools modal dialogs

| Aspect | Rule | Source |
| --- | --- | --- |
| Structure | One dialog with a header, a body for tools and a footer with at most two actions. Label the dialog with its visible title. | [Material 3 dialogs](https://m3.material.io/components/dialogs/guidelines), [ARIA APG dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| Action rows | Do not center footer buttons. Align actions to the trailing edge: dismissive left, confirming rightmost. Centering or left-aligning the footer disrupts the expected flow. | [Material 3 dialogs](https://m3.material.io/components/dialogs/guidelines), [Atlassian modal](https://atlassian.design/components/modal-dialog/usage), [Apple HIG alerts](https://developer.apple.com/design/human-interface-guidelines/alerts) |
| Button priority | Use dialog text buttons for actions, one primary at most. Disable confirming only until a required choice is made, and never disable Cancel or Back. | [Material 3 dialogs](https://m3.material.io/components/dialogs/guidelines), [Material 3 buttons](https://m3.material.io/components/buttons/guidelines) |
| Back button | For multi-step tools, put the back arrow at the top-left of the header, before the title. Use Close at top-right only when dismissing the whole dialog. Do not put Back in the footer beside Next. | [Material 3 app bars](https://m3.material.io/components/app-bars/guidelines), [Microsoft Learn back navigation](https://learn.microsoft.com/en-us/windows/uwp/ui-input/back-navigation), [Apple HIG toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars) |
| Stacking | Stack footer buttons only when labels are long; put the confirming action above the dismissive one. | [Material 3 dialogs](https://m3.material.io/components/dialogs/guidelines) |
| Focus | On open, move focus inside the dialog. Trap Tab, close on Escape, include a visible close control, and return focus to the trigger on close. | [ARIA APG dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| Backdrop layer | Put `backdrop-filter` on one persistent full-viewport scrim that is a sibling behind the panel. Keep the panel and swapped tool content outside the blur layer, so changing content never recreates the blur. | [MDN `backdrop-filter`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter), [web.dev backdrop-filter](https://web.dev/articles/backdrop-filter) |
| Blur stability | Never animate the blur radius. Animate only `opacity` or `transform` on the panel. Avoid an animated, `opacity < 1` or filtered ancestor around the scrim: it becomes a backdrop root and changes what the blur samples. | [web.dev animations](https://web.dev/articles/animations-and-performance), [MDN backdrop root](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter) |
| Over playing video | Avoid `backdrop-filter` over moving video or animation; the browser re-samples the backdrop every frame and can stutter in Chromium, especially in the top layer. Use a solid scrim or pause/freeze the video under the modal. | [Chromium issue 473056837](https://issues.chromium.org/issues/473056837), [web.dev backdrop-filter](https://web.dev/articles/backdrop-filter) |
| Fallback and cost | Wrap the effect in `@supports (backdrop-filter: none)` and use a solid or semi-opaque scrim otherwise. `backdrop-filter` can harm performance, so test it before shipping. | [web.dev backdrop-filter](https://web.dev/articles/backdrop-filter) |
| Content switching | Keep the dialog mounted across steps; update title and body in place, then move focus to the new title or first control instead of reopening the dialog. | [ARIA APG dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |

**Dialog rules**
- Centered action rows: remove them. Center an icon, illustration or tool preview if desired, but keep footer actions right-aligned and in consistent order ([Atlassian modal](https://atlassian.design/components/modal-dialog/usage), [Material 3 dialogs](https://m3.material.io/components/dialogs/guidelines)).
- Backdrop stability is structural: one scrim outside swapped content, one blur layer, no animated blur, no blur over playing media, and a solid fallback ([MDN `backdrop-filter`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter), [Chromium issue 473056837](https://issues.chromium.org/issues/473056837), [web.dev backdrop-filter](https://web.dev/articles/backdrop-filter)).
