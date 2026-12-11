# Changelog

## [0.2.0] - 2026-12-10

- New: install Spotify, YouTube Music (YTMDesktop) and Apple Music (Cider) right from the panel, with a progress bar.
- The "Quick launch" section is now "Music apps": each app shows Install or Open.

## [0.1.1] - 2026-12-10

- Fixed: the ♪ and Decky plug icons duplicated in the sidebar every time it reopened.
- Fixed: blurry, doubled text when scrolling the panel (caused by the stacked copies).
- Copies left over from v0.1.0 are cleaned up automatically after updating.

## [0.1.0] - 2026-12-10

- First release.
- Own ♪ icon in the SteamOS Quick Access sidebar (also available inside the Decky menu).
- Cover art with blurred background, title, artist, album and progress bar.
- Play/pause, previous/next, ±10 s, shuffle, repeat, app volume, player picker.
- Quick launch for Spotify, YouTube Music and Apple Music (Cider).
- Auto-update from GitHub Releases, with checksum check and an on/off switch.
- Rust backend with a persistent D-Bus connection (~1.5 ms per refresh).
