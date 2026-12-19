# SENTINEL architecture

## Components
```text
React + Vite
    |
    | HTTP / JSON
    v
FastAPI service
    |                  \
    | SQLAlchemy        \ Hindsight Python SDK
    v                    v
SQLite database       Hindsight Cloud bank
- incidents           - retained incident/action/outcome memories
- corrective_actions  - semantic recall
- action_evidence     - reflection over supplied context
```

## Data ownership and trust boundaries
- SQLite is the authoritative source for current incident and corrective-action state.
- Hindsight Cloud is a persistent historical-memory layer. A recalled memory is a claim with source metadata, not automatically verified fact.
- `action_evidence` is an append-only local event history. `implemented` records a human-reported implementation statement; `verified` records a separate human verification statement.
- A verification statement is not independently authenticated or physically inspected by this prototype.
- Investigation output is generated advisory text. The backend returns the local incident IDs and classified recalled-memory records alongside it so a reviewer can inspect source material.

## Main flows
1. Incident submission: validate unique ID -> commit SQLite incident -> attempt Hindsight retain -> return local record and memory-retain status.
2. Investigation: recall Hindsight -> load all local incidents/actions/evidence -> construct separated evidence context -> request Hindsight reflection -> classify recalled memories against local records -> return answer and trace metadata.
3. Corrective action: validate linked incident -> create proposed action -> attempt Hindsight retain.
4. Evidence lifecycle: append implementation evidence -> append a separately attributed verification record -> preserve action status when follow-up outcome is recorded.
5. Analytics: aggregate descriptive counts from SQLite only.

## Reliability classification
The current `classify_memories` implementation uses simple text/ID matching. It labels memory fragments as unverified, conflicting, or partially supported. It is not a probabilistic confidence score, a provenance proof, or a substitute for human review.

## Known limitations
- Hindsight recall may omit relevant memories or return duplicates/contradictions.
- Reflection can produce unsupported language despite explicit prompting.
- The app does not authenticate a verifier identity.
- No physical sensor, document-signature, image inspection, or work-order integration validates implementation.
- Analytics do not infer causation, predict accidents, or measure risk reduction.
