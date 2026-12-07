from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, UploadFile

from backend.deps import get_current_user, require_roles
from backend.models import Role, Task, TaskCreate, TaskUpdate, TokenPayload
from backend.services.tasks import TaskService
from backend.supabase import get_supabase_admin

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("/", response_model=list[Task])
def list_tasks(user: TokenPayload = Depends(get_current_user)) -> list[Task]:
    svc = TaskService()
    if user.role == Role.student:
        tasks = svc.list_published()
    else:
        tasks = svc.list_all()
    return [Task(**t) for t in tasks]


@router.get("/{task_id}")
def get_task(task_id: str, user: TokenPayload = Depends(get_current_user)) -> dict:
    svc = TaskService()
    task = svc.get_with_files(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")
    return task


@router.post("/", response_model=Task)
def create_task(body: TaskCreate, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> Task:
    svc = TaskService()
    result = svc.create_task(body.model_dump(), created_by=user.sub)
    return Task(**result)


@router.put("/{task_id}", response_model=Task)
def update_task(task_id: str, body: TaskUpdate, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> Task:
    svc = TaskService()
    result = svc.update(task_id, body.model_dump())
    if not result:
        raise HTTPException(status_code=404, detail="Tarea no encontrada")
    return Task(**result)


@router.delete("/{task_id}")
def delete_task(task_id: str, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> dict:
    svc = TaskService()
    svc.soft_delete(task_id)
    return {"ok": True}


@router.post("/{task_id}/files")
async def upload_task_file(task_id: str, file: UploadFile, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> dict:
    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Archivo excede 10 MB")
    content = await file.read()
    path = f"tasks/{task_id}/{file.filename}"
    admin = get_supabase_admin()
    admin.storage.from_("task-files").upload(path, content, {"content-type": file.content_type or "application/octet-stream"})
    url = admin.storage.from_("task-files").get_public_url(path)
    svc = TaskService()
    files = svc.add_files(task_id, [{"file_name": file.filename, "file_url": url, "file_type": "file"}])
    return files[0] if files else {}
