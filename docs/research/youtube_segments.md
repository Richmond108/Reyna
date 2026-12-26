# YouTube segment download with yt-dlp

Research note, 2026 12 26. Question: can Reyna download only a time slice of a YouTube video (for example 10:00 to 12:00) without downloading the whole file.

## Verdict

Yes, `--download-sections "*START-END"` works on YouTube with the bundled yt-dlp 2026.12.12 and bundled ffmpeg. The old slowdown note is no longer true in these tests: the downloader asks YouTube for the needed part with range requests and cuts locally, so a 10 to 30 second slice costs only a few megabytes instead of the full file.

## Measurements (720p or 1080p H.264 + AAC, bundled tools, temp folder)

| Video | Section | Format | Size | Duration of output | Wall time | Notes |
|---|---|---|---|---|---|---|
| dQw4w9WgXcQ | 0:10 to 0:20 | H.264 720p + AAC | 2.26 MiB | 10.00 s | 19 s | with `--force-keyframes-at-cuts`, ffmpeg re-encodes with libx264 |
| iG9CE55wbtY | 5:00 to 5:30 | H.264 240p (best avc1 present) | 831 KiB | 30.07 s | 19 s | no force flag, cut lands within 0.1 s of asked range |
| dQw4w9WgXcQ | 1:00 to 1:10 | H.264 1080p + AAC | 4.8 MiB | 10.04 s | 17 s | 5 s of wall time is yt-dlp site sleep |
| iG9CE55wbtY | 15:00 to 15:15 | H.264 240p (best avc1 present) | 494 KiB | 15.03 s | 20 s | deep seek inside a 20 minute video |
| d41EBrUFM30 (2 h 3 min) | 1:00:00 to 1:00:15 | H.264 720p | 644 KiB | 15.08 s | 20 s | one hour deep into a long video, works the same |

Full files for comparison: a 3:33 1080p video is tens of megabytes; a 20 minute talk in 1080p is hundreds of megabytes. A 10 second slice is about 5 MB.

## Notes

- Output keeps H.264 and AAC, opens in Premiere, no codec change.
- Without `--force-keyframes-at-cuts` the cut snaps to nearby keyframes (0.04 to 0.07 s off here); with the flag the range is frame exact but ffmpeg re-encodes the slice, about 10 s for 10 s of 720p.
- Wall time is mostly fixed overhead (extraction, site sleep, ffmpeg start), about 15 to 20 s, not proportional to the slice or the video length.
- Seeks tested: 0:10, 1:00, 5:00, 15:00 and 1:00:00 into a 2 hour video; all returned the requested slice in about the same wall time.
- The download dialog and backend command currently always request the whole video; adding a range option would touch `tool_youtube_download`, the job dialog and progress parsing.

## Implementation notes (added when the feature was built)

- Download dialog now opens a second step after pressing Загрузити: Повністю or Відрізок (vertical radio rows), with Від and До time fields for the segment.
- MP3 mode with a segment forces `-f bestaudio[ext=m4a]/bestaudio`: the opus webm audio-only section came back twice as long in the bundled ffmpeg downloader (10 s range produced a 20 s file), while m4a gave the exact 10 s range. Video mode (video plus audio merged) was not affected.
- No `--force-keyframes-at-cuts`: the cut stays on H.264 and AAC and lands within about 0.1 s of the asked time.
- Output file name gets the range: `Title (10.00.00_12.00.00).mp4`.
