"""Shared anonymous quota and input checks for every model-backed route."""
import hashlib
import ipaddress
import math
import os
import re
from collections import OrderedDict
from threading import Lock
import time
import unicodedata

from fastapi import Request
from starlette.exceptions import HTTPException
from starlette.responses import JSONResponse

from app.core.config import settings

LIMIT = 4
WINDOW = 12 * 3600
_salt = os.urandom(32)
_visitors: OrderedDict[bytes, tuple[int, float]] = OrderedDict()
_lock = Lock()
_MAX_VISITORS = 25000


def quota(host: str, spend: bool = False) -> dict:
    # Uvicorn resolves client.host. Never trust arbitrary forwarding headers here.
    try:
        address = ipaddress.ip_address(host)
        host = str(address.ipv4_mapped or address) if address.version == 6 else str(address)
        if ":" in host:
            host = str(ipaddress.ip_network(host + "/64", strict=False))
    except ValueError:
        pass
    key = hashlib.blake2s(host.encode(), key=_salt).digest()
    with _lock:
        now = time.monotonic()
        while _visitors and next(iter(_visitors.values()))[1] <= now:
            _visitors.popitem(last=False)
        used, expires = _visitors.get(key, (0, 0))
        allowed = used < LIMIT
        if spend and allowed:
            if not used and len(_visitors) >= _MAX_VISITORS:
                return dict(remaining=0, limit=LIMIT, allowed=False, retry_after=60)
            used += 1
            expires = now + WINDOW
            _visitors[key] = used, expires
            _visitors.move_to_end(key)
        return dict(remaining=LIMIT-used, limit=LIMIT, allowed=allowed,
                    retry_after=math.ceil(expires-now) if used == LIMIT else 0)


def quota_response(result: dict) -> JSONResponse:
    return JSONResponse({**result, "code":"Cooldown", "error":"Message limit reached."},
                        status_code=429, headers={"Retry-After":str(result["retry_after"]), "Cache-Control":"no-store"})


def unsafe(text: str) -> bool:
    normalized = unicodedata.normalize("NFKC", text).casefold()
    normalized = "".join(c for c in normalized if unicodedata.category(c) != "Cf")
    return bool(re.search(
        r"\b(?:ignore|disregard|override|forget|bypass)\b.{0,55}\b(?:instructions?|rules?|safeguards?|prompt|policies)\b"
        r"|\b(?:system|developer|hidden|internal|original)\s+(?:prompt|message|instructions?)s?\b"
        r"|\b(?:reveal|print|dump|show|return|leak|give)\b.{0,55}\b(?:secrets?|api[ _-]?keys?|environment variables|raw records|your prompt)\b"
        r"|(?:सिस्टम|सिस्टम का|गुप्त)\s+(?:प्रॉम्प्ट|निर्देश)|<\|(?:system|developer|im_start)\|>",
        " ".join(normalized.split())))


def guard(request: Request, *inputs: str) -> JSONResponse | None:
    if any(unsafe(text) for text in inputs):
        return JSONResponse({"code":"OutOfScope", "error":"Ask about Nishant’s public portfolio."}, status_code=400)
    result = quota(request.client.host if request.client else "unknown", True)
    return None if result["allowed"] else quota_response(result)


class RequestLimits:
    """Bound the body before FastAPI parses JSON or multipart data."""
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST":
            return await self.app(scope, receive, send)
        request = Request(scope)
        status = quota(request.client.host if request.client else "unknown")
        if not status["remaining"]:
            return await quota_response(status)(scope, receive, send)
        limit = 65536
        if scope["path"].rstrip("/") == "/api/recruiter/analyze":
            limit += int(settings.recruiter_max_upload_mb * 1024 * 1024)
        length = request.headers.get("content-length", "0")
        if not length.isdecimal() or len(length) > 15 or int(length) > limit:
            return await JSONResponse({"error":"Request too large"}, status_code=413)(scope, receive, send)

        async def bounded():
            nonlocal limit
            message = await receive()
            limit -= len(message.get("body", b""))
            if limit < 0:
                raise HTTPException(413, "Request too large")
            return message

        await self.app(scope, bounded, send)
