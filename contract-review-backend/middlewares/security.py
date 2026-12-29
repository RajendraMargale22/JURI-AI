import os
import time
from collections import defaultdict, deque
from pathlib import Path
from threading import BoundedSemaphore, Lock
from typing import Optional

from dotenv import dotenv_values
from fastapi import Depends, Header, HTTPException, Request


def _load_api_keys() -> set[str]:
    raw = os.getenv("CONTRACT_REVIEW_API_KEYS")
    if raw is None and os.getenv("APP_ENV", "development") == "development":
        config = dotenv_values(Path(__file__).resolve().parents[1] / ".env", interpolate=False)
        raw = config.get("CONTRACT_REVIEW_API_KEYS")
    return {item.strip() for item in (raw or "").split(",") if item.strip()}


_ALLOWED_API_KEYS = _load_api_keys()
if os.getenv("APP_ENV") == "production" and not _ALLOWED_API_KEYS:
    raise RuntimeError("CONTRACT_REVIEW_API_KEYS must be configured")
_RATE_LIMIT_WINDOW_SEC = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))
_RATE_LIMIT_MAX_REQUESTS = int(os.getenv("RATE_LIMIT_MAX_REQUESTS", "60"))

# key: <api_key>:<ip> -> timestamps
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
_RATE_LOCK = Lock()
_ANALYSIS_SLOTS = BoundedSemaphore(2)


def limit_concurrency():
    if not _ANALYSIS_SLOTS.acquire(blocking=False):
        raise HTTPException(503, "Contract review is busy")
    try:
        yield
    finally:
        _ANALYSIS_SLOTS.release()


def verify_api_key(x_api_key: Optional[str] = Header(default=None, alias="X-API-Key")) -> str:
    if not x_api_key or x_api_key not in _ALLOWED_API_KEYS:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return x_api_key


def enforce_rate_limit(request: Request, api_key: str = Depends(verify_api_key)) -> None:
    now = time.time()
    client_ip = request.client.host if request.client else "unknown"
    bucket_key = f"{api_key}:{client_ip}"

    with _RATE_LOCK:
        cutoff = now - _RATE_LIMIT_WINDOW_SEC
        if len(_RATE_BUCKETS) >= 1024:
            for key, entries in list(_RATE_BUCKETS.items()):
                if not entries or entries[-1] < cutoff:
                    del _RATE_BUCKETS[key]
            if bucket_key not in _RATE_BUCKETS and len(_RATE_BUCKETS) >= 1024:
                raise HTTPException(429, "Rate limit exceeded")
        bucket = _RATE_BUCKETS[bucket_key]

        while bucket and bucket[0] < cutoff:
            bucket.popleft()

        if len(bucket) >= _RATE_LIMIT_MAX_REQUESTS:
            raise HTTPException(status_code=429, detail="Rate limit exceeded")

        bucket.append(now)
