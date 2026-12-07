from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, UploadFile

from backend.deps import get_current_user, require_roles
from backend.models import Resource, ResourceCreate, ResourceUpdate, Role, TokenPayload
from backend.services.resources import ResourceService
from backend.supabase import get_supabase_admin

router = APIRouter(prefix="/api/resources", tags=["resources"])

# Tamaño máximo de video subido. Ajustar según el límite del plan de Supabase Storage.
MAX_VIDEO_MB = 100


@router.get("/", response_model=list[Resource])
def list_resources(category: str | None = None, search: str | None = None, _user: TokenPayload = Depends(get_current_user)) -> list[Resource]:
    svc = ResourceService()
    resources = svc.list_all(category=category, search=search)
    return [Resource(**r) for r in resources]


@router.post("/", response_model=Resource)
def create_resource(body: ResourceCreate, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> Resource:
    svc = ResourceService()
    result = svc.create_resource(body.model_dump(), uploaded_by=user.sub)
    return Resource(**result)


@router.put("/{resource_id}", response_model=Resource)
def update_resource(resource_id: str, body: ResourceUpdate, _user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> Resource:
    svc = ResourceService()
    result = svc.update(resource_id, body.model_dump())
    if not result:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    return Resource(**result)


@router.delete("/{resource_id}")
def delete_resource(resource_id: str, _user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> dict:
    svc = ResourceService()
    svc.delete(resource_id)
    return {"ok": True}


@router.post("/{resource_id}/upload-video")
async def upload_video(resource_id: str, file: UploadFile, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> dict:
    if not (file.content_type or "").startswith("video/"):
        raise HTTPException(status_code=400, detail="El archivo debe ser un video")
    if file.size and file.size > MAX_VIDEO_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail=f"El video excede {MAX_VIDEO_MB} MB")
    content = await file.read()
    path = f"resources/{resource_id}/{file.filename}"
    admin = get_supabase_admin()
    admin.storage.from_("resource-videos").upload(path, content, {"content-type": file.content_type or "video/mp4"})
    url = admin.storage.from_("resource-videos").get_public_url(path)
    svc = ResourceService()
    updated = svc.update(resource_id, {"url": url, "resource_type": "video"})
    if not updated:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    return {"ok": True, "url": url}
