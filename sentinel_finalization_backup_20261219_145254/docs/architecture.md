# Architecture

React frontend -> FastAPI -> SQLite for source-of-truth records.
FastAPI -> Hindsight Cloud for persistent memory (retain/recall/reflect).

Incident and corrective-action records remain in SQLite. Hindsight is used as the agent memory layer. Recommendations are advisory and must cite evidence where possible.
