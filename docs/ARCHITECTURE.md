# MediKiosk architecture (incremental full-stack foundation)

```mermaid
flowchart LR
  UI[React components] --> CTX[DemoContext]
  CTX --> API[src/services/apiClient.js]
  API --> VITE[Vite proxy /api]
  VITE --> EXP[Express API :4000]
  EXP --> DB[(SQLite / better-sqlite3)]
  EXP <--> SOCKET[Socket.IO]
  EXP --> NOTIFY[Notification adapter: console by default]
  EXP --> AI[LLM adapter: server key only]
```

The UI remains local/demo-first unless `VITE_USE_API=true`. The API foundation currently includes health, staff registration/login/me/approval, case creation/list/detail/workflow actions, analytics summary, audit retrieval, Socket.IO rooms, and console notification logging. Existing portals are preserved; migration of every existing DemoContext action and the remaining phase-specific UI is incremental and is not represented as complete by this document.
