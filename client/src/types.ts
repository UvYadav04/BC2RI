export type InstructionKind = "medication" | "temperature";
export type MedicationStatus = "taken" | "not_taken";

export interface Task {
  id: string;
  kind: InstructionKind;
  instruction_text: string;
  status: "pending" | "completed";
  created_at: string;
  responded_at: string | null;
  patient_status: MedicationStatus | null;
  temperature_f: number | null;
}

export interface TimelineEvent {
  id: string;
  kind: "instruction" | "patient_response" | "alert";
  task_id: string;
  timestamp: string;
  title: string;
  description: string;
  severity: "normal" | "warning";
  actor: "doctor" | "patient" | "system";
}

export interface TimelineState {
  active_task: Task | null;
  timeline: TimelineEvent[];
  tasks: Task[];
}
