from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.models import Role, TokenPayload
from backend.services.auth import AuthService

_bearer = HTTPBearer(auto_error=False)
_auth_service = AuthService()


def _extract_payload(credentials: HTTPAuthorizationCredentials | None = None) -> TokenPayload:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token requerido")
    try:
        payload = _auth_service.decode_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
    if _auth_service.is_expired(payload):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expirado")
    return payload


async def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> TokenPayload:
    return _extract_payload(credentials)


def require_roles(*allowed: Role):
    async def _check(user: TokenPayload = Depends(get_current_user)) -> TokenPayload:
        if not _auth_service.has_permission(user.role, list(allowed)):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Sin permisos")
        return user
    return _check
