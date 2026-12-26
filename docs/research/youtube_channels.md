# YouTube channel pages in Reyna

Research note, 2026 12 26. Question: can Reyna open a channel from a search card, show channel tabs, a video grid with duration, views and relative date, and load more on scroll.

## Verdict

Yes, this is feasible. The bundled YouTube downloader already reads channel tabs. The clean first version is a channel view inside the YouTube tab with a header (avatar, name, handle, subscriber count), tabs Videos, Shorts, Live, Playlists, and the same card grid as search. Default tab: Videos. Skip Home and Posts in the first version.

## What was tested

- Channel Videos tab: the downloader returns id, title, duration, view count (sometimes missing) and thumbnails. Tested on `https://www.youtube.com/@YouTube/videos`. 24 entries took about 2.2 s.
- Channel Shorts tab: returns id, title, url, thumbnails. View count and duration are missing in the downloader output, but the channel HTML has the view text, for example `17 тис. переглядів`.
- Channel Live tab: returns id, title, duration, url. The channel HTML has the relative date, for example `Трансляція відбулася 9 міс. тому`.
- Channel Playlists tab: returns playlist id, title, url, thumbnails. No item count in the flat entry.
- Channel search: the downloader supports `https://www.youtube.com/@handle/search?query=...` and returns matching videos and playlists.
- Missing tabs: the downloader fails with a clear error such as `This channel does not have a streams tab`. Treat this as "hide tab", not as a failure.
- Load more: the downloader accepts a start and end range. Tested on `@YouTube/videos` with entries 3 to 5 and got entries 3, 4, 5. This makes a "Показати ще" button or scroll sentinel workable. A true continuation token is possible later but needs the YouTube internal API.
- Relative dates on Videos: the channel HTML stores them inside `ytInitialData`, in `lockupViewModel.metadata.lockupMetadataViewModel.metadataRows`, next to `contentId`. With the app language in the HTML request header, YouTube returns `8 дн. тому`, `1 міс. тому` and similar. One HTML request per tab took about 0.35 s.
- Channel header: the downloader gives channel id, handle and description. The channel HTML has the subscriber text, for example `@YouTube • 46,9 млн підписників`. The existing avatar command can load the channel avatar from the channel id.

## Recommended first version

1. Make channel avatar and channel name in a search card clickable. Open a channel view inside the YouTube tab, not an external browser.
2. Channel header: avatar, name, handle, subscriber count, short description, back button.
3. Tabs: Videos, Shorts, Live, Playlists. Show only tabs that exist. Default to Videos.
4. Videos tab: reuse the search card grid with duration badge, views, relative date, channel line hidden because we are already on the channel.
5. Shorts tab: portrait cards with view count. No date, because YouTube does not show a date in the Shorts grid.
6. Live tab: same cards as Videos, date text from the Live tab HTML.
7. Playlists tab: playlist cards with thumbnail and title; opening a playlist is a separate step.
8. Load more: load 24 entries per step with the start and end range, append to the grid, stop when fewer than 24 come back. Either a "Показати ще" button or an automatic sentinel at the bottom.
9. Skip Home and Posts in the first version. Home is a mixed shelf layout and duplicates Videos; Posts needs a separate parser.

## Costs and risks

- Each tab needs one downloader run plus one HTML request. Two requests per tab is acceptable; 24 entries took about 2.2 s.
- Dates and views come from the HTML in the app language, so pass the app language in both the YouTube language parameter and the request header.
- Shorts and Live have less metadata than Videos; the card renderer must tolerate missing duration or missing date.
- Channel tab names and availability differ by channel. Missing tab must hide the tab.
- Scroll loading should use a guard so two loads never overlap, and should keep the current tab state when switching tabs.
