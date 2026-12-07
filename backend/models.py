from __future__ import annotations

from datetime import date, datetime
from enum import Enum

from pydantic import BaseModel, Field


class Role(str, Enum):
    student = "student"
    teacher = "teacher"
    admin = "admin"


class Profile(BaseModel):
    id: str
    full_name: str
    role: Role = Role.student
    avatar_url: str | None = None
    apellido_paterno: str | None = None
    apellido_materno: str | None = None
    ci: str | None = None
    fecha_nacimiento: date | None = None
    genero: str | None = None
    telefono: str | None = None
    email_contacto: str | None = None
    especialidad: str | None = None
    institucion: str | None = None
    carrera: str | None = None
    created_at: datetime | None = None


class ProfileUpdate(BaseModel):
    full_name: str | None = None
    role: Role | None = None
    avatar_url: str | None = None
    apellido_paterno: str | None = None
    apellido_materno: str | None = None
    ci: str | None = None
    fecha_nacimiento: date | None = None
    genero: str | None = None
    telefono: str | None = None
    email_contacto: str | None = None
    especialidad: str | None = None
    institucion: str | None = None
    carrera: str | None = None


class TaskStatus(str, Enum):
    draft = "draft"
    published = "published"
    closed = "closed"


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str = ""
    deadline: datetime | None = None
    category: str | None = None
    max_score: float | None = None
    status: TaskStatus = TaskStatus.published


class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    deadline: datetime | None = None
    category: str | None = None
    max_score: float | None = None
    status: TaskStatus | None = None


class Task(BaseModel):
    id: str
    title: str
    description: str = ""
    deadline: datetime | None = None
    category: str | None = None
    max_score: float | None = None
    status: TaskStatus = TaskStatus.published
    created_by: str | None = None
    created_at: datetime | None = None


class TaskFileCreate(BaseModel):
    file_name: str
    file_url: str
    file_type: str = "file"


class TaskFile(BaseModel):
    id: str
    task_id: str
    file_name: str
    file_url: str
    file_type: str = "file"
    created_at: datetime | None = None


class SubmissionStatus(str, Enum):
    submitted = "submitted"
    graded = "graded"
    returned = "returned"


class SubmissionCreate(BaseModel):
    task_id: str


class SubmissionUpdate(BaseModel):
    status: SubmissionStatus | None = None
    score: float | None = None
    feedback: str | None = None


class Submission(BaseModel):
    id: str
    task_id: str
    student_id: str
    status: SubmissionStatus = SubmissionStatus.submitted
    score: float | None = None
    feedback: str | None = None
    submitted_at: datetime | None = None
    graded_at: datetime | None = None


class SubmissionFileCreate(BaseModel):
    file_name: str
    file_url: str
    file_type: str = "file"


class SubmissionFile(BaseModel):
    id: str
    submission_id: str
    file_name: str
    file_url: str
    file_type: str = "file"
    created_at: datetime | None = None


class ResourceCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str = ""
    category: str = ""
    resource_type: str = "link"
    url: str | None = None


class ResourceUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    category: str | None = None
    resource_type: str | None = None
    url: str | None = None


class Resource(BaseModel):
    id: str
    title: str
    description: str = ""
    category: str = ""
    resource_type: str = "link"
    url: str | None = None
    uploaded_by: str | None = None
    created_at: datetime | None = None


class TokenPayload(BaseModel):
    sub: str
    email: str | None = None
    role: Role = Role.student
    exp: int | None = None


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str = Field(..., min_length=1, max_length=255)
    role: Role = Role.student
    teacher_code: str | None = None


class CreateTeacherRequest(BaseModel):
    email: str
    password: str
    full_name: str = Field(..., min_length=1, max_length=255)


class AuthResponse(BaseModel):
    access_token: str
    user_id: str
    role: Role
    full_name: str
