# SENTINEL 3-minute demonstration

## Before the demo
- Start the backend from `backend` with the project's virtual environment.
- Start the frontend from `frontend`.
- Confirm `/health` reports the API is running and Hindsight is configured.
- Use only clearly labelled synthetic demo data for any new records.
- Do not claim that a proposed action was physically installed unless the demo records actual human evidence.

## Demo flow
1. **Overview (20 sec):** Show the incident count, severity summary, and recent reports. Explain that counts come from SQLite.
2. **Incident capture (30 sec):** Create a synthetic near-miss with a unique ID such as `INC-DEMO-901`. Explain that the structured record is stored locally and retained to Hindsight when the service is available.
3. **Investigation (40 sec):** Ask a differently worded question about the synthetic event. Show the generated advisory response and the recalled-memory list. Distinguish SQLite records from Hindsight memory claims.
4. **Corrective action (40 sec):** Create an action linked to `INC-DEMO-901`. Show that its initial state is `PROPOSED`.
5. **Evidence lifecycle (40 sec):** For a simulated demo action only, record clearly labelled synthetic implementation evidence, then separate verification evidence from a named demo verifier. Explain that the application stores human statements; it does not inspect the workplace or independently prove the statement.
6. **Analytics (20 sec):** Show descriptive breakdowns by severity, location, condition, equipment, and action status. State that these are not predictions or causal findings.

## Closing statement
"SENTINEL is a near-miss learning prototype. It combines structured incident records with persistent historical memory to support investigations, preserve action evidence, and surface possible recurring conditions. It is advisory: human safety professionals remain responsible for verification and decisions."

## Do not claim
- That SENTINEL predicts accidents.
- That it proves root cause or causation.
- That a proposed or reported action is physically installed without supporting verification.
- That effectiveness or risk reduction has been demonstrated without measured follow-up.
- Any accuracy or performance percentage that has not been measured.
