# Windows installer UX precedents for Reyna

Research date: 22 December 2026. Scope: NSIS and Tauri on Windows, with real product examples. All source links were accessed on this date. Hyphens in URLs are percent encoded.

## Summary

* Native Windows installers stay visually conservative. The strongest precedent is a short wizard with native controls, dark brand artwork, one language choice, one folder choice, clear progress, and a launch option on Finish.
* Language selection belongs before the wizard. Detect the Windows display language, show a compact text list only when needed, remember the result, and let Reyna change language later in settings.
* A fully dark MUI2 wizard is a custom skin, not a color switch. Reyna should either keep native controls with dark artwork or budget for a custom template and accessibility testing.

## 1. First run language selection

Windows calls this the user's UI display language, not the regional format. The Microsoft recommended API is GetUserDefaultUILanguage, which Inno Setup uses by default.

* NSIS resolves the language from the user's Windows UI language: exact match first, then primary language, then the first language in the script. MUI_LANGDLL_DISPLAY shows a picker before any wizard page. MUI_LANGDLL_REGISTRY_ROOT, MUI_LANGDLL_REGISTRY_KEY, and MUI_LANGDLL_REGISTRY_VALUENAME save the choice, and a saved choice hides the picker unless MUI_LANGDLL_ALWAYSSHOW is defined.
* Tauri uses the OS language by default and falls back to the first configured language. Setting displayLanguageSelector to true shows a selector before installer windows when more than one language is configured. The stock Tauri template saves the result under HKCU and does not define ALWAYSSHOW, so later runs reuse the saved choice.
* The stock NSIS picker, also used by Tauri, is a sorted drop down list with OK and Cancel. It has no flag icons and no dedicated search field. Inno Setup likewise uses a separate Select Language dialog, defaults to the Windows UI language, shows it when several languages exist, and reuses the language of a previous installation.
* VLC presents a language drop down and OK before its Welcome page.
* NSIS loads display strings for the chosen language at startup, and $LANGUAGE can only change in .onInit. Changing language after the wizard opens requires a restart or a custom template. Do not offer a live in wizard language switch on stock NSIS.
* Use native language names, skip flag icons because flags map poorly to languages, and skip search until the list exceeds roughly 12 to 15 languages. A search box or inline list means a custom page and extra maintenance.

## 2. Dark theme and branded imagery

The app being dark does not make its installer dark. Successful products mostly put brand artwork inside native wizard controls.

<table>
<thead>
<tr><th>Product</th><th>Observed pattern</th><th>Takeaway</th></tr>
</thead>
<tbody>
<tr><td>VLC</td><td>NSIS Welcome and Finish sidebar image plus vlc.ico, with native wizard controls.</td><td>Brand artwork on native controls is proven for a video player.</td></tr>
<tr><td>OBS Studio</td><td>NSIS header and Welcome/Finish bitmaps plus the OBS icon; pages are Welcome, License, Directory, Progress, Finish.</td><td>Dark brand art can carry identity without darkening every control.</td></tr>
<tr><td>VS Code</td><td>Standard Inno Setup wizard with License, Destination, Start Menu, Tasks, Ready, Install, and Finish pages, despite a dark editor.</td><td>The product theme does not dictate installer chrome.</td></tr>
<tr><td>Riot Client</td><td>A 2026 setup guide shows a dark branded setup window with install location and progress.</td><td>Full dark usually means a custom shell, not stock MUI2.</td></tr>
<tr><td>Spotify</td><td>A small progress window followed by automatic launch, per Spotify Community documentation.</td><td>A minimal progress flow works when there are no setup decisions.</td></tr>
</tbody>
</table>

OBS's installer review is instructive. Its author tried dark background variations, disliked the dark theme concept, and kept the banner images and icon. For Reyna, dark artwork in native chrome is the lower risk route. A full dark setup is a different artifact with its own layout, control, high contrast, and focus state work.

## 3. Wizard sequence and button labels

Microsoft's Win32 setup guidance was written for Windows 7 but remains sound in principle. It recommends removing unnecessary pages, requiring explicit license consent, labeling the commit button Install instead of Next, always showing progress, disabling Back and Next during installation, keeping Cancel responsive, and advancing automatically when a step completes.

<table>
<thead>
<tr><th>Step</th><th>Verdict</th><th>Notes</th></tr>
</thead>
<tbody>
<tr><td>Language selector</td><td>Before the wizard, first run</td><td>Prefill from Windows UI language or saved choice. It is a dialog, not a wizard page.</td></tr>
<tr><td>Welcome</td><td>Optional</td><td>Useful as the home for the 164x314 sidebar artwork and a short version or scope note. Microsoft recommends removing a pure Welcome page.</td></tr>
<tr><td>License</td><td>Only if required</td><td>Gate Next until explicit consent, or use an Agree and Install action. Do not preselect acceptance.</td></tr>
<tr><td>Directory</td><td>Keep</td><td>Prefill a sensible per user path and remember the previous folder on reinstall.</td></tr>
<tr><td>Components, Start Menu, Tasks</td><td>Usually skip</td><td>Include only real choices. Put desktop shortcut and Run Reyna on Finish.</td></tr>
<tr><td>Ready to Install</td><td>Skip</td><td>Label the last decision page's button Install and go straight to progress.</td></tr>
<tr><td>Progress</td><td>Always</td><td>Show a determinate bar and status. Disable Back and Next, keep Cancel responsive, and advance on success.</td></tr>
<tr><td>Finish</td><td>Always</td><td>Run Reyna checked by default. Desktop shortcut is a secondary option. Finish closes setup and launches the app.</td></tr>
</tbody>
</table>

* Tauri stock order: Welcome, License when configured, install scope when set to both, reinstall page only when a prior install exists, Directory, Start Menu only when startMenuFolder is configured, Progress, Finish. Finish offers a desktop shortcut and Run app. The stock template disables the automatic jump to Finish, so users must click through from the completed progress page. Reyna should turn automatic advance back on.
* VLC uses Language, Welcome, License, Components, Directory, Progress, Finish. OBS Studio uses Welcome, License, Directory, Progress, Finish. Both confirm that Components is optional while a license page is common.
* Button vocabulary should stay plain: Back and Next while deciding, Install at the commit, Cancel during progress, Finish at completion. Avoid asking users to click Next after files are already installed.

## 4. NSIS Modern UI 2 capabilities and limits

<table>
<thead>
<tr><th>Capability</th><th>What MUI2 and Tauri provide</th><th>Limits and gotchas</th></tr>
</thead>
<tbody>
<tr><td>Header image</td><td>MUI_HEADERIMAGE plus MUI_HEADERIMAGE_BITMAP, recommended 150x57. MUI_HEADERIMAGE_RIGHT moves it right, with an RTL variant. Tauri exposes headerImage.</td><td>This is the inner page header. Welcome and Finish use the 164x314 bitmap instead. Stretch defaults to FitControl. Test 100, 150, and 200 percent scaling.</td></tr>
<tr><td>Welcome and Finish image</td><td>MUI_WELCOMEFINISHPAGE_BITMAP, recommended 164x314. Tauri exposes sidebarImage.</td><td>Only these two pages show it. If Welcome is removed, it appears only on Finish. Supply BMP artwork.</td></tr>
<tr><td>Installer icon</td><td>MUI_ICON and MUI_UNICON. Tauri exposes installerIcon and uninstallerIcon.</td><td>Unset Tauri values fall back to stock NSIS artwork. Provide an .ico with several sizes.</td></tr>
<tr><td>Colors</td><td>MUI_BGCOLOR and MUI_TEXTCOLOR cover the header, Welcome, and Finish. Separate defines color the license box, directory field, progress log, and progress bar. Tauri config has no color keys.</td><td>There is no global dark mode. Buttons, check boxes, tree views, and scrollbars follow Windows visual styles. SetCtlColors may be ignored on themed controls. Full dark needs a custom template plus a skinning plugin such as UltraModernUI or a custom UI.</td></tr>
<tr><td>Custom pages</td><td>Page custom between MUI macros, built with nsDialogs and pre, show, and leave callbacks. A pre callback can skip the page with Abort.</td><td>Tauri config and installer hooks do not add arbitrary wizard pages. Use a custom .nsi template. Every extra page needs translation and testing.</td></tr>
<tr><td>Languages</td><td>MUI_LANGUAGE loads NSIS language files into one installer. LangDLL provides the pre wizard picker and registry persistence. Tauri exposes languages, displayLanguageSelector, and customLanguageFiles.</td><td>Tauri defaults to English only and shows the selector only with more than one language. MUI_LANGDLL_ALLLANGUAGES bypasses ANSI codepage filtering. Prefer Unicode builds.</td></tr>
<tr><td>DPI</td><td>Tauri's template declares DPI awareness with PerMonitorV2. MUI bitmap stretch modes help with custom scaling.</td><td>Bitmaps can blur at 150 or 200 percent. Check header, sidebar, and icon rendering on a scaled display.</td></tr>
</tbody>
</table>

## 5. Recommendations for Reyna's installer

1. Keep the language choice before the wizard. Configure all Reyna languages, enable displayLanguageSelector, let the Windows display language choose the default, save the selection, and let Reyna's settings change it later. Use native language names in the stock drop down, with no flags and no search field.
2. Ship a short flow: branded Welcome, License only if legally required, Directory, Progress, Finish. Skip Components, Start Menu folder, install scope, and Ready to Install. Turn automatic advancement from Progress to Finish back on.
3. Keep native MUI2 controls for the first release and invest in dark brand artwork instead: a 150x57 header, a 164x314 Welcome and Finish image, and a proper Reyna icon. If a fully dark wizard is mandatory, treat it as a separate custom template project with high contrast and keyboard testing.
4. Use plain labels and defaults: Next while deciding, Install on the final decision page, Cancel during progress, Finish at the end. Have Run Reyna checked by default on Finish, with the desktop shortcut as a clearly secondary choice.
5. Default to a per user install so no administrator prompt appears, keep Directory with a prefilled path that is remembered, and defer file associations, default player prompts, codec options, and other preferences to Reyna's first run.

## Sources

* NSIS Modern UI 2 documentation: https://nsis.sourceforge.io/Docs/Modern%20UI%202/Readme.html
* NSIS language selection, LangDLL, $LANGUAGE, and pages: https://nsis.sourceforge.io/Docs/Chapter4.html
* NSIS LangDLL dialog resource, sorted drop down list: https://github.com/nsis%2Ddev/nsis/blob/master/Contrib/LangDLL/resource.rc
* NSIS MUI language picker implementation: https://github.com/nsis%2Ddev/nsis/blob/master/Contrib/Modern%20UI%202/Localization.nsh
* NSIS codepage filtering: https://nsis.sourceforge.io/Why_does_the_language_selection_dialog_hide_some_languages
* Tauri Windows installer guide: https://v2.tauri.app/distribute/windows%2Dinstaller/
* Tauri configuration reference: https://v2.tauri.app/reference/config/
* Tauri stock NSIS template: https://raw.githubusercontent.com/tauri%2Dapps/tauri/dev/crates/tauri%2Dbundler/src/bundle/windows/nsis/installer.nsi
* Tauri selector requires multiple languages: https://raw.githubusercontent.com/tauri%2Dapps/tauri/tauri%2Dcli%2Dv2.13.0/crates/tauri%2Dbundler/src/bundle/windows/nsis/mod.rs
* Inno Setup language detection: https://jrsoftware.org/ishelp/topic_setup_languagedetectionmethod.htm
* Inno Setup language dialog: https://jrsoftware.org/ishelp/topic_setup_showlanguagedialog.htm
* Inno Setup previous language: https://jrsoftware.org/ishelp/topic_setup_usepreviouslanguage.htm
* Inno Setup native language names: https://jrsoftware.org/ishelp/topic_languagessection.htm
* Microsoft Setup guidance: https://learn.microsoft.com/en%2Dus/windows/win32/uxguide/exper%2Dsetup
* VLC Windows setup steps: https://docs.videolan.me/vlc%2Duser/desktop/3.0/en/gettingstarted/setup/windows.html
* VLC NSIS script: https://raw.githubusercontent.com/videolan/vlc/master/extras/package/win32/NSIS/vlc.win32.nsi.in
* OBS installer design discussion: https://github.com/obsproject/obs%2Dstudio/pull/2820
* OBS NSIS installer script: https://raw.githubusercontent.com/obsproject/bouf/master/extra/nsis/mp%2Dinstaller.nsi
* VS Code Windows setup, Inno Setup: https://code.visualstudio.com/docs/setup/windows
* VS Code installer page walkthrough: https://docs.cse.lehigh.edu/vscode/installing%2Dvscode%2Dwin
* Riot Client setup guide: https://sports360news.com/en/esports/installing%2Dthe%2Driot%2Dgames%2Dlauncher/11144680
* Spotify Windows installation flow: https://community.spotify.com/t5/FAQs/Installing%2DSpotify/ta%2Dp/4831284
* NSIS SetCtlColors and visual styles: https://nsis.sourceforge.io/Reference/SetCtlColors
* NSIS UltraModernUI skinning: https://nsis.sourceforge.io/UltraModernUI
