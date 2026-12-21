# Reyna Terms — Licence and Third-Party Services Notice

**Effective date:** 21 December 2026
**Applies to:** Reyna 0.1.20 (Windows x64) and the repository at
<https://github.com/Richmond108/Reyna>

This is a short, plain-language notice — **not a standalone EULA and not a
click-through contract**. Reyna is free software; its licence already governs
use, copying, modification and distribution. Nothing in this document restricts
your rights under the GNU GPL, and if anything here appears to conflict with
the GPL for GPL-covered code, the GPL prevails. This is general information,
not legal advice.

## 1. Licence and no warranty

Reyna is licensed under the **GNU General Public License, version 3 or (at your
option) any later version** (GPL-3.0-or-later). You may use, study, share,
modify and redistribute it under the terms of that licence. The full text is in
[LICENSE](../LICENSE) and [licenses/GPL-3.0.txt](../licenses/GPL-3.0.txt).

Copyright (C) 2026 Richard *(placeholder holder; full legal name to be
confirmed)*.

Reyna is distributed **WITHOUT ANY WARRANTY**, express or implied, including
but not limited to the warranties of merchantability, fitness for a particular
purpose and non-infringement. To the extent permitted by law, the authors and
copyright holders are not liable for any damages arising from the use of Reyna
or its components. See GPLv3 §§15–16.

Reyna bundles separate third-party executables and incorporates third-party
libraries and assets under their own licences. Those components remain under
their respective licences and copyrights; see
[THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md),
[licenses/](../licenses/README.md) and [SOURCE-OFFER.md](../SOURCE-OFFER.md).
Nothing in this notice changes those licences or limits their rights.

## 2. Your responsibilities — content and online sources

Reyna is a local media player. It does not host, provide or distribute media
content, and it is **not affiliated with, endorsed by or sponsored by** YouTube,
Google, OpenAI, FFmpeg, mpv, yt-dlp, Hugging Face, Microsoft or any other
third-party service or project. Third-party names and trademarks belong to
their respective owners.

You are responsible for:

- making sure you have the legal right and permission to open, play, record,
  save, copy, snap, trim, transcribe, set as wallpaper or otherwise use any
  file, URL, stream, frame or transcript;
- complying with copyright law, neighbouring-rights law and the terms of any
  website or service you access;
- having consent and a lawful basis to record or transcribe any audio, voice
  or conversation.

Many websites restrict downloading or reproducing content. For example,
YouTube's Terms of Service permit downloads only in limited cases (such as your
own uploads through YouTube Studio or permitted offline viewing in YouTube's
apps). Do not use Reyna's optional online features to infringe copyright or
breach site terms.

**Optional online URL playback** is user-initiated and provided on a
best-effort basis. It depends on third-party open-source tools (mpv, FFmpeg,
yt-dlp) and on websites that may change or block access without notice. Reyna
does not support DRM-protected services, paywall or access-control bypassing,
or browser-cookie extraction, and does not promise ad-free playback, "100%
legal" use, accuracy or continued availability. Use it only with content you
own, have permission to use, or may use under applicable law.

**Snapshots, copied frames, transcripts and wallpaper** are copies or derived
works of the media you open. Only capture or reuse content you are entitled to
copy. Copying a frame places it on the Windows clipboard, where clipboard
history or cloud sync (if enabled on your PC) may keep or sync a copy. Setting a
frame as wallpaper keeps it as your desktop background until you change it.

**Transcription** runs locally on your device using whisper.cpp and an
open-source Whisper model. It is provided as-is, may contain errors, omissions
or hallucinated text, and its accuracy varies with language, accent, audio
quality and model. Review transcripts before relying on or publishing them.
Rights in the source audio/video and in any transcript remain with their
respective owners.

## 3. Network use, privacy and third-party services

Reyna uses the network in limited ways described in
[PRIVACY.md](PRIVACY.md): automatic update checks against GitHub Releases
(about 0.9 seconds after startup, every 2 minutes while running, on window
focus/visibility, and when About is opened; currently with no in-app off
switch), optional first-use transcription downloads from GitHub and Hugging
Face, optional online playback requests to the sites you choose, and possible
WebView2 bootstrapper/update traffic with Microsoft. GitHub, Hugging Face,
Microsoft, YouTube/Google and sites you visit operate under their own terms and
privacy policies; Reyna does not control them and does not receive their logs.

By using an optional online feature you are choosing to make the described
requests to those third parties. Local playback and local transcription do not
upload your media to the developer, who operates no server receiving your data.

## 4. Patents and trademarks

The GPL and other copyright licences are copyright licences, not patent
licences. mpv and FFmpeg can decode/encode formats such as H.264/AVC, HEVC/H.265
and AAC; codec patents and patent-pool licences are separate matters, and no
statement of patent clearance or "royalty-free/patent-free" status is made.
Third-party trademarks, logos and names remain the property of their owners
and are used only for identification and attribution; no endorsement or
affiliation is implied. "Reyna" branding is original project artwork; see
[branding.md](branding.md).

## 5. Changes, contact and general

Reyna is under active development (Alpha). Features, bundled components,
network behaviour and these notices may change between versions; updates are
recorded in the repository history and release notes, and the effective date
above is revised when this notice changes. Each release's source and licence
information is published with that release; see
[SOURCE-OFFER.md](../SOURCE-OFFER.md).

If any part of this notice is unenforceable, the remaining parts remain in
effect. This notice does not limit your GPL rights, any rights you have under
mandatory consumer law, or the terms of third-party licences. It is not a
choice-of-law or jurisdiction clause and is not legal advice.

Questions or corrections: open an issue at
<https://github.com/Richmond108/Reyna/issues>. See also
[PRIVACY.md](PRIVACY.md) and [branding.md](branding.md).
