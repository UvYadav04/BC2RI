from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from fastapi import HTTPException

from app.models.schemas import (
    InstructionCreate,
    PatientResponseCreate,
    Task,
    TimelineEvent,
    TimelineState,
)
from app.repositories.timeline_repository import TimelineRepository


INSTRUCTION_TEMPLATES = {
    "medication": "Tab. Dolo 650 1 tablet TDPC",
    "temperature": "Record Temperature (°F)",
}


class TimelineService:
    def __init__(self, repository: TimelineRepository) -> None:
        self.repository = repository

    def create_instruction(self, payload: InstructionCreate) -> TimelineState:
        now = self._utc_now()
        task = Task(
            id=str(uuid4()),
            kind=payload.kind,
            instruction_text=INSTRUCTION_TEMPLATES[payload.kind],
            status="pending",
            created_at=now,
        )
        event = TimelineEvent(
            id=str(uuid4()),
            kind="instruction",
            task_id=task.id,
            timestamp=now,
            title="Instruction created",
            description=task.instruction_text,
            actor="doctor",
        )

        db = self.repository.get_all()
        db["tasks"].append(task.model_dump(mode="json"))
        db["events"].append(event.model_dump(mode="json"))
        self.repository.save_all(db)
        return self.get_state()

    def respond_to_task(self, task_id: str, payload: PatientResponseCreate) -> TimelineState:
        db = self.repository.get_all()
        tasks = db["tasks"]
        task_index = next((index for index, item in enumerate(tasks) if item["id"] == task_id), None)
        if task_index is None:
            raise HTTPException(status_code=404, detail="Task not found")

        task = Task.model_validate(tasks[task_index])
        if task.status == "completed":
            raise HTTPException(status_code=409, detail="Task already completed")

        now = self._utc_now()
        response_event: TimelineEvent
        alert_event: TimelineEvent | None = None

        if task.kind == "medication":
            if payload.status is None:
                raise HTTPException(status_code=422, detail="Medication response requires a status")

            task.patient_status = payload.status
            task.status = "completed"
            task.responded_at = now

            action_label = "taken" if payload.status == "taken" else "not taken"
            response_event = TimelineEvent(
                id=str(uuid4()),
                kind="patient_response",
                task_id=task.id,
                timestamp=now,
                title="Patient updated medication task",
                description=f"Task marked as {action_label}",
                actor="patient",
            )

            if payload.status == "not_taken":
                alert_event = TimelineEvent(
                    id=str(uuid4()),
                    kind="alert",
                    task_id=task.id,
                    timestamp=now,
                    title="Alert triggered",
                    description="Medication not taken",
                    severity="warning",
                    actor="system",
                )
        else:
            if payload.temperature_f is None:
                raise HTTPException(status_code=422, detail="Temperature task requires a value")

            task.temperature_f = payload.temperature_f
            task.status = "completed"
            task.responded_at = now

            rounded = round(payload.temperature_f, 1)
            response_event = TimelineEvent(
                id=str(uuid4()),
                kind="patient_response",
                task_id=task.id,
                timestamp=now,
                title="Temperature recorded",
                description=f"Temperature recorded: {rounded}°F",
                actor="patient",
            )

            if payload.temperature_f > 101:
                alert_event = TimelineEvent(
                    id=str(uuid4()),
                    kind="alert",
                    task_id=task.id,
                    timestamp=now,
                    title="Alert triggered",
                    description="High temperature",
                    severity="warning",
                    actor="system",
                )

        tasks[task_index] = task.model_dump(mode="json")
        db["events"].append(response_event.model_dump(mode="json"))
        if alert_event is not None:
            db["events"].append(alert_event.model_dump(mode="json"))

        self.repository.save_all(db)
        return self.get_state()

    def get_state(self) -> TimelineState:
        db = self.repository.get_all()
        tasks = [Task.model_validate(task) for task in db["tasks"]]
        events = [TimelineEvent.model_validate(event) for event in db["events"]]
        ordered_events = sorted(events, key=lambda item: item.timestamp)

        pending_tasks = [task for task in tasks if task.status == "pending"]
        active_task = pending_tasks[-1] if pending_tasks else None

        return TimelineState(
            active_task=active_task,
            timeline=ordered_events,
            tasks=sorted(tasks, key=lambda item: item.created_at),
        )

    @staticmethod
    def _utc_now() -> datetime:
        return datetime.now(timezone.utc)
