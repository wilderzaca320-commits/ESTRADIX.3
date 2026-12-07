from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, UploadFile

from backend.deps import get_current_user, require_roles
from backend.models import Role, SubmissionUpdate, TokenPayload
from backend.services.submissions import SubmissionService
from backend.supabase import get_supabase_admin

router = APIRouter(prefix="/api/submissions", tags=["submissions"])


@router.get("/task/{task_id}")
def get_task_submissions(task_id: str, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> list[dict]:
    svc = SubmissionService()
    return svc.get_all_for_task(task_id)


@router.get("/all")
def get_all_submissions(user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> list[dict]:
    svc = SubmissionService()
    return svc.get_all_submissions()


@router.get("/my/{task_id}")
def get_my_submission(task_id: str, user: TokenPayload = Depends(get_current_user)) -> dict | None:
    svc = SubmissionService()
    sub = svc.get_by_task_and_student(task_id, user.sub)
    if not sub:
        return None
    return svc.get_with_files(sub["id"])


@router.post("/{task_id}")
def submit(task_id: str, user: TokenPayload = Depends(require_roles(Role.student))) -> dict:
    svc = SubmissionService()
    existing = svc.get_by_task_and_student(task_id, user.sub)
    if existing:
        raise HTTPException(status_code=400, detail="Ya existe una entrega para esta tarea")
    return svc.create_submission(student_id=user.sub, task_id=task_id)


@router.post("/{submission_id}/files")
async def upload_submission_file(submission_id: str, file: UploadFile, user: TokenPayload = Depends(require_roles(Role.student))) -> dict:
    svc = SubmissionService()
    sub = svc.find_by_id(submission_id)
    if not sub or sub["student_id"] != user.sub:
        raise HTTPException(status_code=403, detail="No autorizado")
    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Archivo excede 10 MB")
    content = await file.read()
    path = f"submissions/{submission_id}/{file.filename}"
    admin = get_supabase_admin()
    admin.storage.from_("submissions").upload(path, content, {"content-type": file.content_type or "application/octet-stream"})
    url = admin.storage.from_("submissions").get_public_url(path)
    files = svc.add_files(submission_id, [{"file_name": file.filename, "file_url": url, "file_type": "file"}])
    return files[0] if files else {}


@router.put("/{submission_id}/grade")
def grade_submission(submission_id: str, body: SubmissionUpdate, user: TokenPayload = Depends(require_roles(Role.teacher, Role.admin))) -> dict:
    if body.score is None:
        raise HTTPException(status_code=400, detail="Puntaje requerido")
    svc = SubmissionService()
    result = svc.grade(submission_id, score=body.score, feedback=body.feedback or "")
    if not result:
        raise HTTPException(status_code=404, detail="Entrega no encontrada")
    return result
