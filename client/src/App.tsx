import { useEffect, useMemo, useState } from "react";

import {
  createInstruction,
  fetchState,
  respondMedication,
  respondTemperature,
} from "./api";
import type { InstructionKind, MedicationStatus, TimelineEvent, TimelineState } from "./types";
import "./App.css";

const TEMPERATURE_PRESETS = [98.6, 100.2, 102.0];

interface TaskTimelineCardData {
  taskId: string;
  instructionText: string;
  latestTimestamp: string;
  instructionEvent: TimelineEvent | undefined;
  responseEvent: TimelineEvent | undefined;
  alertEvents: TimelineEvent[];
  status: "pending" | "completed";
}

function formatClock(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoDate));
}

function buildTaskTimelineCards(state: TimelineState): TaskTimelineCardData[] {
  const eventsByTaskId = new Map<string, TimelineEvent[]>();

  for (const event of state.timeline) {
    const bucket = eventsByTaskId.get(event.task_id) ?? [];
    bucket.push(event);
    eventsByTaskId.set(event.task_id, bucket);
  }

  return state.tasks
    .map((task) => {
      const events = [...(eventsByTaskId.get(task.id) ?? [])].sort(
        (first, second) =>
          new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime(),
      );

      const instructionEvent = events.find((event) => event.kind === "instruction");
      const responseEvent = events.find((event) => event.kind === "patient_response");
      const alertEvents = events.filter((event) => event.kind === "alert");
      const latestTimestamp =
        events.length > 0 ? events[events.length - 1].timestamp : task.created_at;

      return {
        taskId: task.id,
        instructionText: task.instruction_text,
        latestTimestamp,
        instructionEvent,
        responseEvent,
        alertEvents,
        status: task.status,
      };
    })
    .sort(
      (first, second) =>
        new Date(second.latestTimestamp).getTime() - new Date(first.latestTimestamp).getTime(),
    );
}

function TaskTimelineCard({
  card,
  isExpanded,
  onToggle,
}: {
  card: TaskTimelineCardData;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const summary =
    card.responseEvent?.description ??
    (card.status === "pending" ? "Awaiting patient response" : "Response captured");
  const panelId = `task-panel-${card.taskId}`;

  return (
    <li className={`task-card ${card.alertEvents.length > 0 ? "task-card--alert" : ""}`}>
      <button
        type="button"
        className="task-card-toggle"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={panelId}
      >
        <div className="task-card-head">
          <p className="task-time">{formatClock(card.latestTimestamp)}</p>
          <p className="task-title">{card.instructionText}</p>
        </div>
        <div className="task-card-meta">
          <span className={`status-chip status-chip--${card.status}`}>{card.status}</span>
          {card.alertEvents.length > 0 ? (
            <span className="status-chip status-chip--alert">alert</span>
          ) : null}
          <span style={{border:"1px solid black",borderRadius:"100%", paddingInline:"5px", backgroundColor:"whitesmoke"}} className="collapse-indicator">{isExpanded ? "-" : "+"}</span>
        </div>
      </button>

      <p className="task-summary">{summary}</p>

      {isExpanded ? (
        <div id={panelId} className="task-details">
          <div className="detail-row">
            <span>Doctor</span>
            <p>{card.instructionEvent?.description ?? card.instructionText}</p>
          </div>
          <div className="detail-row">
            <span>Patient</span>
            <p>{card.responseEvent?.description ?? "Pending response"}</p>
          </div>
          {card.alertEvents.length > 0 ? (
            <div className="detail-row detail-row--alert">
              <span>System alert</span>
              <p>{card.alertEvents.map((event) => event.description).join(" | ")}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export default function App() {
  const [state, setState] = useState<TimelineState>({
    active_task: null,
    timeline: [],
    tasks: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [temperatureInput, setTemperatureInput] = useState(98.6);
  const [errorMessage, setErrorMessage] = useState("");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  const activeTask = state.active_task;
  const hasTimeline = state.timeline.length > 0;
  const instructionsCount = state.tasks.length;
  const alertCount = state.timeline.filter((event) => event.kind === "alert").length;
  const completedCount = state.tasks.filter((task) => task.status === "completed").length;
  const timelineCards = useMemo(() => buildTaskTimelineCards(state), [state]);

  useEffect(() => {
    void refreshState();
  }, []);

  useEffect(() => {
    if (activeTask?.kind === "temperature" && activeTask.temperature_f == null) {
      setTemperatureInput(98.6);
    }
  }, [activeTask?.id, activeTask?.kind, activeTask?.temperature_f]);

  useEffect(() => {
    if (timelineCards.length === 0) {
      setExpandedTaskId(null);
      return;
    }

  }, [timelineCards, expandedTaskId]);

  const temperatureDisplay = useMemo(() => temperatureInput.toFixed(1), [temperatureInput]);

  async function refreshState() {
    try {
      const nextState = await fetchState();
      setState(nextState);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
  }

  async function handleCreateInstruction(kind: InstructionKind) {
    setIsLoading(true);
    try {
      const nextState = await createInstruction(kind);
      setState(nextState);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleMedicationResponse(status: MedicationStatus) {
    if (!activeTask) return;
    setIsLoading(true);
    try {
      const nextState = await respondMedication(activeTask.id, status);
      setState(nextState);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleTemperatureResponse() {
    if (!activeTask) return;
    setIsLoading(true);
    try {
      const nextState = await respondTemperature(activeTask.id, temperatureInput);
      setState(nextState);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="layout-shell">
      <header className="topbar">
        <div>
          <p className="kicker">Clinical Timeline Prototype</p>
          <h1>Care Operations</h1>
          <p className="subtitle">Instruction, response, and alert chronology in a single view.</p>
        </div>
        <div className="metrics">
          <span className="metric-card">
            <strong>{instructionsCount}</strong>
            <small>Tasks</small>
          </span>
          <span className="metric-card">
            <strong>{completedCount}</strong>
            <small>Completed</small>
          </span>
          <span className="metric-card metric-card--alert">
            <strong>{alertCount}</strong>
            <small>Alerts</small>
          </span>
        </div>
      </header>

      <div className="content-grid">
        <aside className="control-column">
          <article className="panel">
            <div className="panel-head">
              <p className="step">Step 1</p>
              <h2>Doctor creates task</h2>
            </div>
            <div className="action-grid">
              <button
                type="button"
                onClick={() => handleCreateInstruction("medication")}
                disabled={isLoading}
              >
                Tab. Dolo 650 1 tablet TDPC
              </button>
              <button
                type="button"
                onClick={() => handleCreateInstruction("temperature")}
                disabled={isLoading}
              >
                Record Temperature (deg F)
              </button>
            </div>
          </article>

          <article className="panel">
            <div className="panel-head">
              <p className="step">Step 2</p>
              <h2>Patient response</h2>
            </div>

            {!activeTask ? (
              <p className="muted">No pending task.</p>
            ) : (
              <>
                <div className="active-task-pill">{activeTask.instruction_text}</div>
                {activeTask.kind === "medication" ? (
                  <div className="action-grid">
                    <button
                      type="button"
                      className="success"
                      onClick={() => handleMedicationResponse("taken")}
                      disabled={isLoading}
                    >
                      Mark taken
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => handleMedicationResponse("not_taken")}
                      disabled={isLoading}
                    >
                      Mark not taken
                    </button>
                  </div>
                ) : (
                  <div className="temperature-widget">
                    <div className="thermo-readout">
                      <strong>{temperatureDisplay} deg F</strong>
                      <small>Fast slider entry</small>
                    </div>
                    <input
                      type="range"
                      min={95}
                      max={106}
                      step={0.1}
                      value={temperatureInput}
                      onChange={(event) => setTemperatureInput(Number(event.target.value))}
                    />
                    <div className="preset-row">
                      {TEMPERATURE_PRESETS.map((value) => (
                        <button
                          key={value}
                          type="button"
                          className="preset"
                          onClick={() => setTemperatureInput(value)}
                        >
                          {value.toFixed(1)} deg F
                        </button>
                      ))}
                    </div>
                    <button type="button" onClick={handleTemperatureResponse} disabled={isLoading}>
                      Submit {temperatureDisplay} deg F
                    </button>
                  </div>
                )}
              </>
            )}
          </article>

       
        </aside>

        <section className="timeline-panel">
          <div className="timeline-head">
            <div>
              <p className="step">Step 3</p>
              <h2>Timeline</h2>
            </div>
            <button
              type="button"
              className="ghost"
              onClick={() => void refreshState()}
              disabled={isLoading}
            >
              {isLoading ? "Syncing..." : "Refresh"}
            </button>
          </div>

          {hasTimeline ? (
            <ul className="timeline">
              {timelineCards.map((card) => (
                <TaskTimelineCard
                  key={card.taskId}
                  card={card}
                  isExpanded={expandedTaskId === card.taskId}
                  onToggle={() =>
                    setExpandedTaskId((current) => (current === card.taskId ? null : card.taskId))
                  }
                />
              ))}
            </ul>
          ) : (
            <div className="empty-state">
              <p className="empty-title">No events yet</p>
              <p className="muted">Create a doctor task to begin timeline tracking.</p>
            </div>
          )}
        </section>
      </div>

      {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}
    </main>
  );
}
