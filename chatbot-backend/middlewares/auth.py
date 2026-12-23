
from dataclasses import dataclass
import os
from typing import Annotated

import requests
from fastapi import Depends, Header, HTTPException


@dataclass(frozen=True)
class Identity:
    user_id: str
    role: str
    can_publish: bool
    chat_enabled: bool
    chat_rate_limit: int


def require_user(authorization: Annotated[str | None, Header()] = None) -> Identity:
    if not authorization or not authorization.lower().startswith("bearer ") or len(authorization) > 4096:
        raise HTTPException(401, "Authentication required")
    profile_url = os.getenv("AUTH_PROFILE_URL")
    if not profile_url:
        if os.getenv("APP_ENV") == "production":
            raise HTTPException(503, "Authentication unavailable")
        profile_url = "http://127.0.0.1:5000/api/auth/profile"
    try:
        response = requests.get(
            profile_url, headers={"Authorization": authorization}, timeout=(2, 5), allow_redirects=False
        )
        if response.status_code in {401, 403}:
            raise HTTPException(response.status_code, "Session is invalid or access is restricted")
        response.raise_for_status()
        if response.status_code != 200:
            raise ValueError("Unexpected authentication response")
        profile = response.json()["user"]
        if not isinstance(profile["id"], str) or not profile["id"]:
            raise ValueError("Missing user identity")
        return Identity(
            profile["id"], profile["role"], profile.get("canPublishLegalContent") is True,
            profile.get("chatEnabled") is not False, min(1000, max(1, int(profile.get("chatRateLimit", 10))))
        )
    except (requests.RequestException, ValueError, KeyError, TypeError):
        raise HTTPException(503, "Authentication unavailable") from None


def require_publisher(identity: Annotated[Identity, Depends(require_user)]) -> Identity:
    if not identity.can_publish:
        raise HTTPException(403, "Knowledge-base publishing requires approval")
    return identity


def require_admin(identity: Annotated[Identity, Depends(require_user)]) -> Identity:
    if identity.role != "admin":
        raise HTTPException(403, "Administrator access required")
    return identity
