"""
Module khóa mật khẩu truy cập độc lập cho từng phân hệ (HMAC-SHA256 Signed Cookie + PBKDF2-SHA256)
  Cookie token: "<exp_unix>.<pw_version>.<hex_hmac_sha256>"
  Payload: "<purpose>:<exp_unix>:<pw_version>"
"""

from __future__ import annotations

import hashlib
import hmac
import html
import os
import secrets
import time
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse

COOKIE_NAME = "dn_suite_session"
ROOT_DIR = Path(__file__).resolve().parent.parent
ROOT_ENV_PATH = ROOT_DIR / ".env"

_failed_attempts: Dict[str, List[float]] = defaultdict(list)
MAX_FAILS_WINDOW = 10
FAIL_WINDOW_SECONDS = 300
PBKDF2_ITERS = 100_000


def _parse_root_env() -> Dict[str, str]:
    values: Dict[str, str] = {}
    if not ROOT_ENV_PATH.exists():
        return values
    try:
        for raw_line in ROOT_ENV_PATH.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            values[k] = v
    except OSError:
        pass
    return values


def get_env_setting(key: str, default: str = "") -> str:
    if key in os.environ:
        return os.environ[key]
    return _parse_root_env().get(key, default)


def get_access_password(password_env_key: Optional[str] = None) -> str:
    if password_env_key:
        specific = get_env_setting(password_env_key, "").strip()
        if specific:
            return specific
    return get_env_setting("DONGNAM_ACCESS_PASSWORD", "").strip()


def get_auth_secret() -> str:
    secret = get_env_setting("DONGNAM_AUTH_SECRET", "").strip()
    if secret:
        return secret
    return "workspace-default-fallback-secret-change-me"


def get_session_seconds() -> int:
    raw = get_env_setting("DONGNAM_SESSION_HOURS", "24").strip()
    try:
        hours = int(raw)
        if 1 <= hours <= 720:
            return hours * 3600
    except ValueError:
        pass
    return 24 * 3600


def is_cookie_secure(request: Request) -> bool:
    flag = get_env_setting("DONGNAM_COOKIE_SECURE", "").strip().lower()
    if flag == "true":
        return True
    if flag == "false":
        return False
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    return proto == "https"


def normalize_public_url(raw: str) -> str:
    val = (raw or "").strip().rstrip("/")
    if not val:
        return ""
    if "quantri-portal" in val or "dongnam-portal" in val:
        return "https://hxnryng.onrender.com"
    if val.startswith("http://") or val.startswith("https://"):
        return val
    if "." not in val and ":" not in val and os.environ.get("RENDER", "").lower() == "true":
        return f"https://{val}.onrender.com"
    return f"https://{val}"


def get_portal_public_url() -> str:
    return normalize_public_url(get_env_setting("PORTAL_PUBLIC_URL", ""))


def hash_password_pbkdf2(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt), PBKDF2_ITERS)
    return f"pbkdf2${salt}${dk.hex()}"


def verify_password_pbkdf2(password: str, stored_hash: str) -> bool:
    if not stored_hash or not stored_hash.startswith("pbkdf2$"):
        return False
    parts = stored_hash.split("$")
    if len(parts) != 3:
        return False
    _, salt_hex, expected_hex = parts
    try:
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), PBKDF2_ITERS)
    except ValueError:
        return False
    return hmac.compare_digest(dk.hex(), expected_hex)


def generate_pw_version() -> str:
    return secrets.token_hex(8)


def _sign(exp: int, pw_version: str, secret: str, purpose: str = "app-auth") -> str:
    payload = f"{purpose}:{exp}:{pw_version}"
    return hmac.new(secret.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()


def create_session_token(pw_version: str = "env", purpose: str = "app-auth") -> tuple[str, int]:
    secret = get_auth_secret()
    ttl = get_session_seconds()
    exp = int(time.time()) + ttl
    sig = _sign(exp, pw_version, secret, purpose)
    return f"{exp}.{pw_version}.{sig}", ttl


def verify_session_token(
    token: Optional[str],
    expected_version: Optional[str] = None,
    purpose: str = "app-auth",
) -> bool:
    if not token:
        return False
    parts = token.split(".")
    if len(parts) != 3:
        return False
    exp_str, ver, sig = parts
    try:
        exp = int(exp_str)
    except ValueError:
        return False
    if exp <= int(time.time()):
        return False
    if expected_version and ver != expected_version:
        return False
    expected = _sign(exp, ver, get_auth_secret(), purpose)
    return hmac.compare_digest(sig, expected)


def verify_password_against(candidate: str, stored_hash: Optional[str], password_env_key: Optional[str] = None) -> bool:
    if stored_hash:
        return verify_password_pbkdf2(candidate, stored_hash)
    expected = get_access_password(password_env_key)
    if not expected:
        return True
    return hmac.compare_digest(candidate.encode("utf-8"), expected.encode("utf-8"))


def get_client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def check_rate_limit(ip: str) -> bool:
    now = time.time()
    recent = [t for t in _failed_attempts[ip] if now - t < FAIL_WINDOW_SECONDS]
    _failed_attempts[ip] = recent
    return len(recent) < MAX_FAILS_WINDOW


def record_failed_attempt(ip: str) -> None:
    _failed_attempts[ip].append(time.time())


def clear_failed_attempts(ip: str) -> None:
    _failed_attempts.pop(ip, None)


def apply_session_cookie(
    response: JSONResponse | RedirectResponse,
    request: Request,
    token: str,
    ttl: int,
    cookie_name: str = COOKIE_NAME,
) -> None:
    response.set_cookie(
        key=cookie_name,
        value=token,
        max_age=ttl,
        httponly=True,
        samesite="lax",
        secure=is_cookie_secure(request),
        path="/",
    )


def clear_session_cookie(
    response: JSONResponse | RedirectResponse,
    request: Request,
    cookie_name: str = COOKIE_NAME,
) -> None:
    response.delete_cookie(
        key=cookie_name,
        path="/",
        httponly=True,
        samesite="lax",
        secure=is_cookie_secure(request),
    )


def render_lock_page_html(module_name: str, module_sub: str = "Hệ thống Quản trị", next_url: str = "/") -> HTMLResponse:
    safe_module = html.escape(module_name)
    safe_sub = html.escape(module_sub)
    safe_next = html.escape(next_url if next_url.startswith("/") and not next_url.startswith("//") else "/")
    content = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Đăng nhập — {safe_module}</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    *, *::before, *::after {{ box-sizing: border-box; }}
    html, body {{
      margin: 0; padding: 0; min-height: 100vh;
      font-family: "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f5f7fb; color: #0f172a;
      display: flex; align-items: center; justify-content: center; padding: 20px;
      -webkit-font-smoothing: antialiased;
    }}
    .lock-card {{
      width: 100%; max-width: 410px;
      background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;
      padding: 32px 28px 28px;
      box-shadow: 0 18px 40px -16px rgba(30, 43, 123, 0.18);
    }}
    .brand-row {{
      display: flex; align-items: center; gap: 12px; margin-bottom: 20px;
    }}
    .logo-box {{
      width: 44px; height: 44px; border-radius: 11px; background: #1e2b7b;
      color: #ffffff;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      box-shadow: 0 4px 12px -2px rgba(30, 43, 123, 0.35);
    }}
    .brand-title {{ font-size: 16px; font-weight: 700; color: #0f172a; line-height: 1.2; }}
    .brand-sub {{ font-size: 12px; font-weight: 600; color: #1e2b7b; margin-top: 2px; }}
    .badge {{
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 999px;
      background: #eef1fa; border: 1px solid #c7d1f0; color: #1e2b7b;
      font-size: 11.5px; font-weight: 600; margin-bottom: 12px;
    }}
    h1 {{ margin: 0 0 6px; font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }}
    .desc {{ margin: 0 0 20px; font-size: 13px; color: #64748b; line-height: 1.5; }}
    label {{ display: block; font-size: 12.5px; font-weight: 600; color: #334155; margin-bottom: 6px; }}
    .input-wrap {{ position: relative; margin-bottom: 14px; }}
    input[type="password"], input[type="text"] {{
      width: 100%; height: 42px; padding: 0 58px 0 13px;
      border: 1px solid #cbd5e1; border-radius: 9px;
      font-family: inherit; font-size: 14px; color: #0f172a; background: #fff;
      outline: none; transition: border-color 0.14s, box-shadow 0.14s;
    }}
    input:focus {{ border-color: #1e2b7b; box-shadow: 0 0 0 3px rgba(30, 43, 123, 0.14); }}
    .toggle-btn {{
      position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
      border: none; background: transparent; color: #64748b;
      font-family: inherit; font-size: 12px; font-weight: 600; cursor: pointer; padding: 5px 6px;
    }}
    .toggle-btn:hover {{ color: #1e2b7b; }}
    .error-box {{
      display: none; margin-bottom: 14px; padding: 9px 12px; border-radius: 9px;
      background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c;
      font-size: 12.5px; font-weight: 600;
    }}
    .error-box.show {{ display: block; }}
    .submit-btn {{
      width: 100%; height: 42px; border: none; border-radius: 9px;
      background: #1e2b7b; color: #ffffff;
      font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer;
      box-shadow: 0 4px 12px -2px rgba(30, 43, 123, 0.32);
      transition: background-color 0.14s;
    }}
    .submit-btn:hover:not(:disabled) {{ background: #16205e; }}
    .submit-btn:disabled {{ opacity: 0.65; cursor: not-allowed; }}
    .foot {{
      margin-top: 18px; padding-top: 14px; border-top: 1px solid #e2e8f0;
      font-size: 12px; color: #64748b; text-align: center;
      display: flex; flex-direction: column; gap: 8px; align-items: center;
    }}
    .back-hub {{
      color: #1e2b7b; font-weight: 600; text-decoration: none; font-size: 12.5px;
    }}
    .back-hub:hover {{ text-decoration: underline; }}
  </style>
</head>
<body>
  <div class="lock-card">
    <div class="brand-row">
      <div class="logo-box" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
      </div>
      <div>
        <div class="brand-title">{safe_module}</div>
        <div class="brand-sub">{safe_sub}</div>
      </div>
    </div>
    <div class="badge">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
      <span>Khu vực nội bộ được bảo vệ</span>
    </div>
    <h1>Đăng nhập phân hệ</h1>
    <p class="desc">Nhập mật khẩu để truy cập <strong>{safe_module}</strong>.</p>
    <form id="suite-login-form">
      <label for="pw-input">Mật khẩu truy cập</label>
      <div class="input-wrap">
        <input id="pw-input" type="password" autocomplete="current-password" required autofocus placeholder="Nhập mật khẩu..." />
        <button type="button" class="toggle-btn" id="toggle-pw">Hiện</button>
      </div>
      <div class="error-box" id="err-box"></div>
      <button type="submit" class="submit-btn" id="submit-btn">Đăng nhập</button>
    </form>
    <div class="foot">
      <a href="http://127.0.0.1:8100/" class="back-hub" id="back-hub-link">← Quay lại Màn hình chính</a>
      <span>Hệ thống Quản trị Doanh nghiệp</span>
    </div>
  </div>
  <script>
    (function () {{
      var form = document.getElementById("suite-login-form");
      var input = document.getElementById("pw-input");
      var toggle = document.getElementById("toggle-pw");
      var err = document.getElementById("err-box");
      var btn = document.getElementById("submit-btn");
      var backLink = document.getElementById("back-hub-link");
      var nextUrl = "{safe_next}";
      if (backLink && window.location.hostname) {{
        backLink.href = window.location.protocol + "//" + window.location.hostname + ":8100/";
      }}
      fetch("/api/suite-auth/me", {{ cache: "no-store" }})
        .then(function (r) {{ return r.ok ? r.json() : null; }})
        .then(function (d) {{ if (d && d.portalUrl && backLink) backLink.href = d.portalUrl; }})
        .catch(function () {{}});

      toggle.addEventListener("click", function () {{
        var isPw = input.type === "password";
        input.type = isPw ? "text" : "password";
        toggle.textContent = isPw ? "Ẩn" : "Hiện";
        input.focus();
      }});

      form.addEventListener("submit", async function (e) {{
        e.preventDefault();
        err.classList.remove("show");
        btn.disabled = true;
        btn.textContent = "Đang xác thực...";
        try {{
          var res = await fetch("/api/suite-auth/login", {{
            method: "POST",
            headers: {{ "Content-Type": "application/json" }},
            body: JSON.stringify({{ password: input.value }}),
          }});
          var data = await res.json().catch(function () {{ return {{}}; }});
          if (res.ok && data.ok) {{
            window.location.replace(nextUrl || "/");
            return;
          }}
          err.textContent = data.error || "Mật khẩu không đúng. Vui lòng thử lại.";
          err.classList.add("show");
          input.select();
        }} catch (_e) {{
          err.textContent = "Không kết nối được máy chủ xác thực.";
          err.classList.add("show");
        }} finally {{
          btn.disabled = false;
          btn.textContent = "Đăng nhập";
        }}
      }});
    }})();
  </script>
</body>
</html>"""
    return HTMLResponse(content=content, status_code=200)
