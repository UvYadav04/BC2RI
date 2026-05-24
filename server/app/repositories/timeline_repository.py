from __future__ import annotations

import json
from pathlib import Path
from threading import Lock
from typing import Any


class TimelineRepository:
    def __init__(self, storage_path: Path) -> None:
        self.storage_path = storage_path
        self._lock = Lock()
        self._ensure_store()

    def _ensure_store(self) -> None:
        self.storage_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.storage_path.exists():
            self._write({"tasks": [], "events": []})

    def _read(self) -> dict[str, Any]:
        with self.storage_path.open("r", encoding="utf-8") as file:
            return json.load(file)

    def _write(self, payload: dict[str, Any]) -> None:
        with self.storage_path.open("w", encoding="utf-8") as file:
            json.dump(payload, file, indent=2)

    def get_all(self) -> dict[str, Any]:
        with self._lock:
            return self._read()

    def save_all(self, payload: dict[str, Any]) -> None:
        with self._lock:
            self._write(payload)
