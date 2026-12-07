from __future__ import annotations

import json
from base64 import urlsafe_b64decode
from datetime import datetime, timezone

from backend.config import get_settings
from backend.models import Role, TokenPayload


class AuthService:
    def __init__(self) -> None:
        self._settings = get_settings()

    def decode_token(self, token: str) -> TokenPayload:
        try:
            parts = token.split(".")
            if len(parts) != 3:
                raise ValueError("Invalid JWT")
            payload_b64 = parts[1] + "=" * (4 - len(parts[1]) % 4)
            payload = json.loads(urlsafe_b64decode(payload_b64))
            role_raw = payload.get("app_metadata", {}).get("role", payload.get("user_metadata", {}).get("role", "student"))
            return TokenPayload(
                sub=payload["sub"],
                email=payload.get("email"),
                role=Role(role_raw),
                exp=payload.get("exp"),
            )
        except Exception as exc:
            raise ValueError(f"Token inválido: {exc}") from exc

    def is_expired(self, payload: TokenPayload) -> bool:
        if payload.exp is None:
            return False
        return datetime.fromtimestamp(payload.exp, tz=timezone.utc) < datetime.now(timezone.utc)

    def has_permission(self, user_role: Role, required_roles: list[Role]) -> bool:
        if Role.admin in required_roles and user_role == Role.admin:
            return True
        return user_role in required_roles
