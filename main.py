"""
Now Playing: thin relay between the sidebar UI and the Rust backend.

All the real work (D-Bus/MPRIS, cover art, launching apps) happens in
bin/now-playing-backend, which stays running with one persistent D-Bus
connection. This file only forwards calls as JSON lines.
"""

import asyncio
import itertools
import json
import os
import pwd

import decky

BIN = os.path.join(os.path.dirname(os.path.realpath(__file__)), "bin", "now-playing-backend")


def _env() -> dict:
    uid = os.getuid()
    if uid == 0:
        try:
            uid = pwd.getpwnam(decky.DECKY_USER).pw_uid
        except Exception:
            uid = 1000
    run = f"/run/user/{uid}"
    env = dict(os.environ)
    env["XDG_RUNTIME_DIR"] = run
    env["DBUS_SESSION_BUS_ADDRESS"] = f"unix:path={run}/bus"
    env.pop("LD_LIBRARY_PATH", None)  # Decky's bundled libs aren't for system tools
    return env


class Plugin:
    proc = None
    lock = None
    ids = itertools.count(1)

    async def _ensure(self):
        if self.proc and self.proc.returncode is None:
            return
        os.chmod(BIN, 0o755)
        self.proc = await asyncio.create_subprocess_exec(
            BIN,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
            env=_env(),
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

    # ---- callables used by the UI ----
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

    # ---- lifecycle ----
    async def _main(self):
        await self._ensure()
        decky.logger.info("Now Playing backend started")

    async def _unload(self):
        await self._stop()

    async def _uninstall(self):
        pass
