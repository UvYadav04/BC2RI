# Clinical Timeline Interaction Prototype

A focused full-stack prototype for the interview assignment:

- doctor creates a care instruction
- patient responds to the task
- timeline renders events chronologically
- alert is auto-triggered by a simple rule

This is intentionally not production-ready. It is designed to demonstrate clarity, UI/UX judgment, and quality engineering decisions under constraints.

## Repository Structure

```text
BC2RI/
  client/     # React + Vite frontend
  server/     # FastAPI backend
  ARCHITECTURE.md
  README.md
```

## Tech Stack

- Frontend: React (TypeScript), Vite
- Backend: FastAPI (Python), local JSON persistence
- Storage: `server/data/store.json`

## Core Workflow Implemented

1. Doctor creates instruction:

- `Tab. Dolo 650 1 tablet TDPC`
- `Record Temperature (°F)`

2. Patient responds:

- medication task: mark `taken` or `not_taken`
- temperature task: record temperature in °F

3. Timeline updates in chronological order:

- instruction event
- patient response event
- optional alert event

## UI/UX Notes

The interface is timeline-driven and built for low-friction interaction:

- one-screen flow (doctor + patient + timeline)
- context-aware patient card (changes by active task type)
- one-click medication response actions
- quick temperature entry rail with preset chips
- readable event cards with clear time labeling

## Setup Instructions (Interviewer Steps)

## Prerequisites

- Node.js 20+
- Python 3.11+ (tested on Python 3.12)

## 1) Start backend

```bash
cd server
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend runs at: `http://127.0.0.1:8000`

## 2) Start frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Frontend runs at: `http://127.0.0.1:5173`

## 3) Demo flow

1. Click one doctor instruction.
2. Complete patient action from the context panel.
3. Observe timeline cards and automatic alert event generation.

## Build Commands

Frontend production build:

```bash
cd client
npm run build
```

## API Endpoints

- `GET /health` - health check
- `GET /api/state` - fetch current timeline state
- `POST /api/instructions` - create instruction
- `POST /api/tasks/{task_id}/response` - respond to task

## Architecture Overview

Please read:

- `ARCHITECTURE.md`

It explains the layered backend (API/service/repository), frontend data flow, and design trade-offs in a human-readable format.

## Assumptions Made

- no authentication/authorization needed
- single-patient prototype scope
- one active pending task is surfaced for minimal-click patient interaction
- server is source of truth for timeline ordering
- local file storage is acceptable for assignment scope
