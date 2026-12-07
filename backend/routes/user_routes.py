from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, UploadFile

from backend.deps import get_current_user, require_roles
from backend.models import Profile, ProfileUpdate, Role, TokenPayload
from backend.services.users import UserService
from backend.supabase import get_supabase_admin

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("/me", response_model=Profile)
def me(user: TokenPayload = Depends(get_current_user)) -> Profile:
    svc = UserService()
    profile = svc.get_profile(user.sub)
    if not profile:
        raise HTTPException(status_code=404, detail="Perfil no encontrado")
    return Profile(**profile)


@router.put("/me", response_model=Profile)
def update_me(body: ProfileUpdate, user: TokenPayload = Depends(get_current_user)) -> Profile:
    svc = UserService()
    fields = body.model_dump(exclude_unset=True)
    if "role" in fields:
        del fields["role"]
    result = svc.update_profile(user.sub, **fields)
    if not result:
        raise HTTPException(status_code=404, detail="Perfil no encontrado")
    return Profile(**result)


@router.post("/me/avatar")
async def upload_avatar(file: UploadFile, user: TokenPayload = Depends(get_current_user)) -> dict:
    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="El archivo no puede superar 5 MB")
    allowed = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Solo se permiten JPG, PNG o WebP")
    content = await file.read()
    ext = (file.filename or "avatar.jpg").rsplit(".", 1)[-1]
    path = f"avatars/{user.sub}.{ext}"
    admin = get_supabase_admin()
    admin.storage.from_("avatars").upload(
        path,
        content,
        {"content-type": file.content_type or "image/jpeg"},
    )
    url = admin.storage.from_("avatars").get_public_url(path)
    svc = UserService()
    result = svc.update_profile(user.sub, avatar_url=url)
    if not result:
        raise HTTPException(status_code=404, detail="Perfil no encontrado")
    return {"avatar_url": url}


@router.get("/", response_model=list[Profile])
def list_users(
    role: str | None = None,
    search: str | None = None,
    _user: TokenPayload = Depends(require_roles(Role.admin)),
) -> list[Profile]:
    svc = UserService()
    users = svc.list_users(role=role, search=search)
    return [Profile(**u) for u in users]


@router.get("/stats")
def user_stats(_user: TokenPayload = Depends(require_roles(Role.admin))) -> dict:
    svc = UserService()
    return svc.count_by_role()


@router.put("/{user_id}/role")
def toggle_role(
    user_id: str, _user: TokenPayload = Depends(require_roles(Role.admin))
) -> dict:
    svc = UserService()
    result = svc.toggle_role(user_id)
    if not result:
        raise HTTPException(status_code=400, detail="No se puede cambiar el rol")
    return result
