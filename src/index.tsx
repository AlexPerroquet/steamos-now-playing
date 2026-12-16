import {
  DialogButton,
  Dropdown,
  Focusable,
  PanelSection,
  PanelSectionRow,
  SliderField,
  ToggleField,
  ButtonItem,
  staticClasses,
  getReactRoot,
} from "@decky/ui";
import { callable, definePlugin, toaster, useQuickAccessVisible } from "@decky/api";
import { useCallback, useEffect, useRef, useState, FC, CSSProperties } from "react";
import {
  FaBackward,
  FaForward,
  FaMusic,
  FaPause,
  FaPlay,
  FaRandom,
  FaRedo,
  FaStepBackward,
  FaStepForward,
  FaVolumeDown,
  FaSpotify,
  FaYoutube,
  FaApple,
  FaSyncAlt,
} from "react-icons/fa";

// ---------- backend calls ----------

type Player = { id: string; name: string };
type State = {
  players: Player[];
  active: string | null;
  fetched_at: number;
  status?: "Playing" | "Paused" | "Stopped";
  title?: string;
  artist?: string;
  album?: string;
  art?: string;
  length?: number; // µs
  position?: number; // µs
  track_id?: string;
  volume?: number | null;
  shuffle?: boolean | null;
  loop?: "None" | "Track" | "Playlist" | null;
  can_seek?: boolean;
  can_next?: boolean;
  can_prev?: boolean;
};

const getState = callable<[], State>("get_state");
const selectPlayer = callable<[string], boolean>("select_player");
const playPause = callable<[], boolean>("play_pause");
const nextTrack = callable<[], boolean>("next");
const prevTrack = callable<[], boolean>("previous");
const seek = callable<[number], boolean>("seek");
const setVolume = callable<[number], boolean>("set_volume");
const setShuffle = callable<[boolean], boolean>("set_shuffle");
const setLoop = callable<[string], boolean>("set_loop");
const launch = callable<[string], boolean>("launch");

type InstallState = { state: "installing" | "done" | "error"; progress: number; message: string } | null;
type CatalogApp = {
  key: string;
  label: string;
  flathub_id: string;
  app_id: string;
  installed: boolean;
  note: string;
  install: InstallState;
  signed_in: boolean | null; // null = can't tell
};
const getCatalog = callable<[], CatalogApp[]>("get_catalog");
const installApp = callable<[string], boolean>("install_app");
const getShortcutId = callable<[string], number | null>("get_shortcut");
const saveShortcutId = callable<[string, number], boolean>("save_shortcut");
const markOpened = callable<[string], boolean>("mark_opened");

declare const SteamClient: any;
declare const appStore: any;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const overviewOf = (id: number) => {
  try {
    return appStore?.GetAppOverviewByAppID?.(id) ?? null;
  } catch {
    return null;
  }
};
const shortcutGameId = (id: number) => ((BigInt(id) << 32n) | 0x02000000n).toString();

// Game Mode only shows windows that Steam launched, so each music app gets a
// Steam shortcut (created once, repaired on every open) that runs it through
// the plugin's own native binary (--launch), which forces X11 and logs errors.
const getLauncherPath = callable<[], string>("get_launcher_path");
type LaunchStatus = { running: boolean; log: string };
const getLaunchStatus = callable<[string], LaunchStatus>("launch_status");

const configureShortcut = (id: number, name: string, launcher: string, appId: string) => {
  const dir = launcher.slice(0, launcher.lastIndexOf("/") + 1);
  SteamClient.Apps.SetShortcutName(id, name);
  SteamClient.Apps.SetShortcutExe(id, `"${launcher}"`);
  SteamClient.Apps.SetShortcutStartDir(id, `"${dir}"`);
  // Recent Steam versions push non-Steam shortcuts through Proton, which can't
  // run Linux apps. A launch-option command placed before %command% runs on the
  // real system *instead of* Proton (the "#" turns the rest into a comment).
  SteamClient.Apps.SetAppLaunchOptions(id, `"${launcher}" --launch ${appId} # %command%`);
  try {
    SteamClient.Apps.SpecifyCompatTool(id, "");
  } catch (e) {
    console.warn("[Now Playing] couldn't clear compat tool", e);
  }
};

const ensureShortcut = async (a: CatalogApp): Promise<number> => {
  const name = a.key === "apple" ? "Apple Music (Cider)" : a.label;
  const launcher = await getLauncherPath();
  let id = await getShortcutId(a.key);
  if (!id || !overviewOf(id)) {
    const dir = launcher.slice(0, launcher.lastIndexOf("/") + 1);
    id = (await SteamClient.Apps.AddShortcut(name, `"${launcher}"`, `"${dir}"`, "")) as number;
    await saveShortcutId(a.key, id);
    await sleep(500);
  }
  configureShortcut(id, name, launcher, a.app_id);
  await sleep(200);
  return id;
};

const openThroughSteam = async (a: CatalogApp): Promise<boolean> => {
  try {
    const id = await ensureShortcut(a);
    let overview = overviewOf(id);
    for (let i = 0; !overview && i < 20; i++) {
      await sleep(150);
      overview = overviewOf(id);
    }
    SteamClient.Apps.RunGame(overview?.m_gameid ?? shortcutGameId(id), "", -1, 100);
    return true;
  } catch (e) {
    console.error("[Now Playing] Steam launch failed, falling back", e);
    return await launch(a.app_id);
  }
};

const MusicApps: FC = () => {
  const [apps, setApps] = useState<CatalogApp[] | null>(null);
  const busy = !!apps?.some((a) => a.install?.state === "installing");
  const prevStates = useRef<Record<string, string | undefined>>({});
  const [launchErrors, setLaunchErrors] = useState<Record<string, string>>({});
  const [openLogs, setOpenLogs] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const list = await getCatalog();
      for (const a of list) {
        const before = prevStates.current[a.key];
        const now = a.install?.state;
        if (before === "installing" && now === "done")
          toaster.toast({ title: `${a.label} installed`, body: "Tap Open to start it.", icon: serviceIcon(a.key) });
        if (before === "installing" && now === "error")
          toaster.toast({ title: `Couldn't install ${a.label}`, body: a.install?.message || "", icon: serviceIcon(a.key) });
        prevStates.current[a.key] = now;
      }
      setApps(list);
      // Show the last failed launch for each installed app, even after the
      // sidebar was closed while the app was starting.
      const errs: Record<string, string> = {};
      for (const a of list.filter((x) => x.installed)) {
        try {
          const st = await getLaunchStatus(a.app_id);
          const m = /exited with code (\d+)/.exec(st.log);
          if (!st.running && m && m[1] !== "0") errs[a.key] = st.log;
        } catch {}
      }
      setLaunchErrors(errs);
    } catch {
      setApps([]);
    }
  }, []);

  useEffect(() => {
    load();
    const id = window.setInterval(load, busy ? 1500 : 10000);
    return () => window.clearInterval(id);
  }, [busy, load]);

  if (!apps) return null;

  return (
    <PanelSection title="Music apps">
      {apps.map((a) => {
        const installing = a.install?.state === "installing";
        const pct = a.install?.progress ?? 0;
        const needsSignIn = a.installed && a.signed_in === false;
        return (
          <div key={a.key}>
          <PanelSectionRow>
            <Focusable
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }}
              flow-children="horizontal"
            >
              <span style={{ color: serviceColor(a.key), fontSize: 22, width: 24, display: "flex" }}>
                {serviceIcon(a.key)}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, color: "#fff" }}>{a.label}</div>
                <div
                  style={{
                    fontSize: 11,
                    color: a.install?.state === "error" ? "#ff8080" : "#8b929a",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {installing
                    ? a.install?.message || "Installing…"
                    : a.install?.state === "error"
                      ? a.install.message
                      : needsSignIn
                        ? "Not signed in yet"
                        : a.installed
                          ? a.signed_in
                            ? "Signed in"
                            : "Installed"
                          : a.note}
                </div>
                {installing && (
                  <div style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.15)", marginTop: 4 }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${Math.max(3, pct)}%`,
                        borderRadius: 2,
                        background: serviceColor(a.key),
                        transition: "width 400ms ease",
                      }}
                    />
                  </div>
                )}
              </div>
              <DialogButton
                style={{
                  ...btn,
                  width: 84,
                  height: 34,
                  fontSize: 13,
                  ...(needsSignIn ? { background: serviceColor(a.key), color: "#fff" } : {}),
                }}
                disabled={installing || (!a.installed && busy)}
                onClick={async () => {
                  if (a.installed) {
                    const ok = await openThroughSteam(a);
                    await markOpened(a.key);
                    toaster.toast({
                      title: !ok
                        ? `Couldn't open ${a.label}`
                        : needsSignIn
                          ? `Sign in to ${a.label}`
                          : `Opening ${a.label}`,
                      body: !ok
                        ? "Try opening it from Desktop Mode once."
                        : needsSignIn
                          ? "Sign in in the app window, start some music, then press the Steam button to come back."
                          : "Press the Steam button to get back to your game. The music keeps playing.",
                      icon: serviceIcon(a.key),
                    });
                    setTimeout(load, 3000);
                    if (ok) {
                      setLaunchErrors((e) => ({ ...e, [a.key]: "" }));
                      await sleep(9000);
                      const st = await getLaunchStatus(a.app_id);
                      if (!st.running) {
                        const msg = st.log || "It closed right after starting.";
                        setLaunchErrors((e) => ({ ...e, [a.key]: msg }));
                        toaster.toast({
                          title: `${a.label} closed right after starting`,
                          body: msg.split("\n").slice(-1)[0],
                          icon: serviceIcon(a.key),
                        });
                      }
                    }
                  } else {
                    await installApp(a.key);
                    load();
                  }
                }}
              >
                {installing ? `${pct}%` : !a.installed ? "Install" : needsSignIn ? "Sign in" : "Open"}
              </DialogButton>
            </Focusable>
          </PanelSectionRow>
          {a.installed && (
            <Focusable style={{ display: "flex", justifyContent: "flex-end", margin: "-2px 0 4px" }}>
              <DialogButton
                style={{ minWidth: 0, width: "auto", padding: "2px 10px", fontSize: 10, height: 22 }}
                onClick={async () => {
                  if (openLogs[a.key] !== undefined) {
                    setOpenLogs((l) => {
                      const n = { ...l };
                      delete n[a.key];
                      return n;
                    });
                    return;
                  }
                  const st = await getLaunchStatus(a.app_id);
                  setOpenLogs((l) => ({
                    ...l,
                    [a.key]: (st.running ? "Running now\n" : "Not running\n") + (st.log || "No log yet."),
                  }));
                }}
              >
                {openLogs[a.key] !== undefined ? "Hide log" : "Log"}
              </DialogButton>
            </Focusable>
          )}
          {openLogs[a.key] !== undefined && !launchErrors[a.key] && (
            <div
              style={{
                fontSize: 10,
                lineHeight: "13px",
                color: "#c7d0da",
                background: "rgba(255,255,255,0.05)",
                borderRadius: 6,
                padding: "6px 8px",
                margin: "0 0 6px",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                fontFamily: "monospace",
              }}
            >
              {openLogs[a.key]}
            </div>
          )}
          {launchErrors[a.key] && (
            <div
              style={{
                fontSize: 10,
                lineHeight: "13px",
                color: "#ffb3b3",
                background: "rgba(255,80,80,0.08)",
                borderRadius: 6,
                padding: "6px 8px",
                margin: "2px 0 6px",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                fontFamily: "monospace",
              }}
            >
              {launchErrors[a.key]}
            </div>
          )}
          </div>
        );
      })}
      <div style={{ fontSize: 11, color: "#8b929a", padding: "4px 0 8px" }}>
        Installed from Flathub. Any app playing music shows up above automatically.
        <br />
        <br />
        Controller in an app: press the Steam button → Controller settings → Edit layout → Templates →
        Web Browser (once per app).
      </div>
    </PanelSection>
  );
};

type UpdateInfo = {
  current: string;
  latest: string | null;
  status: "idle" | "checking" | "up_to_date" | "available" | "downloading" | "installed" | "error";
  message: string;
  auto_update: boolean;
};
const getUpdateInfo = callable<[], UpdateInfo>("get_update_info");
const checkForUpdates = callable<[], UpdateInfo>("check_for_updates");
const setAutoUpdate = callable<[boolean], boolean>("set_auto_update");
const restartDecky = callable<[], boolean>("restart_decky");

const UpdateSection: FC = () => {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const announced = useRef(false);

  useEffect(() => {
    const load = () =>
      getUpdateInfo()
        .then((i) => {
          setInfo(i);
          if (i.status === "installed" && !announced.current) {
            announced.current = true;
            toaster.toast({ title: "Now Playing updated", body: i.message, icon: <FaSyncAlt /> });
          }
        })
        .catch(() => {});
    load();
    const id = window.setInterval(load, 3000);
    return () => window.clearInterval(id);
  }, []);

  if (!info) return null;
  const busy = info.status === "checking" || info.status === "downloading";
  const statusText =
    info.status === "checking" ? "Checking GitHub…"
    : info.status === "downloading" ? `Downloading v${info.latest}…`
    : info.status === "up_to_date" ? "Up to date"
    : info.status === "available" ? `v${info.latest} available`
    : info.status === "installed" ? info.message
    : info.status === "error" ? `Update failed: ${info.message}`
    : "";

  return (
    <PanelSection title={`Version ${info.current}`}>
      {statusText && (
        <div style={{ fontSize: 12, color: info.status === "error" ? "#ff8080" : "#8b929a", paddingBottom: 6 }}>
          {statusText}
        </div>
      )}
      {info.status === "installed" ? (
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => restartDecky()}>
            Restart Decky to finish update
          </ButtonItem>
        </PanelSectionRow>
      ) : (
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={busy} onClick={async () => setInfo(await checkForUpdates())}>
            {busy ? "Working…" : "Check for updates"}
          </ButtonItem>
        </PanelSectionRow>
      )}
      <PanelSectionRow>
        <ToggleField
          label="Auto-update"
          description="Installs new versions from GitHub automatically"
          checked={info.auto_update}
          onChange={async (v: boolean) => {
            await setAutoUpdate(v);
            setInfo({ ...info, auto_update: v });
          }}
        />
      </PanelSectionRow>
    </PanelSection>
  );
};

// ---------- helpers ----------

const fmt = (us: number) => {
  const s = Math.max(0, Math.floor(us / 1_000_000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const serviceIcon = (key: string) =>
  key === "spotify" ? <FaSpotify /> : key === "ytmusic" ? <FaYoutube /> : key === "apple" ? <FaApple /> : <FaMusic />;

const serviceColor = (key: string) =>
  key === "spotify" ? "#1DB954" : key === "ytmusic" ? "#FF0033" : key === "apple" ? "#FA2D48" : "#1a9fff";

const accentFor = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes("spotify")) return "#1DB954";
  if (n.includes("youtube") || n.includes("pear")) return "#FF0033";
  if (n.includes("cider") || n.includes("apple")) return "#FA2D48";
  return "#1a9fff";
};

const btn: CSSProperties = {
  minWidth: 0,
  width: "100%",
  height: 40,
  padding: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 16,
};

// ---------- UI ----------

const Content: FC = () => {
  const visible = useQuickAccessVisible();
  const [state, setState] = useState<State | null>(null);
  const [now, setNow] = useState(Date.now());
  const [vol, setVol] = useState<number | null>(null);
  const volTimer = useRef<number | undefined>();
  const fetchedLocal = useRef(Date.now());
  const [cardFocused, setCardFocused] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await getState();
      fetchedLocal.current = Date.now();
      setState(s);
    } catch (e) {
      console.error("[Now Playing]", e);
    }
  }, []);

  // Poll fast while the sidebar is open, slowly otherwise.
  useEffect(() => {
    refresh();
    const id = window.setInterval(refresh, visible === false ? 5000 : 1000);
    return () => window.clearInterval(id);
  }, [visible, refresh]);

  // Smooth progress bar between polls.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);


  const act = async (fn: () => Promise<boolean>) => {
    await fn();
    setTimeout(refresh, 150);
  };

  const hasTrack = !!state?.active && !!(state?.title || state?.artist);
  const playing = state?.status === "Playing";
  const activeName = state?.players.find((p) => p.id === state.active)?.name ?? "";
  const accent = accentFor(activeName);

  const length = state?.length ?? 0;
  const basePos = state?.position ?? 0;
  const pos = Math.min(length || Infinity, basePos + (playing ? (now - fetchedLocal.current) * 1000 : 0));
  const pct = length > 0 ? Math.min(100, (pos / length) * 100) : 0;

  const loopNext = (l?: string | null) => (l === "None" ? "Playlist" : l === "Playlist" ? "Track" : "None");

  return (
    <>
      {/* ---- Now playing card ---- */}
      <PanelSection>
        <Focusable
          noFocusRing
          onActivate={() => {
            if (state?.active) act(playPause);
          }}
          onGamepadFocus={() => {
            setCardFocused(true);
            cardRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
          }}
          onGamepadBlur={() => setCardFocused(false)}
        >
        <div
          ref={cardRef}
          style={{
            position: "relative",
            borderRadius: 14,
            overflow: "hidden",
            background: "#0e141b",
            boxShadow: cardFocused
              ? `0 0 0 2px ${accent}, 0 6px 20px rgba(0,0,0,0.45)`
              : "0 6px 20px rgba(0,0,0,0.45)",
            transition: "box-shadow 150ms ease",
          }}
        >
          {hasTrack && state?.art && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: `url("${state.art}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                filter: "blur(28px) brightness(0.45) saturate(1.4)",
                transform: "scale(1.4)",
              }}
            />
          )}
          <div
            style={{
              position: "relative",
              padding: "16px 14px 14px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: 196,
                height: 196,
                borderRadius: 10,
                overflow: "hidden",
                background: "linear-gradient(135deg, #23303f, #121a23)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 10px 28px rgba(0,0,0,0.55)",
                transition: "transform 200ms ease",
                transform: playing ? "scale(1)" : "scale(0.94)",
              }}
            >
              {hasTrack && state?.art ? (
                <img src={state.art} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <FaMusic size={56} color="#3d4b5c" />
              )}
            </div>

            <div style={{ marginTop: 12, width: "100%", textAlign: "center" }}>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#fff",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {hasTrack ? state?.title || "Unknown title" : "Nothing playing"}
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "rgba(255,255,255,0.75)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  marginTop: 2,
                }}
              >
                {hasTrack ? state?.artist : "Start Spotify, YouTube Music or Cider"}
              </div>
              {hasTrack && state?.album && (
                <div
                  style={{
                    fontSize: 11,
                    color: "rgba(255,255,255,0.5)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    marginTop: 2,
                  }}
                >
                  {state.album}
                </div>
              )}
            </div>

            {hasTrack && length > 0 && (
              <div style={{ width: "100%", marginTop: 12 }}>
                <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.18)" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${pct}%`,
                      borderRadius: 2,
                      background: accent,
                      transition: "width 250ms linear",
                    }}
                  />
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11,
                    color: "rgba(255,255,255,0.6)",
                    marginTop: 4,
                  }}
                >
                  <span>{fmt(pos)}</span>
                  <span>{fmt(length)}</span>
                </div>
              </div>
            )}

            {activeName && (
              <div
                style={{
                  marginTop: 8,
                  fontSize: 10,
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  color: accent,
                  fontWeight: 700,
                }}
              >
                {playing ? "▶ " : "❚❚ "}
                {activeName}
              </div>
            )}
          </div>
        </div>
        </Focusable>
      </PanelSection>

      {/* ---- Controls ---- */}
      {state?.active && (
        <PanelSection>
          <PanelSectionRow>
            <Focusable style={{ display: "flex", gap: 6 }} flow-children="horizontal">
              <DialogButton style={btn} disabled={state.can_prev === false} onClick={() => act(prevTrack)}>
                <FaStepBackward />
              </DialogButton>
              <DialogButton
                style={{ ...btn, background: accent, color: "#fff", fontSize: 18 }}
                onClick={() => act(playPause)}
              >
                {playing ? <FaPause /> : <FaPlay />}
              </DialogButton>
              <DialogButton style={btn} disabled={state.can_next === false} onClick={() => act(nextTrack)}>
                <FaStepForward />
              </DialogButton>
            </Focusable>
          </PanelSectionRow>

          <PanelSectionRow>
            <Focusable style={{ display: "flex", gap: 6, marginTop: 6 }} flow-children="horizontal">
              <DialogButton style={btn} disabled={!state.can_seek} onClick={() => act(() => seek(-10))}>
                <FaBackward size={12} />
                <span style={{ fontSize: 11, marginLeft: 4 }}>10</span>
              </DialogButton>
              {state.shuffle !== null && state.shuffle !== undefined && (
                <DialogButton
                  style={{ ...btn, color: state.shuffle ? accent : undefined }}
                  onClick={() => act(() => setShuffle(!state.shuffle))}
                >
                  <FaRandom />
                </DialogButton>
              )}
              {state.loop && (
                <DialogButton
                  style={{ ...btn, color: state.loop !== "None" ? accent : undefined }}
                  onClick={() => act(() => setLoop(loopNext(state.loop)))}
                >
                  <FaRedo />
                  {state.loop === "Track" && <span style={{ fontSize: 10, marginLeft: 3 }}>1</span>}
                </DialogButton>
              )}
              <DialogButton style={btn} disabled={!state.can_seek} onClick={() => act(() => seek(10))}>
                <span style={{ fontSize: 11, marginRight: 4 }}>10</span>
                <FaForward size={12} />
              </DialogButton>
            </Focusable>
          </PanelSectionRow>

          {typeof state.volume === "number" && (
            <PanelSectionRow>
              <SliderField
                label="App volume"
                icon={<FaVolumeDown />}
                value={vol ?? Math.round(state.volume * 100)}
                min={0}
                max={100}
                step={5}
                showValue
                onChange={(v: number) => {
                  setVol(v);
                  window.clearTimeout(volTimer.current);
                  volTimer.current = window.setTimeout(async () => {
                    await setVolume(v / 100);
                    setVol(null);
                    refresh();
                  }, 200);
                }}
              />
            </PanelSectionRow>
          )}

          {state.players.length > 1 && (
            <PanelSectionRow>
              <Dropdown
                rgOptions={state.players.map((p) => ({ data: p.id, label: p.name }))}
                selectedOption={state.active}
                onChange={async (o) => {
                  await selectPlayer(o.data as string);
                  refresh();
                }}
              />
            </PanelSectionRow>
          )}
        </PanelSection>
      )}

      <MusicApps />

      <UpdateSection />
    </>
  );
};

// ---------- own icon in the main Quick Access sidebar ----------

const TAB_ID = 0x4e50_4c59; // "NPLY": unlikely to clash with other tabs

type TabsHook = {
  tabs: { id: number }[];
  add: (tab: { id: number; title: any; content: any; icon: any }) => void;
  removeById: (id: number) => void;
};

const getTabsHook = (): TabsHook | null => {
  const hook = (window as any).__TABS_HOOK_INSTANCE;
  if (hook && Array.isArray(hook.tabs) && typeof hook.add === "function" && typeof hook.removeById === "function") {
    return hook as TabsHook;
  }
  return null;
};

const SidebarTab: FC = () => {
  useEffect(() => {
    if (hasDuplicateTabs()) resetDeckyTabs();
  }, []);
  return <SidebarTabBody />;
};

const SidebarTabBody: FC = () => (
  <div style={{ display: "flex", flexDirection: "column" }}>
    <div className={staticClasses.Title} style={{ padding: "0 16px", marginBottom: 4 }}>
      Now Playing
    </div>
    <Content />
  </div>
);

// Decky only re-adds its sidebar tabs when the number it expects differs from
// what's on screen, and then appends ALL of them without removing the old ones.
// Adding a tab after the sidebar has rendered once therefore duplicates every
// Decky tab on each redraw. Clearing Decky's entries from Steam's live tab
// list makes Decky rebuild it exactly once, cleanly.
const findLiveTabArrays = (): any[][] => {
  const found = new Set<any[]>();
  try {
    const rootEl = document.getElementById("root");
    const root = rootEl && getReactRoot(rootEl);
    if (!root) return [];
    const stack: any[] = [root];
    let visited = 0;
    while (stack.length && visited < 30000) {
      const node = stack.pop();
      visited++;
      for (const props of [node?.memoizedProps, node?.pendingProps]) {
        const tabs = props?.tabs;
        if (Array.isArray(tabs) && tabs.some((t: any) => t?.decky === true)) found.add(tabs);
      }
      if (node?.sibling) stack.push(node.sibling);
      if (node?.child) stack.push(node.child);
    }
  } catch (e) {
    console.error("[Now Playing] tab scan failed", e);
  }
  return [...found];
};

const resetDeckyTabs = () => {
  for (const tabs of findLiveTabArrays()) {
    for (let i = tabs.length - 1; i >= 0; i--) {
      if (tabs[i]?.decky === true) tabs.splice(i, 1);
    }
  }
};

const hasDuplicateTabs = () =>
  findLiveTabArrays().some((tabs) => {
    const keys = tabs.filter((t: any) => t?.decky).map((t: any) => String(t.key));
    return new Set(keys).size !== keys.length;
  });

let addedTab = false;
let retryTimer: number | undefined;

const addSidebarTab = (attempt = 0) => {
  const hook = getTabsHook();
  if (!hook) {
    // Decky may not be ready yet right after boot; try again for ~30s.
    if (attempt < 30) retryTimer = window.setTimeout(() => addSidebarTab(attempt + 1), 1000);
    return;
  }
  hook.removeById(TAB_ID); // never register twice
  hook.add({
    id: TAB_ID,
    title: null,
    content: <SidebarTab />,
    icon: <FaMusic />,
  });
  resetDeckyTabs();
  addedTab = true;
};

export default definePlugin(() => {
  addSidebarTab();

  return {
    name: "Now Playing",
    titleView: <div className={staticClasses.Title}>Now Playing</div>,
    // Still available inside Decky's menu too, in case the sidebar icon can't be added.
    content: <Content />,
    icon: <FaMusic />,
    onDismount() {
      window.clearTimeout(retryTimer);
      if (addedTab) {
        getTabsHook()?.removeById(TAB_ID);
        resetDeckyTabs();
      }
      addedTab = false;
    },
  };
});
