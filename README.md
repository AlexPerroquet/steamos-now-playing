# Now Playing for SteamOS

[![Latest release](https://img.shields.io/github/v/release/AlexPerroquet/steamos-now-playing)](https://github.com/AlexPerroquet/steamos-now-playing/releases/latest)

Adds a music icon to the Quick Access sidebar (the "..." button) with cover art,
play/pause, next/previous, ±10 s, shuffle, repeat, app volume and quick-launch
buttons for Spotify, YouTube Music and Apple Music (Cider), which you can also
install from the panel in one tap (from Flathub, like Discover does).

Works with any app that's playing music: Spotify, YouTube Music desktop apps,
Cider, and browsers playing YouTube Music or Apple Music on the web.

## How it's built
- `bin/now-playing-backend`: Rust (zbus). Stays running and keeps one D-Bus
  connection open. About 1.5 ms per refresh. Static enough to run on any SteamOS (glibc 2.30+).
- `main.py`: a ~100-line relay that Decky needs to talk to the binary.
- `dist/index.js`: the sidebar panel (Steam's UI is a web page, so this part has to be React).

## Install
1. Download the newest `now-playing-vX.Y.Z.zip` from [Releases](https://github.com/AlexPerroquet/steamos-now-playing/releases/latest) onto the handheld (Desktop Mode → Downloads is easiest).
2. Game Mode → `...` → Decky (plug icon) → gear icon → turn on **Developer mode**.
3. Open the **Developer** section → **Install Plugin from ZIP** → pick the file.
4. Close and reopen the `...` menu: a ♪ icon appears in the sidebar.
   The panel is also still available inside the Decky plug menu as a fallback.

## Music apps
| Service | App installed | Flathub ID |
|---|---|---|
| Spotify | Spotify (community package of the official app) | `com.spotify.Client` |
| YouTube Music | YTMDesktop (free) | `app.ytmdesktop.ytmdesktop` |
| Apple Music | Cider (paid, needs an Apple Music subscription) | `sh.cider.Cider` |

Apps are installed system-wide, the same way Discover installs them, so they also
show up in Desktop Mode. The first time you open one, the plugin adds it to your
Steam library as a non-Steam shortcut, because Game Mode only shows windows that
Steam launched. Apps that aren't signed in show a **Sign in** button.

## Auto-update
The plugin checks this repo's GitHub Releases one minute after startup and then
every 6 hours. When a newer version is out, it downloads the zip, checks its
SHA-256 checksum, installs it, and shows a **Restart Decky to finish update** button.
You can turn auto-update off, or check right away, at the bottom of the panel.
(This is why the plugin asks Decky for root: it has to write to its own folder.
The music part still runs as your normal user.)

## Rebuild from source
    cd backend && cargo zigbuild --release --target x86_64-unknown-linux-gnu.2.31
    cp target/x86_64-unknown-linux-gnu/release/backend ../bin/now-playing-backend
    cd .. && npm install && npm run build

## Known limits
- Spotify on Linux doesn't report the play position, so its progress bar may sit at 0:00.
- The sidebar icon uses Decky's internal tab hook. A future Decky update could break it;
  the panel would still show up inside the Decky menu.
- Quick launch opens the app in the background. Some apps want you to sign in once in Desktop Mode first.

## Releasing a new version
Every release has its own version number (`vMAJOR.MINOR.PATCH`), kept in sync in
`package.json`, `backend/Cargo.toml` and `CHANGELOG.md`.

    ./scripts/bump-version.sh 0.2.0
    git push

When the version in `package.json` changes on `main`, GitHub builds everything,
creates the `v0.2.0` tag and publishes `now-playing-v0.2.0.zip` as a release.
(Pushing a `v0.2.0` tag yourself works too.) The build stops if the version
numbers don't match.
