# Clinical Timeline Prototype Architecture

## Why this architecture
This assignment is intentionally small, but I still structured it to show engineering judgment:

- simple enough to finish quickly
- clear separation of concerns
- easy to explain in an interview
- easy to extend without rewrite

## High-level shape
The solution is split into two folders:

- `client`: React app responsible for interaction and timeline visualization
- `server`: FastAPI app responsible for business rules, event generation, and storage

The design is timeline-first: every meaningful action becomes an event, and UI is driven from those events.

## Backend architecture
Backend uses a lightweight layered approach.

### 1) API layer (`app/api/routes.py`)
Responsibility:
- expose endpoints
- map HTTP request/response to domain models
- keep controller logic thin

No business rules are embedded here.

### 2) Service layer (`app/services/timeline_service.py`)
Responsibility:
- implement workflow logic
- enforce response rules by task type
- trigger alerts automatically
- compose timeline state for the UI

Business rule implementation:
- medication task marked `not_taken` => create alert event
- temperature task with `temperature_f > 101` => create alert event

### 3) Repository layer (`app/repositories/timeline_repository.py`)
Responsibility:
- persist and retrieve data from local JSON file
- hide storage details from service layer

Storage model:
- `tasks[]` for task state
- `events[]` for chronological activity log

This keeps persistence swappable later (SQLite/Postgres) without changing service logic.

### 4) Schema/model layer (`app/models/schemas.py`)
Responsibility:
- define typed contracts for request/response/domain entities
- keep data shape explicit and reliable

## Frontend architecture
Frontend is intentionally compact, with a small number of files and clear data flow.

### 1) API client (`src/api.ts`)
Responsibility:
- all server communication in one place
- consistent error handling

### 2) Domain types (`src/types.ts`)
Responsibility:
- single source of truth for UI data contracts
- aligns with backend response models

### 3) UI composition (`src/App.tsx`)
Responsibility:
- render three-step workflow on one screen
- apply context-aware interaction logic

UI interaction model:
- doctor uses one-click instruction creation
- patient action panel adapts based on active task type
- timeline updates from backend state after each action

### 4) Visual system (`src/App.css`)
Responsibility:
- enforce clear visual hierarchy
- keep timeline readable and uncluttered
- maintain responsive behavior for desktop/mobile

## Data flow (request lifecycle)
1. Doctor creates instruction in UI.
2. Client calls `POST /api/instructions`.
3. Service creates task + instruction event.
4. Client receives updated state and rerenders timeline.
5. Patient responds to active task.
6. Service stores response event and conditionally stores alert event.
7. Client rerenders with latest chronological timeline.

## Key trade-offs
- JSON file storage was chosen for speed and assignment scope.
- Single active pending task is surfaced in UI to minimize clicks and cognitive load.
- Server returns the full `TimelineState` after writes to keep frontend logic simple.

## Extension-ready points
If this were extended after the prototype:
- replace JSON repository with database repository
- add filtering (by patient/day/event type)
- add real-time updates via WebSocket/SSE
- add authentication/authorization boundaries
