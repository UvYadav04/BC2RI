from fastapi import APIRouter

from app.models.schemas import InstructionCreate, PatientResponseCreate, TimelineState
from app.services.timeline_service import TimelineService


def get_router(service: TimelineService) -> APIRouter:
    router = APIRouter(prefix="/api", tags=["timeline"])

    @router.get("/state", response_model=TimelineState)
    def get_state() -> TimelineState:
        return service.get_state()

    @router.post("/instructions", response_model=TimelineState)
    def create_instruction(payload: InstructionCreate) -> TimelineState:
        return service.create_instruction(payload)

    @router.post("/tasks/{task_id}/response", response_model=TimelineState)
    def respond_to_task(task_id: str, payload: PatientResponseCreate) -> TimelineState:
        return service.respond_to_task(task_id=task_id, payload=payload)

    return router
