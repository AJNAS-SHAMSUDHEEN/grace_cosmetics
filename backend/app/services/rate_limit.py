from collections import defaultdict, deque
import threading
import time
from fastapi import HTTPException, Request, status

_LOCK = threading.Lock()
_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def rate_limit(key_prefix: str, max_requests: int, window_seconds: int):
    """Sliding-window in-memory rate limiter dependency for FastAPI routes."""

    def _dependency(request: Request) -> None:
        now = time.monotonic()
        bucket_key = f"{key_prefix}:{_client_ip(request)}"
        cutoff = now - window_seconds

        with _LOCK:
            q = _BUCKETS[bucket_key]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= max_requests:
                retry_after = max(1, int(window_seconds - (now - q[0])))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Too many requests. Please wait {retry_after} seconds and try again.",
                    headers={"Retry-After": str(retry_after)},
                )
            q.append(now)

    return _dependency


def clear_rate_limits() -> None:
    """Clear rate limit buckets (intended for automated tests)."""
    with _LOCK:
        _BUCKETS.clear()
