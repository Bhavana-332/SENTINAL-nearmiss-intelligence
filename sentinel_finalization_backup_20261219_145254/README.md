# SENTINEL — Near-Miss Learning Agent

A solo-build hackathon MVP demonstrating persistent incident memory with Hindsight Cloud.

## What works in this starter
- FastAPI backend with SQLite persistence.
- Incident creation/listing.
- Hindsight Cloud integration using the official `hindsight-client` Python SDK.
- Memory retain, recall and reflect endpoints.
- Corrective-action tracking and outcome recording.
- Investigation endpoint that returns Hindsight recall evidence plus a Hindsight reflection.
- React dashboard starter with incident submission and investigation.

## 1. Requirements
- Python 3.11+
- Node.js 18+
- Hindsight Cloud API key

## 2. Backend setup (Windows PowerShell)
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```
Edit `backend/.env` and add your Hindsight API key.

```powershell
uvicorn app.main:app --reload
```
Open http://127.0.0.1:8000/docs

## 3. Configure Hindsight
1. Sign in at https://ui.hindsight.ai
2. Open the Connect page.
3. Create/copy an API key (it is only shown once).
4. Set `HINDSIGHT_API_KEY` in `backend/.env`.
5. Keep `HINDSIGHT_BASE_URL=https://api.hindsight.ai`.
6. Use bank ID `sentinel-warehouse-demo` (or choose another stable ID).

The backend has a `POST /api/setup-memory` endpoint to create the bank. If the bank already exists, the endpoint reports the error; the existing bank can still be used.

## 4. Frontend setup
```powershell
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal. The frontend expects the backend at `http://127.0.0.1:8000`.

## 5. First milestone
1. Start backend.
2. Call `POST /api/setup-memory` once from Swagger.
3. Submit an incident at `POST /api/incidents`.
4. Restart the backend (SQLite persists locally).
5. Call `POST /api/investigate` with a differently worded question.
6. Confirm the related incident is returned in `memory_results`.

## Important
- This is an advisory prototype using synthetic/demo records. Do not use it for real workplace safety decisions.
- Hindsight calls are synchronous and may take several seconds.
- Do not commit `.env`.
- Do not claim accident prediction or proven risk reduction. The prototype identifies historical similarities and prompts human review.

## Official Hindsight docs
- Python SDK: https://docs.hindsight.ai/cloud/python-sdk/
- Cloud getting started: https://docs.hindsight.ai/cloud/getting-started/
- API integration: https://docs.hindsight.ai/cloud/api-integration/
