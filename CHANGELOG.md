# Changelog

## [0.3.7] - 2026-12-16

- Fixed: Spotify and YouTube Music opened bigger than the screen in Game Mode. The launcher now resizes the app's main window to exactly the screen size.
- The panel explains how to give an app a controller layout (Steam's "Web Browser" template).

## [0.3.6] - 2026-12-16

- Fixed: the app ran but its window never appeared in Game Mode. Game Mode only shows windows tagged with the Steam app ID of a running shortcut, and these apps detach from the shortcut. The launcher now tags the app's windows (`STEAM_GAME`) with the shortcut's app ID while it runs.

## [0.3.5] - 2026-12-16

- Fixed: Spotify and YouTube Music started, then got closed by Steam a moment later. Their `flatpak run` returns early while the app keeps running, and Steam closed everything once the launcher exited. The launcher now stays open for as long as the app runs.
- The Log button's "Running / Not running" now asks Flatpak directly, so it's accurate.

## [0.3.4] - 2026-12-16

- Fixed: Open could flash the Steam launch screen and return when the app was already running in the background without a window (these apps only allow one copy). The hidden copy is now closed first, so the app opens with its window.
- New: a Log button under each installed app shows its last launch, even when nothing went wrong.
- Releases now publish automatically when the version changes on main.

## [0.3.3] - 2026-12-11

- Fixed: apps failed with "flatpak: No such file or directory" because recent Steam versions run non-Steam shortcuts through Proton. Shortcuts now start the plugin's own native launcher through the launch options, which runs before (and instead of) Proton. Existing shortcuts are repaired the next time you tap Open.
- The launch log now says whether Steam tried to use Proton.

## [0.3.2] - 2026-12-11

- The last launch error now stays visible under each app, even after the sidebar closes while the app starts.

## [0.3.1] - 2026-12-10

- Fixed: Spotify, YouTube Music and Cider closed right after the Steam launch screen. They now start through a small launcher that runs them in X11 mode (needed in Game Mode) and never through Proton. Existing Steam shortcuts are repaired automatically the next time you tap Open.
- New: if an app still closes on launch, the panel shows the error under that app so it can be fixed.

## [0.3.0] - 2026-12-10

- Fixed: Open didn't show the app in Game Mode. Apps now open through Steam (a shortcut is added to your library once per app), so the window appears; press the Steam button to get back to your game while the music keeps playing.
- New: apps that aren't signed in show a "Sign in" button that opens them so you can log in.
- Fixed: the panel couldn't scroll back up to the cover art with the controller. The cover card is now selectable, and pressing A on it plays/pauses.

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
