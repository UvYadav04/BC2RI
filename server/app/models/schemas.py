from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


InstructionKind = Literal["medication", "temperature"]
MedicationResponseStatus = Literal["taken", "not_taken"]
EventKind = Literal["instruction", "patient_response", "alert"]


class InstructionCreate(BaseModel):
    kind: InstructionKind


class PatientResponseCreate(BaseModel):
    status: MedicationResponseStatus | None = None
    temperature_f: float | None = None


class Task(BaseModel):
    id: str
    kind: InstructionKind
    instruction_text: str
    status: Literal["pending", "completed"]
    created_at: datetime
    responded_at: datetime | None = None
    patient_status: MedicationResponseStatus | None = None
    temperature_f: float | None = None


class TimelineEvent(BaseModel):
    id: str
    kind: EventKind
    task_id: str
    timestamp: datetime
    title: str
    description: str
    severity: Literal["normal", "warning"] = "normal"
    actor: Literal["doctor", "patient", "system"]


class TimelineState(BaseModel):
    active_task: Task | None = None
    timeline: list[TimelineEvent] = Field(default_factory=list)
    tasks: list[Task] = Field(default_factory=list)
