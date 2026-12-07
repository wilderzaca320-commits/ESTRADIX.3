from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import get_settings
from backend.routes.auth_routes import router as auth_router
from backend.routes.resource_routes import router as resource_router
from backend.routes.submission_routes import router as submission_router
from backend.routes.task_routes import router as task_router
from backend.routes.user_routes import router as user_router


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="ESTARDIX API", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(auth_router)
    app.include_router(user_router)
    app.include_router(task_router)
    app.include_router(submission_router)
    app.include_router(resource_router)

    @app.get("/api/health")
    def health() -> dict:
        return {"status": "ok", "service": "estardix-api"}

    return app


app = create_app()
