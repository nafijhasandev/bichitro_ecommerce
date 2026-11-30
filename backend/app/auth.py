import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any

from fastapi import HTTPException, Request, Response

COOKIE_NAME = "aishop_session"
SESSION_SECONDS = 60 * 60 * 12


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
    return f"{base64.urlsafe_b64encode(salt).decode()}${base64.urlsafe_b64encode(digest).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_text, digest_text = stored.split("$", 1)
        salt = base64.urlsafe_b64decode(salt_text)
        expected = base64.urlsafe_b64decode(digest_text)
        actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def _session_secret() -> bytes:
    value = os.getenv("AUTH_SESSION_SECRET", "")
    if len(value) < 32:
        raise HTTPException(503, "Authentication is not configured. Set AUTH_SESSION_SECRET.")
    return value.encode("utf-8")


def _encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _decode(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def issue_session(email: str, role: str) -> str:
    payload = _encode(json.dumps({"email": email, "role": role, "exp": int(time.time()) + SESSION_SECONDS}, separators=(",", ":")).encode())
    signature = _encode(hmac.new(_session_secret(), payload.encode("ascii"), hashlib.sha256).digest())
    return f"{payload}.{signature}"


def read_session(request: Request) -> dict[str, Any]:
    token = request.cookies.get(COOKIE_NAME, "")
    try:
        payload, signature = token.split(".", 1)
        expected = _encode(hmac.new(_session_secret(), payload.encode("ascii"), hashlib.sha256).digest())
        if not hmac.compare_digest(signature, expected):
            raise ValueError("Invalid signature")
        data = json.loads(_decode(payload))
        if int(data.get("exp", 0)) <= int(time.time()):
            raise ValueError("Expired session")
        if data.get("role") not in {"admin", "customer"}:
            raise ValueError("Invalid role")
        return data
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(401, "Please sign in") from exc


def require_admin(request: Request) -> dict[str, Any]:
    session = read_session(request)
    if session["role"] != "admin":
        raise HTTPException(403, "Administrator access required")
    return session


def set_session_cookie(response: Response, email: str, role: str) -> None:
    response.set_cookie(
        COOKIE_NAME, issue_session(email, role), max_age=SESSION_SECONDS,
        httponly=True, secure=os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true",
        samesite="lax", path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/", httponly=True, samesite="lax")