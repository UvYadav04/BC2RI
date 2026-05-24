import type { InstructionKind, MedicationStatus, TimelineState } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Request failed");
  }

  return (await response.json()) as T;
}

export async function fetchState(): Promise<TimelineState> {
  return request<TimelineState>("/api/state");
}

export async function createInstruction(kind: InstructionKind): Promise<TimelineState> {
  return request<TimelineState>("/api/instructions", {
    method: "POST",
    body: JSON.stringify({ kind }),
  });
}

export async function respondMedication(
  taskId: string,
  status: MedicationStatus,
): Promise<TimelineState> {
  return request<TimelineState>(`/api/tasks/${taskId}/response`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

export async function respondTemperature(taskId: string, temperatureF: number): Promise<TimelineState> {
  return request<TimelineState>(`/api/tasks/${taskId}/response`, {
    method: "POST",
    body: JSON.stringify({ temperature_f: temperatureF }),
  });
}
