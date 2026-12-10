"""
Now Playing: thin relay between the sidebar UI and the Rust backend, plus
the auto-updater.

All the music work (D-Bus/MPRIS, cover art, launching apps) happens in
bin/now-playing-backend, which runs as the normal user with one persistent
D-Bus connection. This file forwards calls as JSON lines, and checks GitHub
Releases for new versions.
"""

import asyncio
import hashlib
import io
import itertools
import json
import os
import pwd
import re
import shutil
import ssl
import subprocess
import tempfile
import time
import urllib.request
import zipfile

import decky

REPO = "AlexPerroquet/steamos-now-playing"
API_LATEST = f"https://api.github.com/repos/{REPO}/releases/latest"
ALLOWED_DOWNLOAD_PREFIX = f"https://github.com/{REPO}/releases/download/"
CHECK_EVERY = 6 * 60 * 60  # seconds
FIRST_CHECK_DELAY = 60

PLUGIN_DIR = os.path.dirname(os.path.realpath(__file__))
BIN = os.path.join(PLUGIN_DIR, "bin", "now-playing-backend")
SETTINGS = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "settings.json")


# ---------- helpers ----------

def _user():
    try:
        return pwd.getpwnam(decky.DECKY_USER)
    except Exception:
        return None


def _env() -> dict:
    u = _user()
    uid = u.pw_uid if u else 1000
    run = f"/run/user/{uid}"
    env = dict(os.environ)
    env["XDG_RUNTIME_DIR"] = run
    env["DBUS_SESSION_BUS_ADDRESS"] = f"unix:path={run}/bus"
    if u:
        env["HOME"] = u.pw_dir
        env["USER"] = u.pw_name
    env.pop("LD_LIBRARY_PATH", None)  # Decky's bundled libs aren't for system tools
    return env


def _version_tuple(v: str):
    nums = re.findall(r"\d+", v or "")
    return tuple(int(n) for n in nums[:3]) + (0,) * (3 - min(3, len(nums)))


def _current_version() -> str:
    try:
        with open(os.path.join(PLUGIN_DIR, "package.json")) as f:
            return json.load(f).get("version", "0.0.0")
    except Exception:
        return "0.0.0"


def _ssl_ctx():
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def _http_get(url: str, limit: int = 30 * 1024 * 1024) -> bytes:
    req = urllib.request.Request(url, headers={
        "User-Agent": "now-playing-decky-updater",
        "Accept": "application/vnd.github+json",
    })
    with urllib.request.urlopen(req, timeout=30, context=_ssl_ctx()) as r:
        data = r.read(limit + 1)
    if len(data) > limit:
        raise ValueError("download too large")
    return data


def _load_settings() -> dict:
    try:
        with open(SETTINGS) as f:
            return json.load(f)
    except Exception:
        return {}


def _save_settings(s: dict):
    os.makedirs(os.path.dirname(SETTINGS), exist_ok=True)
    with open(SETTINGS, "w") as f:
        json.dump(s, f)


class Plugin:
    proc = None
    lock = None
    ids = itertools.count(1)
    update_task = None
    update = {
        "current": "0.0.0",
        "latest": None,
        "status": "idle",   # idle | checking | up_to_date | downloading | installed | error
        "message": "",
        "checked_at": 0,
    }

    # ---------- Rust backend ----------

    async def _ensure(self):
        if self.proc and self.proc.returncode is None:
            return
        os.chmod(BIN, 0o755)
        u = _user()
        kwargs = {}
        if os.getuid() == 0 and u:
            # Decky runs us as root (needed to install updates); the music
            # backend runs as the normal user so it can reach the session bus.
            kwargs = {"user": u.pw_uid, "group": u.pw_gid}
        self.proc = await asyncio.create_subprocess_exec(
            BIN,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
            env=_env(),
            cwd="/",
            **kwargs,
        )

    async def _req(self, cmd, *args):
        if self.lock is None:
            self.lock = asyncio.Lock()
        async with self.lock:
            for attempt in range(2):
                try:
                    await self._ensure()
                    rid = next(self.ids)
                    self.proc.stdin.write((json.dumps({"id": rid, "cmd": cmd, "args": list(args)}) + "\n").encode())
                    await self.proc.stdin.drain()
                    line = await asyncio.wait_for(self.proc.stdout.readline(), 5)
                    if not line:
                        raise ConnectionError("backend exited")
                    reply = json.loads(line)
                    if "error" in reply:
                        decky.logger.warning(f"{cmd}: {reply['error']}")
                        return None
                    return reply.get("result")
                except Exception as e:
                    decky.logger.error(f"{cmd} failed (attempt {attempt + 1}): {e}")
                    await self._stop()
            return None

    async def _stop(self):
        if self.proc and self.proc.returncode is None:
            self.proc.kill()
            try:
                await self.proc.wait()
            except Exception:
                pass
        self.proc = None

    # ---------- auto-update ----------

    def _set(self, **kw):
        self.update = {**self.update, **kw}

    def _install_zip(self, data: bytes, version: str):
        """Unpack the release zip over this plugin's folder (runs in a thread)."""
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            names = z.namelist()
            for n in names:
                if n.startswith("/") or ".." in n.split("/"):
                    raise ValueError(f"unsafe path in zip: {n}")
            if not any(n.endswith("now-playing/plugin.json") for n in names):
                raise ValueError("zip doesn't look like this plugin")
            with tempfile.TemporaryDirectory() as tmp:
                z.extractall(tmp)
                src = os.path.join(tmp, "now-playing")
                with open(os.path.join(src, "package.json")) as f:
                    if json.load(f).get("version") != version:
                        raise ValueError("version inside zip doesn't match the release")
                for root, _dirs, files in os.walk(src):
                    rel = os.path.relpath(root, src)
                    dest_dir = os.path.normpath(os.path.join(PLUGIN_DIR, rel))
                    os.makedirs(dest_dir, exist_ok=True)
                    for fn in files:
                        dest = os.path.join(dest_dir, fn)
                        staged = dest + ".new"
                        shutil.copy2(os.path.join(root, fn), staged)
                        os.replace(staged, dest)  # atomic, safe even for the running binary
        os.chmod(BIN, 0o755)

    async def _check(self, install: bool):
        current = _current_version()
        self._set(current=current, status="checking", message="")
        try:
            release = json.loads(await asyncio.to_thread(_http_get, API_LATEST, 2 * 1024 * 1024))
            tag = release.get("tag_name", "")
            latest = tag.lstrip("v")
            self._set(latest=latest, checked_at=time.time())
            if _version_tuple(latest) <= _version_tuple(current):
                self._set(status="up_to_date")
                return
            if not install:
                self._set(status="available")
                return

            assets = {a["name"]: a["browser_download_url"] for a in release.get("assets", [])}
            zip_name = f"now-playing-{tag}.zip"
            zip_url, sha_url = assets.get(zip_name), assets.get(zip_name + ".sha256")
            if not zip_url or not sha_url:
                raise ValueError("release is missing its zip or checksum")
            for u in (zip_url, sha_url):
                if not u.startswith(ALLOWED_DOWNLOAD_PREFIX):
                    raise ValueError("unexpected download location")

            self._set(status="downloading")
            data = await asyncio.to_thread(_http_get, zip_url)
            expected = (await asyncio.to_thread(_http_get, sha_url, 4096)).decode().split()[0].lower()
            if hashlib.sha256(data).hexdigest() != expected:
                raise ValueError("checksum mismatch, update skipped")

            await asyncio.to_thread(self._install_zip, data, latest)
            self._set(status="installed", message=f"v{latest} installed. Restart Decky to finish.")
            decky.logger.info(f"Updated to v{latest}")
        except Exception as e:
            decky.logger.error(f"Update check failed: {e}")
            self._set(status="error", message=str(e)[:200])

    async def _update_loop(self):
        await asyncio.sleep(FIRST_CHECK_DELAY)
        while True:
            if _load_settings().get("auto_update", True) and self.update["status"] != "installed":
                await self._check(install=True)
            await asyncio.sleep(CHECK_EVERY)

    # ---------- callables used by the UI ----------

    async def get_update_info(self):
        return {**self.update, "current": _current_version(),
                "auto_update": _load_settings().get("auto_update", True)}

    async def check_for_updates(self):
        if self.update["status"] in ("checking", "downloading"):
            return await self.get_update_info()
        await self._check(install=True)
        return await self.get_update_info()

    async def set_auto_update(self, enabled: bool):
        s = _load_settings()
        s["auto_update"] = bool(enabled)
        _save_settings(s)
        return True

    async def restart_decky(self):
        # Restarts Decky's service so the new version loads. Steam keeps running.
        subprocess.Popen(["systemctl", "restart", "plugin_loader"], start_new_session=True,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return True

    async def get_state(self):
        return await self._req("get_state") or {"players": [], "active": None, "fetched_at": 0}

    async def select_player(self, player_id: str):
        return await self._req("select_player", player_id)

    async def play_pause(self):
        return await self._req("play_pause")

    async def next(self):
        return await self._req("next")

    async def previous(self):
        return await self._req("previous")

    async def seek(self, offset_seconds: float):
        return await self._req("seek", offset_seconds)

    async def set_position(self, track_id: str, seconds: float):
        return await self._req("set_position", track_id, seconds)

    async def set_volume(self, volume: float):
        return await self._req("set_volume", volume)

    async def set_shuffle(self, on: bool):
        return await self._req("set_shuffle", on)

    async def set_loop(self, mode: str):
        return await self._req("set_loop", mode)

    async def get_services(self):
        return await self._req("get_services") or []

    async def launch(self, app_id: str):
        return await self._req("launch", app_id)

    # ---------- lifecycle ----------

    async def _main(self):
        self._set(current=_current_version())
        await self._ensure()
        self.update_task = asyncio.get_event_loop().create_task(self._update_loop())
        decky.logger.info(f"Now Playing v{_current_version()} started")

    async def _unload(self):
        if self.update_task:
            self.update_task.cancel()
        await self._stop()

    async def _uninstall(self):
        pass
