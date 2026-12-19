# SENTINEL — Near-Miss Intelligence Agent

SENTINEL is a hackathon prototype that combines a structured incident/action database with Hindsight Cloud persistent memory. It helps safety teams retrieve historical context, compare reported near-misses, and track corrective-action evidence.
Live link - https://frontend-kappa-beryl-22.vercel.app/

## Current capabilities
- FastAPI backend and SQLite persistence.
- Incident creation and listing with duplicate-ID protection.
- Hindsight Cloud retain, recall, and reflect integration.
- Investigation responses that distinguish local database records from historical memory claims.
- Heuristic reliability labels for recalled memories (`unverified`, `conflicting`, `partially_supported`). These labels are triage signals, not proof.
- Corrective action creation linked to an existing incident.
- Append-only implementation and verification evidence events; the verifier must be named differently from the implementation reporter.
- Follow-up outcome and effectiveness assessment without downgrading implementation/verification status.
- Descriptive analytics for incidents, action states, and effectiveness labels.
- React/Vite frontend for incident capture, investigation, memory inspection, corrective actions, and analytics.
- Automated API workflow tests using an isolated in-memory SQLite database.

## Architecture
- `backend/app/main.py`: FastAPI routes and orchestration.
- `backend/app/models.py`: SQLAlchemy incident, action, and evidence models.
- `backend/app/hindsight_service.py`: Hindsight SDK operations.
- `backend/app/intelligence.py`: conservative heuristic classification of recalled memories.
- `frontend/src`: React interface and API client.
- `docs`: architecture, evaluation protocol, and demo script.

## Windows setup
### Backend
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```
Set `HINDSIGHT_API_KEY` in `backend/.env`. Keep `.env` private and out of Git.

```powershell
uvicorn app.main:app --reload
```
API docs: http://127.0.0.1:8000/docs

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open the Vite URL printed in the terminal. Default API URL: `http://127.0.0.1:8000`. Override with `VITE_API_URL` if required.

## Automated workflow tests
From the backend directory, with the backend virtual environment activated:

```powershell
pip install pytest httpx
pytest -q
```

The tests use a temporary in-memory SQLite database and mock Hindsight network calls. They do not intentionally add records to the user's real database or Hindsight bank. Importing the FastAPI app still initializes its configured database tables through the app's existing startup code; it does not delete or reset existing data.

## Important limitations
- Memory reliability labels are heuristic and may be wrong; review source records.
- Hindsight recall/reflect output is not guaranteed to be complete or factually correct.
- Implementation and verification entries are human-reported statements. SENTINEL does not independently inspect a workplace, authenticate the verifier, or validate uploaded proof.
- Analytics are descriptive counts, not risk predictions, causal analysis, or proof of safety improvement.
- The prototype is not certified for operational safety decisions.

## Hindsight Cloud
- Python SDK: https://docs.hindsight.ai/cloud/python-sdk/
- Getting started: https://docs.hindsight.ai/cloud/getting-started/
- API integration: https://docs.hindsight.ai/cloud/api-integration/
