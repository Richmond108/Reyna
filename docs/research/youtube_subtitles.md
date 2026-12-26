# YouTube subtitles in Reyna

Research note, 2026 12 26. Question: can Reyna show YouTube subtitles and let the user choose the language.

## Verdict

Yes, but it is a separate feature in the backend and UI. The direct stream URL used by the player does not contain subtitle tracks. Subtitles come from a separate YouTube caption list and must be fetched as a text track, then loaded into mpv as an external subtitle file.

## What was tested

- The bundled YouTube downloader can list manual and automatic captions for a video. Tested on `https://www.youtube.com/watch?v=89N5SRdfMGA`. It returned automatic captions in many languages, including translated captions such as `Ukrainian from English`, with formats `vtt`, `srt` and others.
- The app already has subtitle styling, a CC button and subtitle settings for local files.
- mpv already plays external subtitle files, so a downloaded caption file can be passed to the current player.
- The app has no backend command yet to list YouTube captions or fetch one caption track. Current YouTube playback resolves only the media stream.

## Recommended implementation

1. When a YouTube video opens, ask the downloader for the caption list for that video.
2. Show a subtitle language menu in the player, with manual tracks first and automatic tracks after. Mark the original language and show translated automatic tracks as separate entries.
3. When the user picks a language, download that track as `vtt` or `srt` into the app cache, then load it into mpv as an external subtitle file.
4. Keep the existing subtitle style dialog; it should work for YouTube captions too.
5. Store the chosen subtitle language per video or as a global preference, similar to the quality choice.

## Costs and risks

- Caption listing needs one extra metadata request per video. This can be done when the video opens.
- Automatic captions exist for most videos, but not all. Manual captions are not guaranteed.
- YouTube may rate limit many caption requests; cache caption files for the session.
- Translation of automatic captions is a YouTube feature; the downloader exposes translated tracks, so no separate translator is needed.
