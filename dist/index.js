const manifest = {"name":"Now Playing"};
const API_VERSION = 3;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const callable = api.callable;
const toaster = api.toaster;
const useQuickAccessVisible = api.useQuickAccessVisible;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(e, t) { if (null == e) return {}; var o, r, i = _objectWithoutPropertiesLoose(e, t); if (Object.getOwnPropertySymbols) { var n = Object.getOwnPropertySymbols(e); for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]); } return i; }
function _objectWithoutPropertiesLoose(r, e) { if (null == r) return {}; var t = {}; for (var n in r) if ({}.hasOwnProperty.call(r, n)) { if (-1 !== e.indexOf(n)) continue; t[n] = r[n]; } return t; }
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var attr = props.attr,
      size = props.size,
      title = props.title,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function FaYoutube (props) {
  return GenIcon({"attr":{"viewBox":"0 0 576 512"},"child":[{"tag":"path","attr":{"d":"M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z"},"child":[]}]})(props);
}function FaSpotify (props) {
  return GenIcon({"attr":{"viewBox":"0 0 496 512"},"child":[{"tag":"path","attr":{"d":"M248 8C111.1 8 0 119.1 0 256s111.1 248 248 248 248-111.1 248-248S384.9 8 248 8zm100.7 364.9c-4.2 0-6.8-1.3-10.7-3.6-62.4-37.6-135-39.2-206.7-24.5-3.9 1-9 2.6-11.9 2.6-9.7 0-15.8-7.7-15.8-15.8 0-10.3 6.1-15.2 13.6-16.8 81.9-18.1 165.6-16.5 237 26.2 6.1 3.9 9.7 7.4 9.7 16.5s-7.1 15.4-15.2 15.4zm26.9-65.6c-5.2 0-8.7-2.3-12.3-4.2-62.5-37-155.7-51.9-238.6-29.4-4.8 1.3-7.4 2.6-11.9 2.6-10.7 0-19.4-8.7-19.4-19.4s5.2-17.8 15.5-20.7c27.8-7.8 56.2-13.6 97.8-13.6 64.9 0 127.6 16.1 177 45.5 8.1 4.8 11.3 11 11.3 19.7-.1 10.8-8.5 19.5-19.4 19.5zm31-76.2c-5.2 0-8.4-1.3-12.9-3.9-71.2-42.5-198.5-52.7-280.9-29.7-3.6 1-8.1 2.6-12.9 2.6-13.2 0-23.3-10.3-23.3-23.6 0-13.6 8.4-21.3 17.4-23.9 35.2-10.3 74.6-15.2 117.5-15.2 73 0 149.5 15.2 205.4 47.8 7.8 4.5 12.9 10.7 12.9 22.6 0 13.6-11 23.3-23.2 23.3z"},"child":[]}]})(props);
}function FaApple (props) {
  return GenIcon({"attr":{"viewBox":"0 0 384 512"},"child":[{"tag":"path","attr":{"d":"M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"},"child":[]}]})(props);
}function FaVolumeDown (props) {
  return GenIcon({"attr":{"viewBox":"0 0 384 512"},"child":[{"tag":"path","attr":{"d":"M215.03 72.04L126.06 161H24c-13.26 0-24 10.74-24 24v144c0 13.25 10.74 24 24 24h102.06l88.97 88.95c15.03 15.03 40.97 4.47 40.97-16.97V89.02c0-21.47-25.96-31.98-40.97-16.98zm123.2 108.08c-11.58-6.33-26.19-2.16-32.61 9.45-6.39 11.61-2.16 26.2 9.45 32.61C327.98 229.28 336 242.62 336 257c0 14.38-8.02 27.72-20.92 34.81-11.61 6.41-15.84 21-9.45 32.61 6.43 11.66 21.05 15.8 32.61 9.45 28.23-15.55 45.77-45 45.77-76.88s-17.54-61.32-45.78-76.87z"},"child":[]}]})(props);
}function FaSyncAlt (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M370.72 133.28C339.458 104.008 298.888 87.962 255.848 88c-77.458.068-144.328 53.178-162.791 126.85-1.344 5.363-6.122 9.15-11.651 9.15H24.103c-7.498 0-13.194-6.807-11.807-14.176C33.933 94.924 134.813 8 256 8c66.448 0 126.791 26.136 171.315 68.685L463.03 40.97C478.149 25.851 504 36.559 504 57.941V192c0 13.255-10.745 24-24 24H345.941c-21.382 0-32.09-25.851-16.971-40.971l41.75-41.749zM32 296h134.059c21.382 0 32.09 25.851 16.971 40.971l-41.75 41.75c31.262 29.273 71.835 45.319 114.876 45.28 77.418-.07 144.315-53.144 162.787-126.849 1.344-5.363 6.122-9.15 11.651-9.15h57.304c7.498 0 13.194 6.807 11.807 14.176C478.067 417.076 377.187 504 256 504c-66.448 0-126.791-26.136-171.315-68.685L48.97 471.03C33.851 486.149 8 475.441 8 454.059V320c0-13.255 10.745-24 24-24z"},"child":[]}]})(props);
}function FaStepForward (props) {
  return GenIcon({"attr":{"viewBox":"0 0 448 512"},"child":[{"tag":"path","attr":{"d":"M384 44v424c0 6.6-5.4 12-12 12h-48c-6.6 0-12-5.4-12-12V291.6l-195.5 181C95.9 489.7 64 475.4 64 448V64c0-27.4 31.9-41.7 52.5-24.6L312 219.3V44c0-6.6 5.4-12 12-12h48c6.6 0 12 5.4 12 12z"},"child":[]}]})(props);
}function FaStepBackward (props) {
  return GenIcon({"attr":{"viewBox":"0 0 448 512"},"child":[{"tag":"path","attr":{"d":"M64 468V44c0-6.6 5.4-12 12-12h48c6.6 0 12 5.4 12 12v176.4l195.5-181C352.1 22.3 384 36.6 384 64v384c0 27.4-31.9 41.7-52.5 24.6L136 292.7V468c0 6.6-5.4 12-12 12H76c-6.6 0-12-5.4-12-12z"},"child":[]}]})(props);
}function FaRedo (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M500.33 0h-47.41a12 12 0 0 0-12 12.57l4 82.76A247.42 247.42 0 0 0 256 8C119.34 8 7.9 119.53 8 256.19 8.1 393.07 119.1 504 256 504a247.1 247.1 0 0 0 166.18-63.91 12 12 0 0 0 .48-17.43l-34-34a12 12 0 0 0-16.38-.55A176 176 0 1 1 402.1 157.8l-101.53-4.87a12 12 0 0 0-12.57 12v47.41a12 12 0 0 0 12 12h200.33a12 12 0 0 0 12-12V12a12 12 0 0 0-12-12z"},"child":[]}]})(props);
}function FaRandom (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M504.971 359.029c9.373 9.373 9.373 24.569 0 33.941l-80 79.984c-15.01 15.01-40.971 4.49-40.971-16.971V416h-58.785a12.004 12.004 0 0 1-8.773-3.812l-70.556-75.596 53.333-57.143L352 336h32v-39.981c0-21.438 25.943-31.998 40.971-16.971l80 79.981zM12 176h84l52.781 56.551 53.333-57.143-70.556-75.596A11.999 11.999 0 0 0 122.785 96H12c-6.627 0-12 5.373-12 12v56c0 6.627 5.373 12 12 12zm372 0v39.984c0 21.46 25.961 31.98 40.971 16.971l80-79.984c9.373-9.373 9.373-24.569 0-33.941l-80-79.981C409.943 24.021 384 34.582 384 56.019V96h-58.785a12.004 12.004 0 0 0-8.773 3.812L96 336H12c-6.627 0-12 5.373-12 12v56c0 6.627 5.373 12 12 12h110.785c3.326 0 6.503-1.381 8.773-3.812L352 176h32z"},"child":[]}]})(props);
}function FaPlay (props) {
  return GenIcon({"attr":{"viewBox":"0 0 448 512"},"child":[{"tag":"path","attr":{"d":"M424.4 214.7L72.4 6.6C43.8-10.3 0 6.1 0 47.9V464c0 37.5 40.7 60.1 72.4 41.3l352-208c31.4-18.5 31.5-64.1 0-82.6z"},"child":[]}]})(props);
}function FaPause (props) {
  return GenIcon({"attr":{"viewBox":"0 0 448 512"},"child":[{"tag":"path","attr":{"d":"M144 479H48c-26.5 0-48-21.5-48-48V79c0-26.5 21.5-48 48-48h96c26.5 0 48 21.5 48 48v352c0 26.5-21.5 48-48 48zm304-48V79c0-26.5-21.5-48-48-48h-96c-26.5 0-48 21.5-48 48v352c0 26.5 21.5 48 48 48h96c26.5 0 48-21.5 48-48z"},"child":[]}]})(props);
}function FaMusic (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M470.38 1.51L150.41 96A32 32 0 0 0 128 126.51v261.41A139 139 0 0 0 96 384c-53 0-96 28.66-96 64s43 64 96 64 96-28.66 96-64V214.32l256-75v184.61a138.4 138.4 0 0 0-32-3.93c-53 0-96 28.66-96 64s43 64 96 64 96-28.65 96-64V32a32 32 0 0 0-41.62-30.49z"},"child":[]}]})(props);
}function FaForward (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M500.5 231.4l-192-160C287.9 54.3 256 68.6 256 96v320c0 27.4 31.9 41.8 52.5 24.6l192-160c15.3-12.8 15.3-36.4 0-49.2zm-256 0l-192-160C31.9 54.3 0 68.6 0 96v320c0 27.4 31.9 41.8 52.5 24.6l192-160c15.3-12.8 15.3-36.4 0-49.2z"},"child":[]}]})(props);
}function FaBackward (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M11.5 280.6l192 160c20.6 17.2 52.5 2.8 52.5-24.6V96c0-27.4-31.9-41.8-52.5-24.6l-192 160c-15.3 12.8-15.3 36.4 0 49.2zm256 0l192 160c20.6 17.2 52.5 2.8 52.5-24.6V96c0-27.4-31.9-41.8-52.5-24.6l-192 160c-15.3 12.8-15.3 36.4 0 49.2z"},"child":[]}]})(props);
}

const getState = callable("get_state");
const selectPlayer = callable("select_player");
const playPause = callable("play_pause");
const nextTrack = callable("next");
const prevTrack = callable("previous");
const seek = callable("seek");
const setVolume = callable("set_volume");
const setShuffle = callable("set_shuffle");
const setLoop = callable("set_loop");
const launch = callable("launch");
const getCatalog = callable("get_catalog");
const installApp = callable("install_app");
const getShortcutId = callable("get_shortcut");
const saveShortcutId = callable("save_shortcut");
const markOpened = callable("mark_opened");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const overviewOf = (id) => {
    try {
        return appStore?.GetAppOverviewByAppID?.(id) ?? null;
    }
    catch {
        return null;
    }
};
const shortcutGameId = (id) => ((BigInt(id) << 32n) | 0x02000000n).toString();
// Game Mode only shows windows that Steam launched, so each music app gets a
// Steam shortcut (created once, repaired on every open) that runs it through
// the plugin's own native binary (--launch), which forces X11 and logs errors.
const getLauncherPath = callable("get_launcher_path");
const getLaunchStatus = callable("launch_status");
const configureShortcut = (id, name, launcher, appId) => {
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
    }
    catch (e) {
        console.warn("[Now Playing] couldn't clear compat tool", e);
    }
};
const ensureShortcut = async (a) => {
    const name = a.key === "apple" ? "Apple Music (Cider)" : a.label;
    const launcher = await getLauncherPath();
    let id = await getShortcutId(a.key);
    if (!id || !overviewOf(id)) {
        const dir = launcher.slice(0, launcher.lastIndexOf("/") + 1);
        id = (await SteamClient.Apps.AddShortcut(name, `"${launcher}"`, `"${dir}"`, ""));
        await saveShortcutId(a.key, id);
        await sleep(500);
    }
    configureShortcut(id, name, launcher, a.app_id);
    await sleep(200);
    return id;
};
const openThroughSteam = async (a) => {
    try {
        const id = await ensureShortcut(a);
        let overview = overviewOf(id);
        for (let i = 0; !overview && i < 20; i++) {
            await sleep(150);
            overview = overviewOf(id);
        }
        SteamClient.Apps.RunGame(overview?.m_gameid ?? shortcutGameId(id), "", -1, 100);
        return true;
    }
    catch (e) {
        console.error("[Now Playing] Steam launch failed, falling back", e);
        return await launch(a.app_id);
    }
};
const MusicApps = () => {
    const [apps, setApps] = SP_REACT.useState(null);
    const busy = !!apps?.some((a) => a.install?.state === "installing");
    const prevStates = SP_REACT.useRef({});
    const [launchErrors, setLaunchErrors] = SP_REACT.useState({});
    const [openLogs, setOpenLogs] = SP_REACT.useState({});
    const load = SP_REACT.useCallback(async () => {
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
            const errs = {};
            for (const a of list.filter((x) => x.installed)) {
                try {
                    const st = await getLaunchStatus(a.app_id);
                    const m = /exited with code (\d+)/.exec(st.log);
                    if (!st.running && m && m[1] !== "0")
                        errs[a.key] = st.log;
                }
                catch { }
            }
            setLaunchErrors(errs);
        }
        catch {
            setApps([]);
        }
    }, []);
    SP_REACT.useEffect(() => {
        load();
        const id = window.setInterval(load, busy ? 1500 : 10000);
        return () => window.clearInterval(id);
    }, [busy, load]);
    if (!apps)
        return null;
    return (window.SP_REACT.createElement(DFL.PanelSection, { title: "Music apps" },
        apps.map((a) => {
            const installing = a.install?.state === "installing";
            const pct = a.install?.progress ?? 0;
            const needsSignIn = a.installed && a.signed_in === false;
            return (window.SP_REACT.createElement("div", { key: a.key },
                window.SP_REACT.createElement(DFL.PanelSectionRow, null,
                    window.SP_REACT.createElement(DFL.Focusable, { style: { display: "flex", alignItems: "center", gap: 10, padding: "4px 0" }, "flow-children": "horizontal" },
                        window.SP_REACT.createElement("span", { style: { color: serviceColor(a.key), fontSize: 22, width: 24, display: "flex" } }, serviceIcon(a.key)),
                        window.SP_REACT.createElement("div", { style: { flex: 1, minWidth: 0 } },
                            window.SP_REACT.createElement("div", { style: { fontSize: 14, color: "#fff" } }, a.label),
                            window.SP_REACT.createElement("div", { style: {
                                    fontSize: 11,
                                    color: a.install?.state === "error" ? "#ff8080" : "#8b929a",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                } }, installing
                                ? a.install?.message || "Installing…"
                                : a.install?.state === "error"
                                    ? a.install.message
                                    : needsSignIn
                                        ? "Not signed in yet"
                                        : a.installed
                                            ? a.signed_in
                                                ? "Signed in"
                                                : "Installed"
                                            : a.note),
                            installing && (window.SP_REACT.createElement("div", { style: { height: 3, borderRadius: 2, background: "rgba(255,255,255,0.15)", marginTop: 4 } },
                                window.SP_REACT.createElement("div", { style: {
                                        height: "100%",
                                        width: `${Math.max(3, pct)}%`,
                                        borderRadius: 2,
                                        background: serviceColor(a.key),
                                        transition: "width 400ms ease",
                                    } })))),
                        window.SP_REACT.createElement(DFL.DialogButton, { style: {
                                ...btn,
                                width: 84,
                                height: 34,
                                fontSize: 13,
                                ...(needsSignIn ? { background: serviceColor(a.key), color: "#fff" } : {}),
                            }, disabled: installing || (!a.installed && busy), onClick: async () => {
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
                                }
                                else {
                                    await installApp(a.key);
                                    load();
                                }
                            } }, installing ? `${pct}%` : !a.installed ? "Install" : needsSignIn ? "Sign in" : "Open"))),
                a.installed && (window.SP_REACT.createElement(DFL.Focusable, { style: { display: "flex", justifyContent: "flex-end", margin: "-2px 0 4px" } },
                    window.SP_REACT.createElement(DFL.DialogButton, { style: { minWidth: 0, width: "auto", padding: "2px 10px", fontSize: 10, height: 22 }, onClick: async () => {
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
                        } }, openLogs[a.key] !== undefined ? "Hide log" : "Log"))),
                openLogs[a.key] !== undefined && !launchErrors[a.key] && (window.SP_REACT.createElement("div", { style: {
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
                    } }, openLogs[a.key])),
                launchErrors[a.key] && (window.SP_REACT.createElement("div", { style: {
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
                    } }, launchErrors[a.key]))));
        }),
        window.SP_REACT.createElement("div", { style: { fontSize: 11, color: "#8b929a", padding: "4px 0 8px" } },
            "Installed from Flathub. Any app playing music shows up above automatically.",
            window.SP_REACT.createElement("br", null),
            window.SP_REACT.createElement("br", null),
            "Controller in an app: press the Steam button \u2192 Controller settings \u2192 Edit layout \u2192 Templates \u2192 Web Browser (once per app).")));
};
const getUpdateInfo = callable("get_update_info");
const checkForUpdates = callable("check_for_updates");
const setAutoUpdate = callable("set_auto_update");
const restartDecky = callable("restart_decky");
const UpdateSection = () => {
    const [info, setInfo] = SP_REACT.useState(null);
    const announced = SP_REACT.useRef(false);
    SP_REACT.useEffect(() => {
        const load = () => getUpdateInfo()
            .then((i) => {
            setInfo(i);
            if (i.status === "installed" && !announced.current) {
                announced.current = true;
                toaster.toast({ title: "Now Playing updated", body: i.message, icon: window.SP_REACT.createElement(FaSyncAlt, null) });
            }
        })
            .catch(() => { });
        load();
        const id = window.setInterval(load, 3000);
        return () => window.clearInterval(id);
    }, []);
    if (!info)
        return null;
    const busy = info.status === "checking" || info.status === "downloading";
    const statusText = info.status === "checking" ? "Checking GitHub…"
        : info.status === "downloading" ? `Downloading v${info.latest}…`
            : info.status === "up_to_date" ? "Up to date"
                : info.status === "available" ? `v${info.latest} available`
                    : info.status === "installed" ? info.message
                        : info.status === "error" ? `Update failed: ${info.message}`
                            : "";
    return (window.SP_REACT.createElement(DFL.PanelSection, { title: `Version ${info.current}` },
        statusText && (window.SP_REACT.createElement("div", { style: { fontSize: 12, color: info.status === "error" ? "#ff8080" : "#8b929a", paddingBottom: 6 } }, statusText)),
        info.status === "installed" ? (window.SP_REACT.createElement(DFL.PanelSectionRow, null,
            window.SP_REACT.createElement(DFL.ButtonItem, { layout: "below", onClick: () => restartDecky() }, "Restart Decky to finish update"))) : (window.SP_REACT.createElement(DFL.PanelSectionRow, null,
            window.SP_REACT.createElement(DFL.ButtonItem, { layout: "below", disabled: busy, onClick: async () => setInfo(await checkForUpdates()) }, busy ? "Working…" : "Check for updates"))),
        window.SP_REACT.createElement(DFL.PanelSectionRow, null,
            window.SP_REACT.createElement(DFL.ToggleField, { label: "Auto-update", description: "Installs new versions from GitHub automatically", checked: info.auto_update, onChange: async (v) => {
                    await setAutoUpdate(v);
                    setInfo({ ...info, auto_update: v });
                } }))));
};
// ---------- helpers ----------
const fmt = (us) => {
    const s = Math.max(0, Math.floor(us / 1000000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const serviceIcon = (key) => key === "spotify" ? window.SP_REACT.createElement(FaSpotify, null) : key === "ytmusic" ? window.SP_REACT.createElement(FaYoutube, null) : key === "apple" ? window.SP_REACT.createElement(FaApple, null) : window.SP_REACT.createElement(FaMusic, null);
const serviceColor = (key) => key === "spotify" ? "#1DB954" : key === "ytmusic" ? "#FF0033" : key === "apple" ? "#FA2D48" : "#1a9fff";
const accentFor = (name) => {
    const n = name.toLowerCase();
    if (n.includes("spotify"))
        return "#1DB954";
    if (n.includes("youtube") || n.includes("pear"))
        return "#FF0033";
    if (n.includes("cider") || n.includes("apple"))
        return "#FA2D48";
    return "#1a9fff";
};
const btn = {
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
const Content = () => {
    const visible = useQuickAccessVisible();
    const [state, setState] = SP_REACT.useState(null);
    const [now, setNow] = SP_REACT.useState(Date.now());
    const [vol, setVol] = SP_REACT.useState(null);
    const volTimer = SP_REACT.useRef();
    const fetchedLocal = SP_REACT.useRef(Date.now());
    const [cardFocused, setCardFocused] = SP_REACT.useState(false);
    const cardRef = SP_REACT.useRef(null);
    const refresh = SP_REACT.useCallback(async () => {
        try {
            const s = await getState();
            fetchedLocal.current = Date.now();
            setState(s);
        }
        catch (e) {
            console.error("[Now Playing]", e);
        }
    }, []);
    // Poll fast while the sidebar is open, slowly otherwise.
    SP_REACT.useEffect(() => {
        refresh();
        const id = window.setInterval(refresh, visible === false ? 5000 : 1000);
        return () => window.clearInterval(id);
    }, [visible, refresh]);
    // Smooth progress bar between polls.
    SP_REACT.useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), 250);
        return () => window.clearInterval(id);
    }, []);
    const act = async (fn) => {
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
    const loopNext = (l) => (l === "None" ? "Playlist" : l === "Playlist" ? "Track" : "None");
    return (window.SP_REACT.createElement(window.SP_REACT.Fragment, null,
        window.SP_REACT.createElement(DFL.PanelSection, null,
            window.SP_REACT.createElement(DFL.Focusable, { noFocusRing: true, onActivate: () => {
                    if (state?.active)
                        act(playPause);
                }, onGamepadFocus: () => {
                    setCardFocused(true);
                    cardRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
                }, onGamepadBlur: () => setCardFocused(false) },
                window.SP_REACT.createElement("div", { ref: cardRef, style: {
                        position: "relative",
                        borderRadius: 14,
                        overflow: "hidden",
                        background: "#0e141b",
                        boxShadow: cardFocused
                            ? `0 0 0 2px ${accent}, 0 6px 20px rgba(0,0,0,0.45)`
                            : "0 6px 20px rgba(0,0,0,0.45)",
                        transition: "box-shadow 150ms ease",
                    } },
                    hasTrack && state?.art && (window.SP_REACT.createElement("div", { style: {
                            position: "absolute",
                            inset: 0,
                            backgroundImage: `url("${state.art}")`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                            filter: "blur(28px) brightness(0.45) saturate(1.4)",
                            transform: "scale(1.4)",
                        } })),
                    window.SP_REACT.createElement("div", { style: {
                            position: "relative",
                            padding: "16px 14px 14px",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                        } },
                        window.SP_REACT.createElement("div", { style: {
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
                            } }, hasTrack && state?.art ? (window.SP_REACT.createElement("img", { src: state.art, style: { width: "100%", height: "100%", objectFit: "cover" } })) : (window.SP_REACT.createElement(FaMusic, { size: 56, color: "#3d4b5c" }))),
                        window.SP_REACT.createElement("div", { style: { marginTop: 12, width: "100%", textAlign: "center" } },
                            window.SP_REACT.createElement("div", { style: {
                                    fontSize: 16,
                                    fontWeight: 700,
                                    color: "#fff",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                } }, hasTrack ? state?.title || "Unknown title" : "Nothing playing"),
                            window.SP_REACT.createElement("div", { style: {
                                    fontSize: 13,
                                    color: "rgba(255,255,255,0.75)",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    marginTop: 2,
                                } }, hasTrack ? state?.artist : "Start Spotify, YouTube Music or Cider"),
                            hasTrack && state?.album && (window.SP_REACT.createElement("div", { style: {
                                    fontSize: 11,
                                    color: "rgba(255,255,255,0.5)",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    marginTop: 2,
                                } }, state.album))),
                        hasTrack && length > 0 && (window.SP_REACT.createElement("div", { style: { width: "100%", marginTop: 12 } },
                            window.SP_REACT.createElement("div", { style: { height: 4, borderRadius: 2, background: "rgba(255,255,255,0.18)" } },
                                window.SP_REACT.createElement("div", { style: {
                                        height: "100%",
                                        width: `${pct}%`,
                                        borderRadius: 2,
                                        background: accent,
                                        transition: "width 250ms linear",
                                    } })),
                            window.SP_REACT.createElement("div", { style: {
                                    display: "flex",
                                    justifyContent: "space-between",
                                    fontSize: 11,
                                    color: "rgba(255,255,255,0.6)",
                                    marginTop: 4,
                                } },
                                window.SP_REACT.createElement("span", null, fmt(pos)),
                                window.SP_REACT.createElement("span", null, fmt(length))))),
                        activeName && (window.SP_REACT.createElement("div", { style: {
                                marginTop: 8,
                                fontSize: 10,
                                letterSpacing: 1,
                                textTransform: "uppercase",
                                color: accent,
                                fontWeight: 700,
                            } },
                            playing ? "▶ " : "❚❚ ",
                            activeName)))))),
        state?.active && (window.SP_REACT.createElement(DFL.PanelSection, null,
            window.SP_REACT.createElement(DFL.PanelSectionRow, null,
                window.SP_REACT.createElement(DFL.Focusable, { style: { display: "flex", gap: 6 }, "flow-children": "horizontal" },
                    window.SP_REACT.createElement(DFL.DialogButton, { style: btn, disabled: state.can_prev === false, onClick: () => act(prevTrack) },
                        window.SP_REACT.createElement(FaStepBackward, null)),
                    window.SP_REACT.createElement(DFL.DialogButton, { style: { ...btn, background: accent, color: "#fff", fontSize: 18 }, onClick: () => act(playPause) }, playing ? window.SP_REACT.createElement(FaPause, null) : window.SP_REACT.createElement(FaPlay, null)),
                    window.SP_REACT.createElement(DFL.DialogButton, { style: btn, disabled: state.can_next === false, onClick: () => act(nextTrack) },
                        window.SP_REACT.createElement(FaStepForward, null)))),
            window.SP_REACT.createElement(DFL.PanelSectionRow, null,
                window.SP_REACT.createElement(DFL.Focusable, { style: { display: "flex", gap: 6, marginTop: 6 }, "flow-children": "horizontal" },
                    window.SP_REACT.createElement(DFL.DialogButton, { style: btn, disabled: !state.can_seek, onClick: () => act(() => seek(-10)) },
                        window.SP_REACT.createElement(FaBackward, { size: 12 }),
                        window.SP_REACT.createElement("span", { style: { fontSize: 11, marginLeft: 4 } }, "10")),
                    state.shuffle !== null && state.shuffle !== undefined && (window.SP_REACT.createElement(DFL.DialogButton, { style: { ...btn, color: state.shuffle ? accent : undefined }, onClick: () => act(() => setShuffle(!state.shuffle)) },
                        window.SP_REACT.createElement(FaRandom, null))),
                    state.loop && (window.SP_REACT.createElement(DFL.DialogButton, { style: { ...btn, color: state.loop !== "None" ? accent : undefined }, onClick: () => act(() => setLoop(loopNext(state.loop))) },
                        window.SP_REACT.createElement(FaRedo, null),
                        state.loop === "Track" && window.SP_REACT.createElement("span", { style: { fontSize: 10, marginLeft: 3 } }, "1"))),
                    window.SP_REACT.createElement(DFL.DialogButton, { style: btn, disabled: !state.can_seek, onClick: () => act(() => seek(10)) },
                        window.SP_REACT.createElement("span", { style: { fontSize: 11, marginRight: 4 } }, "10"),
                        window.SP_REACT.createElement(FaForward, { size: 12 })))),
            typeof state.volume === "number" && (window.SP_REACT.createElement(DFL.PanelSectionRow, null,
                window.SP_REACT.createElement(DFL.SliderField, { label: "App volume", icon: window.SP_REACT.createElement(FaVolumeDown, null), value: vol ?? Math.round(state.volume * 100), min: 0, max: 100, step: 5, showValue: true, onChange: (v) => {
                        setVol(v);
                        window.clearTimeout(volTimer.current);
                        volTimer.current = window.setTimeout(async () => {
                            await setVolume(v / 100);
                            setVol(null);
                            refresh();
                        }, 200);
                    } }))),
            state.players.length > 1 && (window.SP_REACT.createElement(DFL.PanelSectionRow, null,
                window.SP_REACT.createElement(DFL.Dropdown, { rgOptions: state.players.map((p) => ({ data: p.id, label: p.name })), selectedOption: state.active, onChange: async (o) => {
                        await selectPlayer(o.data);
                        refresh();
                    } }))))),
        window.SP_REACT.createElement(MusicApps, null),
        window.SP_REACT.createElement(UpdateSection, null)));
};
// ---------- own icon in the main Quick Access sidebar ----------
const TAB_ID = 1313885273; // "NPLY": unlikely to clash with other tabs
const getTabsHook = () => {
    const hook = window.__TABS_HOOK_INSTANCE;
    if (hook && Array.isArray(hook.tabs) && typeof hook.add === "function" && typeof hook.removeById === "function") {
        return hook;
    }
    return null;
};
const SidebarTab = () => {
    SP_REACT.useEffect(() => {
        if (hasDuplicateTabs())
            resetDeckyTabs();
    }, []);
    return window.SP_REACT.createElement(SidebarTabBody, null);
};
const SidebarTabBody = () => (window.SP_REACT.createElement("div", { style: { display: "flex", flexDirection: "column" } },
    window.SP_REACT.createElement("div", { className: DFL.staticClasses.Title, style: { padding: "0 16px", marginBottom: 4 } }, "Now Playing"),
    window.SP_REACT.createElement(Content, null)));
// Decky only re-adds its sidebar tabs when the number it expects differs from
// what's on screen, and then appends ALL of them without removing the old ones.
// Adding a tab after the sidebar has rendered once therefore duplicates every
// Decky tab on each redraw. Clearing Decky's entries from Steam's live tab
// list makes Decky rebuild it exactly once, cleanly.
const findLiveTabArrays = () => {
    const found = new Set();
    try {
        const rootEl = document.getElementById("root");
        const root = rootEl && DFL.getReactRoot(rootEl);
        if (!root)
            return [];
        const stack = [root];
        let visited = 0;
        while (stack.length && visited < 30000) {
            const node = stack.pop();
            visited++;
            for (const props of [node?.memoizedProps, node?.pendingProps]) {
                const tabs = props?.tabs;
                if (Array.isArray(tabs) && tabs.some((t) => t?.decky === true))
                    found.add(tabs);
            }
            if (node?.sibling)
                stack.push(node.sibling);
            if (node?.child)
                stack.push(node.child);
        }
    }
    catch (e) {
        console.error("[Now Playing] tab scan failed", e);
    }
    return [...found];
};
const resetDeckyTabs = () => {
    for (const tabs of findLiveTabArrays()) {
        for (let i = tabs.length - 1; i >= 0; i--) {
            if (tabs[i]?.decky === true)
                tabs.splice(i, 1);
        }
    }
};
const hasDuplicateTabs = () => findLiveTabArrays().some((tabs) => {
    const keys = tabs.filter((t) => t?.decky).map((t) => String(t.key));
    return new Set(keys).size !== keys.length;
});
let addedTab = false;
let retryTimer;
const addSidebarTab = (attempt = 0) => {
    const hook = getTabsHook();
    if (!hook) {
        // Decky may not be ready yet right after boot; try again for ~30s.
        if (attempt < 30)
            retryTimer = window.setTimeout(() => addSidebarTab(attempt + 1), 1000);
        return;
    }
    hook.removeById(TAB_ID); // never register twice
    hook.add({
        id: TAB_ID,
        title: null,
        content: window.SP_REACT.createElement(SidebarTab, null),
        icon: window.SP_REACT.createElement(FaMusic, null),
    });
    resetDeckyTabs();
    addedTab = true;
};
var index = definePlugin(() => {
    addSidebarTab();
    return {
        name: "Now Playing",
        titleView: window.SP_REACT.createElement("div", { className: DFL.staticClasses.Title }, "Now Playing"),
        // Still available inside Decky's menu too, in case the sidebar icon can't be added.
        content: window.SP_REACT.createElement(Content, null),
        icon: window.SP_REACT.createElement(FaMusic, null),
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

export { index as default };
//# sourceMappingURL=index.js.map
