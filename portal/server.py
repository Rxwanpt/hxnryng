"""
Cổng điều hành nội bộ - máy chủ quản lý trạng thái và điều hướng phân hệ.
"""

from __future__ import annotations

import json
import os
import signal
import socket
import ssl
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict
from urllib.parse import urlparse

from fastapi import FastAPI, HTTPException
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

PORTAL_DIR = Path(__file__).resolve().parent
ROOT_DIR = PORTAL_DIR.parent
SHARED_DIR = ROOT_DIR / "shared"
LOGS_DIR = PORTAL_DIR / "logs"
LOGS_DIR.mkdir(parents=True, exist_ok=True)

if str(SHARED_DIR) not in sys.path:
    sys.path.insert(0, str(SHARED_DIR))

import suite_auth  # noqa: E402

NODE_BIN_DIR = ROOT_DIR / "hotline-crm/.tools/node/bin"
PY_BIN = (
    "/Library/Frameworks/Python.framework/Versions/3.14/bin/python3"
    if Path("/Library/Frameworks/Python.framework/Versions/3.14/bin/python3").exists()
    else sys.executable
)

SERVICES: Dict[str, Dict[str, Any]] = {
    "hotline-crm": {
        "name": "CRM & Hotline Khách hàng",
        "dir": ROOT_DIR / "hotline-crm",
        "port": 8101,
        "path": "/",
        "url_env": "CRM_PUBLIC_URL",
    },
    "xuong-dich-vu": {
        "name": "Xưởng Dịch vụ & Tay nghề",
        "dir": ROOT_DIR / "xuong-dich-vu",
        "port": 8102,
        "path": "/dashboard",
        "url_env": "XUONG_PUBLIC_URL",
    },
    "nhan-su-kpi": {
        "name": "Nhân sự, KPI & Tuyển dụng",
        "dir": ROOT_DIR / "nhan-su-kpi",
        "port": 8103,
        "path": "/",
        "url_env": "NHANSU_PUBLIC_URL",
    },
    "quan-ly-kho": {
        "name": "Quản lý Kho - Nhập / Xuất / Tồn",
        "dir": ROOT_DIR / "quan-ly-kho",
        "port": 8104,
        "path": "/",
        "url_env": "KHO_PUBLIC_URL",
    },
}

_start_locks: Dict[str, threading.Lock] = {k: threading.Lock() for k in SERVICES}
_cloud_cache: Dict[str, Dict[str, Any]] = {
    k: {"online": False, "waking": True, "checked_at": 0.0, "inflight": False}
    for k in SERVICES
}
_cloud_lock = threading.Lock()


def _build_ssl_ctx() -> ssl.SSLContext:
    for ca in ("/etc/ssl/certs/ca-certificates.crt", "/etc/ssl/cert.pem"):
        if os.path.isfile(ca):
            return ssl.create_default_context(cafile=ca)
    return ssl.create_default_context()


_SSL_CTX = _build_ssl_ctx()


def _probe_cloud_service(app_id: str, health_url: str) -> None:
    ok = False
    storage = ""
    try:
        req = urllib.request.Request(health_url, headers={"User-Agent": "PortalHealth/1.0"})
        with urllib.request.urlopen(req, timeout=35, context=_SSL_CTX) as resp:
            ok = 200 <= resp.status < 400
            raw = resp.read().decode("utf-8", errors="ignore")
            if raw.startswith("{"):
                storage = str(json.loads(raw).get("storage") or "")
    except Exception:
        ok = False
    with _cloud_lock:
        _cloud_cache[app_id] = {
            "online": ok,
            "waking": not ok,
            "storage": storage,
            "checked_at": time.time(),
            "inflight": False,
        }


def _trigger_cloud_probes() -> None:
    now = time.time()
    for app_id, svc in SERVICES.items():
        pub_url = suite_auth.normalize_public_url(suite_auth.get_env_setting(svc["url_env"], ""))
        if not pub_url:
            continue
        with _cloud_lock:
            entry = _cloud_cache[app_id]
            ttl = 40.0 if entry["online"] else 6.0
            if entry["inflight"] or (now - float(entry["checked_at"])) < ttl:
                continue
            entry["inflight"] = True
        health_url = f"{pub_url.rstrip('/')}/api/health"
        threading.Thread(target=_probe_cloud_service, args=(app_id, health_url), daemon=True).start()

app = FastAPI(title="Hệ thống Quản trị Nội bộ", docs_url=None, redoc_url=None)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.mount("/static", StaticFiles(directory=str(PORTAL_DIR / "static")), name="static")
if SHARED_DIR.exists():
    app.mount("/shared", StaticFiles(directory=str(SHARED_DIR)), name="shared")


def is_cloud_mode() -> bool:
    return any(
        suite_auth.get_env_setting(k, "").strip()
        for k in ("PORTAL_PUBLIC_URL", "CRM_PUBLIC_URL", "XUONG_PUBLIC_URL", "NHANSU_PUBLIC_URL", "KHO_PUBLIC_URL")
    )


def is_port_open(port: int, host: str = "127.0.0.1", timeout: float = 0.25) -> bool:
    for family, addr in [(socket.AF_INET, host), (socket.AF_INET6, "::1")]:
        try:
            with socket.socket(family, socket.SOCK_STREAM) as s:
                s.settimeout(timeout)
                if s.connect_ex((addr, port)) == 0:
                    return True
        except OSError:
            continue
    return False


def build_env(extra: Dict[str, str] | None = None) -> Dict[str, str]:
    env = os.environ.copy()
    for k in (
        "DONGNAM_ACCESS_PASSWORD",
        "CRM_ACCESS_PASSWORD",
        "XUONG_ACCESS_PASSWORD",
        "KHO_ACCESS_PASSWORD",
        "DONGNAM_AUTH_SECRET",
        "DONGNAM_SESSION_HOURS",
        "DONGNAM_COOKIE_DOMAIN",
        "DONGNAM_COOKIE_SECURE",
        "PORTAL_PUBLIC_URL",
        "CRM_PUBLIC_URL",
        "XUONG_PUBLIC_URL",
        "NHANSU_PUBLIC_URL",
        "KHO_PUBLIC_URL",
    ):
        val = suite_auth.get_env_setting(k, "")
        if val != "" or k in os.environ:
            env[k] = val

    path_parts = []
    if NODE_BIN_DIR.exists():
        path_parts.append(str(NODE_BIN_DIR))
    path_parts.extend([
        "/Library/Frameworks/Python.framework/Versions/3.14/bin",
        "/opt/homebrew/bin",
        "/usr/local/bin",
        env.get("PATH", "/usr/bin:/bin"),
    ])
    env["PATH"] = ":".join(path_parts)
    env["NEXT_TELEMETRY_DISABLED"] = "1"
    if extra:
        env.update(extra)
    return env


def get_service_cmd(app_id: str) -> tuple[list[str], Dict[str, str]]:
    svc = SERVICES[app_id]
    svc_dir: Path = svc["dir"]
    port = str(svc["port"])

    if app_id == "hotline-crm":
        next_bin = svc_dir / "node_modules/.bin/next"
        if (svc_dir / ".next/BUILD_ID").exists():
            return [str(next_bin), "start", "-H", "0.0.0.0", "-p", port], build_env({"PORT": port})
        return [str(next_bin), "dev", "-H", "0.0.0.0", "-p", port], build_env({"PORT": port})

    if app_id == "xuong-dich-vu":
        next_bin = svc_dir / "node_modules/.bin/next"
        env = build_env({"PORT": port, "COOKIE_SECURE": suite_auth.get_env_setting("DONGNAM_COOKIE_SECURE", "false")})
        if (svc_dir / ".next/BUILD_ID").exists():
            return [str(next_bin), "start", "-H", "0.0.0.0", "-p", port], env
        return [str(next_bin), "dev", "-H", "0.0.0.0", "-p", port], env

    if app_id == "nhan-su-kpi":
        return [PY_BIN, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", port], build_env({"PORT": port})

    if app_id == "quan-ly-kho":
        return [PY_BIN, "-m", "uvicorn", "server:app", "--host", "0.0.0.0", "--port", port], build_env({"PORT": port})

    raise ValueError(f"Unknown app_id: {app_id}")


def start_service(app_id: str, wait_seconds: float = 18.0) -> Dict[str, Any]:
    if app_id not in SERVICES:
        raise HTTPException(status_code=404, detail="Không tìm thấy phân hệ")

    svc = SERVICES[app_id]
    port = int(svc["port"])

    with _start_locks[app_id]:
        if is_port_open(port):
            return {"id": app_id, "online": True, "port": port, "already_running": True}

        cmd, env = get_service_cmd(app_id)
        log_path = LOGS_DIR / f"{app_id}.log"
        pid_path = LOGS_DIR / f"{app_id}.pid"

        with open(log_path, "ab") as log_file:
            proc = subprocess.Popen(
                cmd,
                cwd=str(svc["dir"]),
                env=env,
                stdin=subprocess.DEVNULL,
                stdout=log_file,
                stderr=subprocess.STDOUT,
                start_new_session=True,
            )
        pid_path.write_text(str(proc.pid), encoding="utf-8")

        deadline = time.time() + wait_seconds
        while time.time() < deadline:
            if is_port_open(port):
                return {"id": app_id, "online": True, "port": port, "pid": proc.pid}
            if proc.poll() is not None:
                break
            time.sleep(0.35)

        return {
            "id": app_id,
            "online": is_port_open(port),
            "port": port,
            "pid": proc.pid,
            "log": str(log_path),
        }


def stop_service(app_id: str) -> Dict[str, Any]:
    if app_id not in SERVICES:
        raise HTTPException(status_code=404, detail="Không tìm thấy phân hệ")
    pid_path = LOGS_DIR / f"{app_id}.pid"
    stopped = False
    if pid_path.exists():
        try:
            pid = int(pid_path.read_text(encoding="utf-8").strip())
            os.killpg(os.getpgid(pid), signal.SIGTERM)
            stopped = True
        except Exception:
            pass
        try:
            pid_path.unlink()
        except OSError:
            pass
    return {"id": app_id, "stopped": stopped, "online": is_port_open(int(SERVICES[app_id]["port"]))}


@app.get("/")
def serve_index():
    return FileResponse(str(PORTAL_DIR / "index.html"))


@app.api_route("/favicon.svg", methods=["GET", "HEAD"])
def serve_favicon_svg():
    return FileResponse(
        str(PORTAL_DIR / "static/favicon.svg"),
        media_type="image/svg+xml",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.api_route("/favicon.ico", methods=["GET", "HEAD"])
def serve_favicon_ico():
    ico_path = PORTAL_DIR / "static/favicon.ico"
    if ico_path.exists():
        return FileResponse(
            str(ico_path),
            media_type="image/x-icon",
            headers={"Cache-Control": "public, max-age=86400"},
        )
    return FileResponse(
        str(PORTAL_DIR / "static/favicon.svg"),
        media_type="image/svg+xml",
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.get("/api/health")
def health():
    return {"ok": True, "app": "WorkspacePortal"}


@app.get("/api/hub/status")
def hub_status():
    cloud = is_cloud_mode()
    is_render = os.environ.get("RENDER", "").lower() == "true"
    if cloud:
        _trigger_cloud_probes()
    statuses = {}
    for app_id, svc in SERVICES.items():
        pub_url = suite_auth.normalize_public_url(suite_auth.get_env_setting(svc["url_env"], ""))
        display_host = urlparse(pub_url).netloc if pub_url else f":{svc['port']}"
        local_up = False if is_render else is_port_open(int(svc["port"]))
        remote_cloud = bool(pub_url and (is_render or not local_up))
        if remote_cloud:
            with _cloud_lock:
                cinfo = dict(_cloud_cache[app_id])
            online = bool(cinfo["online"])
            waking = bool(cinfo["waking"])
            storage = str(cinfo.get("storage") or "")
        else:
            online = local_up
            waking = False
            storage = "sqlite"
        statuses[app_id] = {
            "id": app_id,
            "name": svc["name"],
            "port": svc["port"],
            "public_url": pub_url,
            "display_host": display_host,
            "online": online,
            "waking": waking,
            "storage": storage,
            "remote_cloud": remote_cloud,
        }
    return JSONResponse({
        "mode": "cloud" if cloud else "local",
        "services": statuses,
    })


@app.post("/api/hub/start/{app_id}")
def api_start_service(app_id: str):
    if is_cloud_mode():
        raise HTTPException(status_code=403, detail="Chức năng này chỉ dùng ở chế độ máy cục bộ.")
    res = start_service(app_id, wait_seconds=20.0)
    return JSONResponse(res)


@app.post("/api/hub/start-all")
def api_start_all():
    if is_cloud_mode():
        raise HTTPException(status_code=403, detail="Chức năng này chỉ dùng ở chế độ máy cục bộ.")
    results = {}
    threads = []

    def worker(aid: str):
        results[aid] = start_service(aid, wait_seconds=22.0)

    for aid in SERVICES:
        t = threading.Thread(target=worker, args=(aid,), daemon=True)
        t.start()
        threads.append(t)

    for t in threads:
        t.join(timeout=25.0)

    return JSONResponse({"services": results})


@app.post("/api/hub/stop/{app_id}")
def api_stop_service(app_id: str):
    if is_cloud_mode():
        raise HTTPException(status_code=403, detail="Chức năng này chỉ dùng ở chế độ máy cục bộ.")
    return JSONResponse(stop_service(app_id))
