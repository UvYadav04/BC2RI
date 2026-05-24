from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import get_router
from app.core.config import DATA_FILE
from app.repositories.timeline_repository import TimelineRepository
from app.services.timeline_service import TimelineService


def create_app() -> FastAPI:
    app = FastAPI(
        title="Clinical Timeline Prototype API",
        version="1.0.0",
        description="Small API for a doctor-patient timeline interaction prototype.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    repository = TimelineRepository(storage_path=DATA_FILE)
    service = TimelineService(repository=repository)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(get_router(service=service))
    return app


app = create_app()
