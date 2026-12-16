//! Now Playing backend: a tiny long-running process that talks to MPRIS media
//! players (Spotify, YouTube Music, Cider/Apple Music, browsers...) over one
//! persistent D-Bus connection.
//!
//! Protocol: one JSON request per line on stdin, one JSON reply per line on stdout.
//!   -> {"id":1,"cmd":"get_state","args":[]}
//!   <- {"id":1,"result":{...}}

use base64::Engine;
use serde_json::{Value as J, json};
use std::collections::HashMap;
use std::io::{BufRead, Write};
use std::process::{Command, Stdio};
use std::time::{SystemTime, UNIX_EPOCH};
use zbus::blocking::{Connection, fdo};
use zbus::names::{BusName, InterfaceName};
use zbus::zvariant::{ObjectPath, OwnedValue, Value};

const PREFIX: &str = "org.mpris.MediaPlayer2.";
const OBJ: &str = "/org/mpris/MediaPlayer2";
const IFACE_ROOT: &str = "org.mpris.MediaPlayer2";
const IFACE_PLAYER: &str = "org.mpris.MediaPlayer2.Player";
const MAX_ART: u64 = 4 * 1024 * 1024;

const SERVICES: &[(&str, &str, &[&str])] = &[
    ("spotify", "Spotify", &["spotify"]),
    ("ytmusic", "YouTube Music", &["youtube music", "youtube-music", "youtubemusic", "ytmusic", "ytmdesktop", "pear"]),
    ("apple", "Apple Music", &["cider", "apple music", "applemusic"]),
];

type Props = HashMap<String, OwnedValue>;
type Res<T> = Result<T, String>;

// ---------- zvariant helpers ----------

fn inner<'a>(v: &'a Value<'a>) -> &'a Value<'a> {
    match v {
        Value::Value(b) => inner(b),
        other => other,
    }
}
fn v_str(v: &Value) -> Option<String> {
    match inner(v) {
        Value::Str(s) => Some(s.to_string()),
        Value::ObjectPath(p) => Some(p.to_string()),
        Value::Array(a) => {
            let parts: Vec<String> = a.iter().filter_map(v_str).filter(|s| !s.is_empty()).collect();
            if parts.is_empty() { None } else { Some(parts.join(", ")) }
        }
        _ => None,
    }
}
fn v_i64(v: &Value) -> Option<i64> {
    match inner(v) {
        Value::I64(n) => Some(*n),
        Value::U64(n) => Some(*n as i64),
        Value::I32(n) => Some(*n as i64),
        Value::U32(n) => Some(*n as i64),
        Value::F64(n) => Some(*n as i64),
        _ => None,
    }
}
fn v_f64(v: &Value) -> Option<f64> {
    match inner(v) {
        Value::F64(n) => Some(*n),
        _ => v_i64(v).map(|n| n as f64),
    }
}
fn v_bool(v: &Value) -> Option<bool> {
    match inner(v) {
        Value::Bool(b) => Some(*b),
        _ => None,
    }
}
fn p_str(p: &Props, k: &str) -> Option<String> { p.get(k).and_then(|v| v_str(v)) }
fn p_bool(p: &Props, k: &str) -> Option<bool> { p.get(k).and_then(|v| v_bool(v)) }

// ---------- backend state ----------

struct Backend {
    conn: Option<Connection>,
    selected: Option<String>,
    last_playing: Option<String>,
    identities: HashMap<String, String>,
    art_cache: HashMap<String, String>,
}

impl Backend {
    fn new() -> Self {
        Self { conn: None, selected: None, last_playing: None, identities: HashMap::new(), art_cache: HashMap::new() }
    }

    fn conn(&mut self) -> Res<Connection> {
        if let Some(c) = &self.conn {
            return Ok(c.clone());
        }
        let c = Connection::session().map_err(|e| format!("D-Bus: {e}"))?;
        self.conn = Some(c.clone());
        Ok(c)
    }

    /// Run `f`; if D-Bus fails, reconnect once and retry.
    fn with_conn<T>(&mut self, f: impl Fn(&mut Self, &Connection) -> Res<T>) -> Res<T> {
        let c = self.conn()?;
        match f(self, &c) {
            Ok(v) => Ok(v),
            Err(_) => {
                self.conn = None;
                let c = self.conn()?;
                f(self, &c)
            }
        }
    }

    fn get_all(c: &Connection, dest: &str, iface: &str) -> Res<Props> {
        let proxy = fdo::PropertiesProxy::builder(c)
            .destination(BusName::try_from(dest).map_err(|e| e.to_string())?)
            .map_err(|e| e.to_string())?
            .path(OBJ)
            .map_err(|e| e.to_string())?
            .cache_properties(zbus::proxy::CacheProperties::No)
            .build()
            .map_err(|e| e.to_string())?;
        proxy
            .get_all(InterfaceName::try_from(iface).map_err(|e| e.to_string())?)
            .map_err(|e| e.to_string())
    }

    fn players(&mut self, c: &Connection) -> Res<Vec<String>> {
        let dbus = fdo::DBusProxy::new(c).map_err(|e| e.to_string())?;
        let mut names: Vec<String> = dbus
            .list_names()
            .map_err(|e| e.to_string())?
            .into_iter()
            .map(|n| n.to_string())
            .filter(|n| n.starts_with(PREFIX))
            .collect();
        names.sort();
        for n in &names {
            if !self.identities.contains_key(n) {
                let ident = Self::get_all(c, n, IFACE_ROOT)
                    .ok()
                    .and_then(|p| p_str(&p, "Identity"))
                    .unwrap_or_else(|| n[PREFIX.len()..].split('.').next().unwrap_or(n).to_string());
                self.identities.insert(n.clone(), ident);
            }
        }
        self.identities.retain(|k, _| names.contains(k));
        Ok(names)
    }

    fn active(&self, c: &Connection, players: &[String]) -> Option<String> {
        if players.is_empty() {
            return None;
        }
        if let Some(s) = &self.selected {
            if players.contains(s) {
                return Some(s.clone());
            }
        }
        for p in players {
            if let Ok(props) = Self::get_all(c, p, IFACE_PLAYER) {
                if p_str(&props, "PlaybackStatus").as_deref() == Some("Playing") {
                    return Some(p.clone());
                }
            }
        }
        if let Some(l) = &self.last_playing {
            if players.contains(l) {
                return Some(l.clone());
            }
        }
        Some(players[0].clone())
    }

    fn art(&mut self, url: &str) -> String {
        if url.is_empty() {
            return String::new();
        }
        if let Some(v) = self.art_cache.get(url) {
            return v.clone();
        }
        let out = if let Some(rest) = url.strip_prefix("https://open.spotify.com/image/") {
            // Spotify on Linux sometimes reports a dead URL for cover art.
            format!("https://i.scdn.co/image/{rest}")
        } else if let Some(path) = url.strip_prefix("file://") {
            let path = percent_decode(path);
            match std::fs::metadata(&path) {
                Ok(m) if m.len() <= MAX_ART => std::fs::read(&path)
                    .map(|bytes| {
                        let mime = if path.ends_with(".png") { "image/png" } else if path.ends_with(".webp") { "image/webp" } else { "image/jpeg" };
                        format!("data:{mime};base64,{}", base64::engine::general_purpose::STANDARD.encode(bytes))
                    })
                    .unwrap_or_default(),
                _ => String::new(),
            }
        } else {
            url.to_string()
        };
        if self.art_cache.len() > 50 {
            self.art_cache.clear();
        }
        self.art_cache.insert(url.to_string(), out.clone());
        out
    }

    // ---------- commands ----------

    fn get_state(&mut self) -> Res<J> {
        self.with_conn(|me, c| {
            let players = me.players(c)?;
            let active = me.active(c, &players);
            let now = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs_f64()).unwrap_or(0.0);
            let list: Vec<J> = players
                .iter()
                .map(|p| json!({"id": p, "name": me.identities.get(p).cloned().unwrap_or_else(|| p.clone())}))
                .collect();
            let mut st = json!({"players": list, "active": active, "fetched_at": now});
            let Some(p) = active else { return Ok(st) };

            let props = Self::get_all(c, &p, IFACE_PLAYER).unwrap_or_default();
            let meta: Props = props
                .get("Metadata")
                .and_then(|v| v.try_clone().ok())
                .and_then(|v| Props::try_from(v).ok())
                .unwrap_or_default();
            let status = p_str(&props, "PlaybackStatus").unwrap_or_else(|| "Stopped".into());
            if status == "Playing" {
                me.last_playing = Some(p.clone());
            }
            let art_url = p_str(&meta, "mpris:artUrl").unwrap_or_default();
            let art = me.art(&art_url);
            let o = st.as_object_mut().unwrap();
            o.insert("status".into(), json!(status));
            o.insert("title".into(), json!(p_str(&meta, "xesam:title").unwrap_or_default()));
            o.insert("artist".into(), json!(p_str(&meta, "xesam:artist").unwrap_or_default()));
            o.insert("album".into(), json!(p_str(&meta, "xesam:album").unwrap_or_default()));
            o.insert("art".into(), json!(art));
            o.insert("length".into(), json!(meta.get("mpris:length").and_then(|v| v_i64(v)).unwrap_or(0)));
            o.insert("position".into(), json!(props.get("Position").and_then(|v| v_i64(v)).unwrap_or(0)));
            o.insert("track_id".into(), json!(p_str(&meta, "mpris:trackid").unwrap_or_default()));
            o.insert("volume".into(), json!(props.get("Volume").and_then(|v| v_f64(v))));
            o.insert("shuffle".into(), json!(p_bool(&props, "Shuffle")));
            o.insert("loop".into(), json!(p_str(&props, "LoopStatus")));
            o.insert("can_seek".into(), json!(p_bool(&props, "CanSeek").unwrap_or(false)));
            o.insert("can_next".into(), json!(p_bool(&props, "CanGoNext").unwrap_or(true)));
            o.insert("can_prev".into(), json!(p_bool(&props, "CanGoPrevious").unwrap_or(true)));
            Ok(st)
        })
    }

    fn call<B>(&mut self, method: &str, body: &B) -> Res<J>
    where
        B: serde::Serialize + zbus::zvariant::DynamicType,
    {
        self.with_conn(|me, c| {
            let players = me.players(c)?;
            let Some(p) = me.active(c, &players) else { return Ok(json!(false)) };
            c.call_method(Some(p.as_str()), OBJ, Some(IFACE_PLAYER), method, body)
                .map(|_| json!(true))
                .map_err(|e| e.to_string())
        })
    }

    fn set(&mut self, prop: &'static str, value: Value<'static>) -> Res<J> {
        self.with_conn(|me, c| {
            let players = me.players(c)?;
            let Some(p) = me.active(c, &players) else { return Ok(json!(false)) };
            let proxy = fdo::PropertiesProxy::builder(c)
                .destination(BusName::try_from(p.as_str()).map_err(|e| e.to_string())?)
                .map_err(|e| e.to_string())?
                .path(OBJ)
                .map_err(|e| e.to_string())?
                .cache_properties(zbus::proxy::CacheProperties::No)
                .build()
                .map_err(|e| e.to_string())?;
            proxy
                .set(InterfaceName::from_static_str_unchecked(IFACE_PLAYER), prop, value.try_clone().map_err(|e| e.to_string())?)
                .map(|_| json!(true))
                .map_err(|e| e.to_string())
        })
    }

    fn get_services(&self) -> Res<J> {
        let out = Command::new("flatpak")
            .args(["list", "--app", "--columns=application,name"])
            .stderr(Stdio::null())
            .output()
            .map_err(|e| e.to_string())?;
        let text = String::from_utf8_lossy(&out.stdout);
        let apps: Vec<(String, String)> = text
            .lines()
            .filter_map(|l| {
                let mut it = l.split('\t');
                let id = it.next()?.trim().to_string();
                let name = it.next().unwrap_or(&id).trim().to_string();
                (!id.is_empty()).then_some((id, name))
            })
            .collect();
        let mut found = vec![];
        for (key, label, matches) in SERVICES {
            if let Some((id, _)) = apps.iter().find(|(id, name)| {
                let hay = format!("{id} {name}").to_lowercase();
                matches.iter().any(|m| hay.contains(m))
            }) {
                found.push(json!({"key": key, "label": label, "app_id": id}));
            }
        }
        Ok(J::Array(found))
    }

    fn launch(&self, app_id: &str) -> Res<J> {
        if app_id.is_empty() || !app_id.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-') {
            return Ok(json!(false));
        }
        let mut cmd = Command::new("flatpak");
        cmd.args(["run", app_id]).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
        if std::env::var_os("DISPLAY").is_none() {
            cmd.env("DISPLAY", ":0");
        }
        match cmd.spawn() {
            Ok(mut child) => {
                std::thread::spawn(move || { let _ = child.wait(); });
                Ok(json!(true))
            }
            Err(_) => Ok(json!(false)),
        }
    }

    fn handle(&mut self, cmd: &str, args: &[J]) -> Res<J> {
        let num = |i: usize| args.get(i).and_then(J::as_f64).unwrap_or(0.0);
        let s = |i: usize| args.get(i).and_then(J::as_str).unwrap_or("").to_string();
        match cmd {
            "get_state" => self.get_state(),
            "select_player" => {
                let id = s(0);
                self.selected = (!id.is_empty()).then_some(id);
                Ok(json!(true))
            }
            "play_pause" => self.call("PlayPause", &()),
            "next" => self.call("Next", &()),
            "previous" => self.call("Previous", &()),
            "seek" => self.call("Seek", &((num(0) * 1_000_000.0) as i64,)),
            "set_position" => {
                let tid = s(0);
                let path = ObjectPath::try_from(tid.as_str()).map_err(|e| e.to_string())?;
                self.call("SetPosition", &(path, (num(1) * 1_000_000.0) as i64))
            }
            "set_volume" => self.set("Volume", Value::F64(num(0).clamp(0.0, 1.0))),
            "set_shuffle" => self.set("Shuffle", Value::Bool(args.first().and_then(J::as_bool).unwrap_or(false))),
            "set_loop" => {
                let m = s(0);
                let m: &'static str = match m.as_str() { "Track" => "Track", "Playlist" => "Playlist", _ => "None" };
                self.set("LoopStatus", Value::from(m))
            }
            "get_services" => self.get_services(),
            "launch" => self.launch(&s(0)),
            "ping" => Ok(json!("pong")),
            other => Err(format!("unknown command: {other}")),
        }
    }
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// `now-playing-backend --launch <flatpak-app-id>`: used as the Steam shortcut
/// so the music app starts natively (a real Linux program, never Proton) and in
/// X11 mode, which Chromium/Electron apps need in Game Mode. Anything after the
/// app id (for example `# %command%` from the launch options) is ignored.
/// The Steam app ID of the shortcut that launched us. Steam starts every app
/// under a "reaper" process whose command line contains `SteamLaunch AppId=N`
/// (Game Mode's display manager reads the same thing).
fn shortcut_appid() -> Option<u32> {
    let mut pid = std::process::id();
    for _ in 0..16 {
        let stat = std::fs::read_to_string(format!("/proc/{pid}/stat")).ok()?;
        let after = &stat[stat.rfind(')')? + 2..];
        let ppid: u32 = after.split_whitespace().nth(1)?.parse().ok()?;
        if ppid <= 1 {
            break;
        }
        if let Ok(cmd) = std::fs::read(format!("/proc/{ppid}/cmdline")) {
            let line = String::from_utf8_lossy(&cmd).replace('\0', " ");
            if let Some(i) = line.find("AppId=") {
                let digits: String = line[i + 6..].chars().take_while(|c| c.is_ascii_digit()).collect();
                if let Ok(v) = digits.parse::<u32>() {
                    if v != 0 {
                        return Some(v);
                    }
                }
            }
        }
        pid = ppid;
    }
    for key in ["STEAM_COMPAT_APP_ID", "SteamAppId"] {
        if let Some(v) = std::env::var(key).ok().and_then(|v| v.parse::<u32>().ok()).filter(|v| *v != 0) {
            return Some(v);
        }
    }
    None
}

/// Window class names (lower case) used by each music app.
fn window_classes(app: &str) -> Vec<String> {
    let mut v = vec![app.rsplit('.').next().unwrap_or(app).to_lowercase()];
    let a = app.to_lowercase();
    if a.contains("spotify") {
        v.push("spotify".into());
    }
    if a.contains("ytm") || a.contains("youtube") {
        v.extend(["youtube music".into(), "youtube-music".into(), "ytmdesktop".into(), "ytm".into()]);
    }
    if a.contains("cider") {
        v.push("cider".into());
    }
    v
}

/// Put `STEAM_GAME = appid` on the app's windows so Game Mode (gamescope)
/// treats them as the running shortcut's windows and shows them.
/// Returns how many windows were newly tagged.
fn tag_windows(classes: &[String], appid: u32) -> Result<usize, String> {
    use x11rb::connection::Connection;
    use x11rb::protocol::xproto::{AtomEnum, ConfigureWindowAux, ConnectionExt, PropMode};
    use x11rb::wrapper::ConnectionExt as _;
    let (conn, screen) = x11rb::connect(None).map_err(|e| e.to_string())?;
    let root = conn.setup().roots[screen].root;
    // Game Mode's screen size; the apps open at whatever size they last used
    // on the desktop, so they're made to fill the screen exactly.
    let (sw, sh) = conn
        .get_geometry(root)
        .ok()
        .and_then(|c| c.reply().ok())
        .map(|g| (g.width as u32, g.height as u32))
        .unwrap_or((conn.setup().roots[screen].width_in_pixels as u32, conn.setup().roots[screen].height_in_pixels as u32));
    let steam = conn.intern_atom(false, b"STEAM_GAME").map_err(|e| e.to_string())?.reply().map_err(|e| e.to_string())?.atom;
    let mut tagged = 0;
    let mut stack = vec![(root, 0u8)];
    while let Some((w, depth)) = stack.pop() {
        if depth > 0 {
            let class = conn
                .get_property(false, w, AtomEnum::WM_CLASS, AtomEnum::STRING, 0, 256)
                .ok()
                .and_then(|c| c.reply().ok())
                .map(|r| String::from_utf8_lossy(&r.value).replace('\0', " ").to_lowercase())
                .unwrap_or_default();
            if !class.trim().is_empty() && classes.iter().any(|c| class.contains(c.as_str())) {
                let current = conn
                    .get_property(false, w, steam, AtomEnum::CARDINAL, 0, 1)
                    .ok()
                    .and_then(|c| c.reply().ok())
                    .and_then(|r| r.value32().and_then(|mut it| it.next()));
                if current != Some(appid) {
                    conn.change_property32(PropMode::REPLACE, w, steam, AtomEnum::CARDINAL, &[appid])
                        .map_err(|e| e.to_string())?;
                    tagged += 1;
                }
                // Fit big windows (the main app window) to the screen. Small
                // ones such as menus and tooltips are left alone.
                if let Some(g) = conn.get_geometry(w).ok().and_then(|c| c.reply().ok()) {
                    let (gw, gh) = (g.width as u32, g.height as u32);
                    let is_main = gw >= 400 && gh >= 300;
                    if is_main && (gw != sw || gh != sh || g.x != 0 || g.y != 0) {
                        let _ = conn.configure_window(w, &ConfigureWindowAux::new().x(0).y(0).width(sw).height(sh));
                    }
                }
            }
        }
        if depth < 3 {
            if let Ok(tree) = conn.query_tree(w).map_err(|e| e.to_string()).and_then(|c| c.reply().map_err(|e| e.to_string())) {
                for child in tree.children {
                    stack.push((child, depth + 1));
                }
            }
        }
    }
    conn.flush().map_err(|e| e.to_string())?;
    Ok(tagged)
}

fn flatpak_running(flatpak: &str, app: &str) -> bool {
    Command::new(flatpak)
        .args(["ps", "--columns=application"])
        .stderr(Stdio::null())
        .output()
        .map(|o| String::from_utf8_lossy(&o.stdout).lines().any(|l| l.trim() == app))
        .unwrap_or(false)
}

fn launch_mode(args: &[String]) -> i32 {
    let Some(app) = args.get(2) else { return 2 };
    if app.is_empty() || !app.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-') {
        return 2;
    }
    let log_path = format!("/tmp/now-playing-{app}.log");
    if std::fs::metadata(&log_path).map(|m| m.len() > 200_000).unwrap_or(false) {
        let _ = std::fs::write(&log_path, b"");
    }
    let mut log = match std::fs::OpenOptions::new().create(true).append(true).open(&log_path) {
        Ok(f) => f,
        Err(_) => return 1,
    };
    let now = || {
        Command::new("date").arg("+%F %T").output().map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string()).unwrap_or_default()
    };
    let flatpak = std::env::var("FLATPAK").unwrap_or_else(|_| "/usr/bin/flatpak".into());
    let _ = writeln!(log, "=== {} starting {app}", now());
    let _ = writeln!(
        log,
        "DISPLAY={} WAYLAND_DISPLAY={} flatpak={} proton={}",
        std::env::var("DISPLAY").unwrap_or_else(|_| "unset".into()),
        std::env::var("WAYLAND_DISPLAY").unwrap_or_else(|_| "unset".into()),
        if std::path::Path::new(&flatpak).exists() { "found" } else { "MISSING" },
        if std::env::var_os("STEAM_COMPAT_DATA_PATH").is_some() { "yes" } else { "no" },
    );
    let out = log.try_clone().map(Stdio::from).unwrap_or(Stdio::null());
    let err = log.try_clone().map(Stdio::from).unwrap_or(Stdio::null());
    // Spotify, YTMDesktop and Cider only allow one copy. If one is already
    // running in the background (no window, e.g. started outside Steam), a new
    // launch just hands over to it and exits, so nothing shows in Game Mode.
    // Close the hidden copy first so this one opens with a visible window.
    let running = flatpak_running(&flatpak, app);
    if running {
        let _ = writeln!(log, "{app} was already running in the background; restarting it so its window shows");
        let _ = Command::new(&flatpak).args(["kill", app.as_str()]).stdout(Stdio::null()).stderr(Stdio::null()).status();
        for _ in 0..20 {
            std::thread::sleep(std::time::Duration::from_millis(250));
            if !flatpak_running(&flatpak, app) {
                break;
            }
        }
    }

    // Tag the app's windows with the shortcut's Steam app ID for as long as
    // this launcher runs, so Game Mode shows them.
    match shortcut_appid() {
        Some(appid) => {
            let _ = writeln!(log, "Steam app id {appid}: tagging {app} windows so Game Mode shows them");
            let classes = window_classes(app);
            let mut tlog = log.try_clone().ok();
            std::thread::spawn(move || {
                let mut reported_error = false;
                loop {
                    match tag_windows(&classes, appid) {
                        Ok(n) if n > 0 => {
                            if let Some(l) = tlog.as_mut() {
                                let _ = writeln!(l, "tagged {n} window(s) with Steam app id {appid}");
                            }
                        }
                        Err(e) if !reported_error => {
                            reported_error = true;
                            if let Some(l) = tlog.as_mut() {
                                let _ = writeln!(l, "window tagging failed: {e}");
                            }
                        }
                        _ => {}
                    }
                    std::thread::sleep(std::time::Duration::from_millis(1000));
                }
            });
        }
        None => {
            let _ = writeln!(log, "no Steam app id found (not started from a Steam shortcut?)");
        }
    }

    let mut cmd = Command::new(&flatpak);
    cmd.args(["run", "--nosocket=wayland", "--socket=x11", app.as_str(), "--ozone-platform=x11"])
        .env_remove("WAYLAND_DISPLAY")
        .env("ELECTRON_OZONE_PLATFORM_HINT", "x11")
        .stdin(Stdio::null())
        .stdout(out)
        .stderr(err);
    if std::env::var_os("DISPLAY").is_none() {
        cmd.env("DISPLAY", ":0");
    }
    let code = match cmd.status() {
        Ok(st) => st.code().unwrap_or(1),
        Err(e) => {
            let _ = writeln!(log, "could not start flatpak: {e}");
            127
        }
    };
    // Some apps leave `flatpak run` early while the app keeps running. Steam
    // treats the shortcut as finished when this process exits and then closes
    // everything it started, so stay alive for as long as the app runs.
    if code == 0 && flatpak_running(&flatpak, app) {
        let _ = writeln!(log, "=== {} {app} keeps running after flatpak run returned; staying open with it", now());
        while flatpak_running(&flatpak, app) {
            std::thread::sleep(std::time::Duration::from_secs(1));
        }
    }
    let _ = writeln!(log, "=== {} {app} exited with code {code}", now());
    code
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.get(1).map(String::as_str) == Some("--launch") {
        std::process::exit(launch_mode(&args));
    }
    let mut backend = Backend::new();
    let stdin = std::io::stdin();
    let mut stdout = std::io::stdout().lock();
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() {
            continue;
        }
        let reply = match serde_json::from_str::<J>(&line) {
            Ok(req) => {
                let id = req.get("id").cloned().unwrap_or(J::Null);
                let cmd = req.get("cmd").and_then(J::as_str).unwrap_or("");
                let args = req.get("args").and_then(J::as_array).cloned().unwrap_or_default();
                match backend.handle(cmd, &args) {
                    Ok(r) => json!({"id": id, "result": r}),
                    Err(e) => json!({"id": id, "error": e}),
                }
            }
            Err(e) => json!({"id": null, "error": format!("bad request: {e}")}),
        };
        if writeln!(stdout, "{reply}").and_then(|_| stdout.flush()).is_err() {
            break;
        }
    }
}
