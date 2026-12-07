from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.config import get_settings
from backend.models import (
    AuthResponse,
    CreateTeacherRequest,
    LoginRequest,
    Profile,
    ProfileUpdate,
    RegisterRequest,
    Role,
)
from backend.services.users import UserService
from backend.supabase import get_supabase_admin, get_supabase_client

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=AuthResponse)
def login(body: LoginRequest) -> AuthResponse:
    client = get_supabase_client()
    try:
        resp = client.auth.sign_in_with_password({"email": body.email, "password": body.password})
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Credenciales inválidas") from exc
    user = resp.user
    svc = UserService()
    profile = svc.get_profile(user.id)
    role = Role(profile["role"]) if profile else Role.student
    full_name = profile["full_name"] if profile else ""
    return AuthResponse(access_token=resp.session.access_token, user_id=user.id, role=role, full_name=full_name)


@router.post("/register", response_model=AuthResponse)
def register(body: RegisterRequest) -> AuthResponse:
    if body.role == Role.admin:
        raise HTTPException(status_code=403, detail="El registro público no permite crear administradores")
    if body.role == Role.teacher:
        settings = get_settings()
        if not body.teacher_code or body.teacher_code.strip() != settings.teacher_registration_code:
            raise HTTPException(status_code=403, detail="Código de docente inválido")
    admin = get_supabase_admin()
    client = get_supabase_client()
    try:
        result = admin.auth.admin.create_user({
            "email": body.email,
            "password": body.password,
            "email_confirm": True,
            "user_metadata": {"full_name": body.full_name, "role": body.role.value},
        })
        user = result.user
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    svc = UserService()
    svc.create({"id": user.id, "full_name": body.full_name, "role": body.role.value})
    try:
        resp = client.auth.sign_in_with_password({"email": body.email, "password": body.password})
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    profile = svc.get_profile(user.id)
    role = Role(profile["role"]) if profile else body.role
    full_name = profile["full_name"] if profile else body.full_name
    return AuthResponse(access_token=resp.session.access_token, user_id=user.id, role=role, full_name=full_name)


@router.post("/create-teacher", response_model=dict)
def create_teacher(body: CreateTeacherRequest) -> dict:
    svc = UserService()
    return svc.create_teacher(email=body.email, password=body.password, full_name=body.full_name)
