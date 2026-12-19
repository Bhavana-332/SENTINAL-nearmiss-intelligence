
from datetime import datetime, timezone

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select

from .database import Base, engine, get_db
from .models import Incident, CorrectiveAction, ActionEvidence
from .schemas import (
    IncidentCreate,
    InvestigationRequest,
    ActionCreate,
    OutcomeCreate,
    ActionEvidenceCreate,
)

from .hindsight_service import (
    create_bank,
    retain_incident,
    retain_action,
    retain_outcome,
    recall,
    reflect,
    HindsightNotConfigured,
)

from .config import HINDSIGHT_API_KEY, HINDSIGHT_BANK_ID
from .intelligence import classify_memories


# ==================================================
# DATABASE INITIALIZATION
# ==================================================

Base.metadata.create_all(bind=engine)


# ==================================================
# FASTAPI APPLICATION
# ==================================================

app = FastAPI(
    title="SENTINEL API",
    version="0.3.0",
    description=(
        "Self-learning industrial near-miss intelligence "
        "agent powered by Hindsight Cloud."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://frontend-kappa-beryl-22.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================================================
# SERIALIZATION HELPERS
# ==================================================

def incident_dict(item):
    return {
        "incident_id": item.id,
        "location": item.location,
        "equipment": item.equipment,
        "shift": item.shift,
        "category": item.category,
        "condition": item.condition,
        "description": item.description,
        "severity": item.severity,
        "occurred_at": (
            item.occurred_at.isoformat()
            if item.occurred_at else None
        ),
        "created_at": (
            item.created_at.isoformat()
            if item.created_at else None
        ),
    }


def action_dict(item):
    return {
        "action_id": item.id,
        "incident_id": item.incident_id,
        "action": item.action,
        "status": item.status,
        "outcome": item.outcome,
        "effectiveness": item.effectiveness,
    }


def memory_dict(item):
    """Preserve Hindsight source information for traceability."""

    return {
        "id": item.get("id"),
        "document_id": item.get("document_id"),
        "text": item.get("text", ""),
        "type": item.get("type", "unknown"),
        "context": item.get("context"),
        "occurred_start": item.get("occurred_start"),
        "occurred_end": item.get("occurred_end"),
        "mentioned_at": item.get("mentioned_at"),
        "metadata": item.get("metadata"),
        "tags": item.get("tags", []),
    }


def build_database_evidence(incidents, actions):
    """Build clearly separated authoritative database evidence."""

    evidence = []

    evidence.append(
        "AUTHORITATIVE INCIDENT DATABASE RECORDS"
    )

    for incident in incidents:
        evidence.append(
            f"""
INCIDENT RECORD
Incident ID: {incident.id}
Location: {incident.location}
Equipment: {incident.equipment}
Shift: {incident.shift}
Category: {incident.category}
Reported condition: {incident.condition}
Description: {incident.description}
Severity: {incident.severity}
Occurred at: {incident.occurred_at}

IDENTITY RULE:
This is one unique incident identified by {incident.id}.
Do not merge it with another incident because equipment,
location, category, or conditions are similar.
"""
        )

    evidence.append(
        "AUTHORITATIVE CORRECTIVE ACTION DATABASE RECORDS"
    )

    for action in actions:
        evidence.append(
            f"""
CORRECTIVE ACTION RECORD
Action ID: {action.id}
Related Incident ID: {action.incident_id}
Description: {action.action}
Recorded Status: {action.status}
Recorded Outcome: {action.outcome or "Not recorded"}
Recorded Effectiveness: {action.effectiveness or "Unknown"}

ACTION VERIFICATION RULES:
A proposed action is not proof of implementation.
Recording an outcome is not proof of implementation.
A completed database status must not be interpreted as
physical verification unless explicit verification evidence
exists in the available records.
"""
        )

    return "\n\n".join(evidence)


def build_memory_evidence(memories):
    """Format retrieved memories without treating them as verified facts."""

    if not memories:
        return "No relevant Hindsight memories were retrieved."

    sections = []

    for index, memory in enumerate(memories, 1):
        sections.append(
            f"""
HISTORICAL MEMORY {index}
Memory ID: {memory.get("id")}
Source Document ID: {memory.get("document_id")}
Memory Type: {memory.get("type")}
Memory Text: {memory.get("text")}
Occurred Start: {memory.get("occurred_start")}
Occurred End: {memory.get("occurred_end")}
Mentioned At: {memory.get("mentioned_at")}

Reliability: Historical memory claim.
This is not automatically verified evidence.
"""
        )

    return "\n".join(sections)


# ==================================================
# HEALTH CHECK
# ==================================================

@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "SENTINEL API",
        "hindsight_configured": bool(HINDSIGHT_API_KEY),
        "bank_id": HINDSIGHT_BANK_ID,
    }


# ==================================================
# HINDSIGHT MEMORY SETUP
# ==================================================

@app.post("/api/setup-memory")
async def setup_memory():
    try:
        bank = await create_bank()

        return {
            "status": "created",
            "bank_id": getattr(
                bank,
                "bank_id",
                HINDSIGHT_BANK_ID,
            ),
        }

    except HindsightNotConfigured as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Hindsight bank setup failed: {exc}",
        )


# ==================================================
# INCIDENT MANAGEMENT
# ==================================================

@app.get("/api/incidents")
def list_incidents(
    db: Session = Depends(get_db),
):
    items = db.scalars(
        select(Incident).order_by(
            Incident.created_at.desc()
        )
    ).all()

    return [
        incident_dict(item)
        for item in items
    ]


@app.post("/api/incidents")
async def create_incident(
    payload: IncidentCreate,
    db: Session = Depends(get_db),
):
    if db.get(Incident, payload.incident_id):
        raise HTTPException(
            status_code=409,
            detail="Incident ID already exists.",
        )

    item = Incident(
        id=payload.incident_id,
        location=payload.location,
        equipment=payload.equipment,
        shift=payload.shift,
        category=payload.category,
        condition=payload.condition,
        description=payload.description,
        severity=payload.severity,
        occurred_at=(
            payload.occurred_at
            or datetime.now(timezone.utc)
        ),
    )

    db.add(item)
    db.commit()
    db.refresh(item)

    memory_status = "not_configured"

    try:
        await retain_incident(item)
        memory_status = "retained"

    except HindsightNotConfigured:
        pass

    except Exception as exc:
        memory_status = f"failed: {exc}"

    return {
        "incident": incident_dict(item),
        "memory_status": memory_status,
    }


# ==================================================
# INVESTIGATION ENGINE
# ==================================================

@app.post("/api/investigate")
async def investigate(
    payload: InvestigationRequest,
    db: Session = Depends(get_db),
):
    try:
        query = payload.question.strip()

        if not query:
            raise HTTPException(
                status_code=400,
                detail="Investigation question cannot be empty.",
            )

        if payload.location:
            query += (
                f" Location context: {payload.location}."
            )

        # ------------------------------------------
        # 1. RETRIEVE HINDSIGHT MEMORIES
        # ------------------------------------------

        memories = await recall(query)

        memories = [
            memory_dict(item)
            for item in memories
        ]

        # ------------------------------------------
        # 2. RETRIEVE AUTHORITATIVE DATABASE RECORDS
        # ------------------------------------------

        local_incidents = db.scalars(
            select(Incident).order_by(
                Incident.occurred_at.asc()
            )
        ).all()

        local_actions = db.scalars(
            select(CorrectiveAction)
        ).all()

        # ------------------------------------------
        # 3. BUILD SEPARATE EVIDENCE SOURCES
        # ------------------------------------------

        database_evidence = build_database_evidence(
            local_incidents,
            local_actions,
        )

        memory_evidence = build_memory_evidence(
            memories
        )

        # ------------------------------------------
        # 4. INVESTIGATION INSTRUCTIONS
        # ------------------------------------------

        instructions = """
You are SENTINEL, an industrial near-miss intelligence
agent powered by Hindsight memory.

Your task is to analyze incident history, identify recurring
safety conditions, connect corrective actions with follow-up
evidence, and provide advisory recommendations.

You must be evidence-based, transparent, and cautious.

==================================================
SOURCE PRIORITY
==================================================

1. The local SQLite database is the authoritative source
   for current incident and corrective action records.

2. Hindsight memories provide historical context and
   previously retained information.

3. Hindsight memories are not automatically verified facts.

4. If a historical memory conflicts with the current
   database, identify the conflict explicitly.

5. Never silently replace a database fact with an
   unsupported historical memory.

6. A newer database record takes precedence for current
   status, but do not assume it proves historical events
   that it does not explicitly record.

==================================================
INCIDENT IDENTITY AND LOCATION RULES
==================================================

1. Treat each unique incident ID as a separate incident.

2. Never merge incidents because they involve the same
   equipment, location, hazard, or category.

3. Never transfer a severity, date, location, description,
   or condition from one incident ID to another.

4. When comparing incidents, identify each by its
   incident ID.

5. If a memory combines facts from multiple incident IDs,
   flag it as a potentially blended or unreliable memory.

6. Never count recalled memory fragments as incident records.

7. Report incident counts using unique database incident IDs.

8. Do not say that an incident happened "shortly after"
   another unless their recorded timestamps support that
   description.

==================================================
HISTORICAL MEMORY RELIABILITY
==================================================

1. Treat each recalled memory as a historical claim.

2. Look for contradictory claims about the same incident
   or corrective action.

3. If one memory says an action was installed and another
   says implementation is unverified, do not choose the
   installation claim without independent evidence.

4. Explicitly identify conflicting historical memories
   when they affect the investigation.

5. Do not treat an assistant-generated statement as
   physical implementation evidence.

6. Do not treat repeated copies of the same claim as
   independent confirmation.

7. When source evidence is insufficient, state that
   verification is unavailable.

==================================================
CORRECTIVE ACTION STATUS
==================================================

Keep these concepts separate:

PROPOSED:
An action has been suggested or recorded.

IMPLEMENTED:
There is explicit evidence that the action was carried out.

VERIFIED:
There is documented confirmation of physical implementation.

COMPLETED:
Use this status only when the underlying application
has evidence supporting its meaning.

Rules:

1. Recording an action does not prove implementation.

2. Proposing an action does not prove implementation.

3. Recording an outcome does not prove implementation.

4. Never describe a warning sign as installed merely
   because it appears in a historical memory.

5. If implementation is unverified, explicitly say:

   "Implementation has not been verified."

6. Do not infer physical implementation from an
   assistant-generated memory.

==================================================
EFFECTIVENESS ASSESSMENT
==================================================

1. Unknown effectiveness must remain unknown.

2. A subsequent incident does not automatically prove
   that a corrective action failed.

3. A subsequent incident after a proposed action does
   not prove that the action was implemented.

4. Do not claim an intervention prevented or failed
   to prevent an incident without sufficient evidence.

5. If follow-up evidence is insufficient, explicitly state:

   "Effectiveness cannot be determined from the
   available follow-up evidence."

6. Distinguish the occurrence of a later incident from
   proof that an intervention was ineffective.

==================================================
CAUSATION RULES
==================================================

1. Distinguish reported conditions from established causes.

2. Do not claim that storage racks caused an incident
   unless the source explicitly establishes causation.

3. Prefer wording such as:
   - Reported condition
   - Associated hazard
   - Reported contributing factor

4. Never invent causal relationships.

==================================================
RECOMMENDATION RULES
==================================================

1. Recommendations must be advisory.

2. Never autonomously approve or execute safety interventions.

3. Recommend human review when information is incomplete.

4. Clearly distinguish evidence from recommendations.

==================================================
RESPONSE STRUCTURE
==================================================

Use the following sections:

1. Summary
2. Relevant Incident Records
3. Corrective Actions
4. Implementation and Verification
5. Follow-up Evidence
6. Effectiveness Assessment
7. Historical Memory Conflicts
8. Recommended Human Review

Keep the answer clear and concise.

Do not invent facts to fill gaps.

If a requested fact is unavailable, say so explicitly.
"""

        # ------------------------------------------
        # 5. COMBINE BOTH SOURCES WITH CLEAR LABELS
        # ------------------------------------------

        full_context = (
            instructions
            + "\n\n"
            + "========== CURRENT DATABASE EVIDENCE ==========\n"
            + database_evidence
            + "\n\n"
            + "========== HISTORICAL HINDSIGHT MEMORIES ==========\n"
            + memory_evidence
            + "\n\n"
            + "FINAL INSTRUCTION:\n"
            + "Base current incident and action status on the "
              "database. Evaluate historical memories as "
              "unverified claims. Explicitly disclose conflicts."
        )

        # ------------------------------------------
        # 6. GENERATE INVESTIGATION
        # ------------------------------------------

        answer = await reflect(
            query,
            context=full_context,
        )

        evidence_rows = db.scalars(select(ActionEvidence)).all()
        evidence_by_action = {}
        for row in evidence_rows:
            evidence_by_action.setdefault(row.action_id, []).append(row)
        analyzed_memories = classify_memories(memories, local_incidents, local_actions, evidence_by_action)

        # ------------------------------------------
        # 7. RETURN TRACEABLE RESULTS
        # ------------------------------------------

        return {
            "answer": answer,
            "memory_results": analyzed_memories,
            "local_incident_count": len(local_incidents),
            "unique_incident_ids": [
                item.id
                for item in local_incidents
            ],
            "local_action_count": len(local_actions),
            "note": (
                "AI-generated advisory analysis. "
                "Historical memories may contain conflicting "
                "or unverified claims. Verify evidence before "
                "operational use."
            ),
        }

    except HindsightNotConfigured as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Investigation failed: {exc}",
        )


# ==================================================
# CORRECTIVE ACTION MANAGEMENT
# ==================================================

@app.post("/api/actions")
async def create_action(
    payload: ActionCreate,
    db: Session = Depends(get_db),
):
    incident = db.get(
        Incident,
        payload.incident_id,
    )

    if not incident:
        raise HTTPException(
            status_code=404,
            detail="Related incident not found.",
        )

    if db.get(CorrectiveAction, payload.action_id):
        raise HTTPException(
            status_code=409,
            detail="Action ID already exists.",
        )

    action = CorrectiveAction(
        id=payload.action_id,
        incident_id=payload.incident_id,
        action=payload.action,
        status="proposed",
    )

    db.add(action)
    db.commit()
    db.refresh(action)

    memory_status = "not_retained"

    try:
        await retain_action(action, incident)
        memory_status = "retained"

    except HindsightNotConfigured:
        memory_status = "not_configured"

    except Exception as exc:
        memory_status = f"failed: {exc}"

    return {
        "action_id": action.id,
        "incident_id": action.incident_id,
        "status": action.status,
        "memory_status": memory_status,
    }


# ==================================================
# FOLLOW-UP OUTCOME MANAGEMENT
# ==================================================

@app.post("/api/actions/{action_id}/outcome")
async def record_outcome(
    action_id: str,
    payload: OutcomeCreate,
    db: Session = Depends(get_db),
):
    action = db.get(
        CorrectiveAction,
        action_id,
    )

    if not action:
        raise HTTPException(
            status_code=404,
            detail="Action not found.",
        )

    action.outcome = payload.outcome
    action.effectiveness = payload.effectiveness

    # Recording an outcome must not change the implementation lifecycle.
    # Proposed remains proposed; implemented/verified remain unchanged.

    db.commit()
    db.refresh(action)

    memory_status = "not_retained"

    try:
        await retain_outcome(
            action,
            action.incident,
        )

        memory_status = "retained"

    except HindsightNotConfigured:
        memory_status = "not_configured"

    except Exception as exc:
        memory_status = f"failed: {exc}"

    return {
        "action_id": action.id,
        "incident_id": action.incident_id,
        "status": action.status,
        "effectiveness": action.effectiveness,
        "memory_status": memory_status,
    }



@app.get("/api/actions")
def list_actions(db: Session = Depends(get_db)):
    actions = db.scalars(select(CorrectiveAction)).all()
    rows = db.scalars(select(ActionEvidence).order_by(ActionEvidence.created_at.desc())).all()
    grouped = {}
    for row in rows:
        grouped.setdefault(row.action_id, []).append({
            "event_type": row.event_type, "evidence": row.evidence,
            "recorded_by": row.recorded_by,
            "created_at": row.created_at.isoformat() if row.created_at else None
        })
    return [{**action_dict(a), "implementation_evidence": grouped.get(a.id, [])} for a in actions]


@app.post("/api/actions/{action_id}/implementation")
def record_implementation(action_id: str, payload: ActionEvidenceCreate, db: Session = Depends(get_db)):
    action = db.get(CorrectiveAction, action_id)
    if not action:
        raise HTTPException(status_code=404, detail="Action not found.")
    db.add(ActionEvidence(action_id=action_id, event_type="implemented",
                          evidence=payload.evidence, recorded_by=payload.recorded_by))
    action.status = "implemented"
    db.commit()
    return {"action_id": action_id, "status": action.status,
            "message": "Human-reported implementation evidence recorded; verification remains separate."}


@app.post("/api/actions/{action_id}/verification")
def verify_implementation(action_id: str, payload: ActionEvidenceCreate, db: Session = Depends(get_db)):
    action = db.get(CorrectiveAction, action_id)
    if not action:
        raise HTTPException(status_code=404, detail="Action not found.")
    prior_rows = db.scalars(select(ActionEvidence).where(
        ActionEvidence.action_id == action_id,
        ActionEvidence.event_type == "implemented"
    )).all()
    if not prior_rows:
        raise HTTPException(status_code=409, detail="Record implementation evidence first.")
    implementers = {str(row.recorded_by or "").strip().casefold() for row in prior_rows}
    verifier = str(payload.recorded_by or "").strip().casefold()
    if verifier and verifier in implementers:
        raise HTTPException(
            status_code=409,
            detail="Verification must be recorded by someone other than the implementation reporter."
        )
    db.add(ActionEvidence(action_id=action_id, event_type="verified",
                          evidence=payload.evidence, recorded_by=payload.recorded_by))
    action.status = "verified"
    db.commit()
    return {"action_id": action_id, "status": action.status,
            "message": "Human verification evidence recorded."}


@app.get("/api/analytics")
def analytics(db: Session = Depends(get_db)):
    incidents = db.scalars(select(Incident)).all()
    actions = db.scalars(select(CorrectiveAction)).all()
    def grouped(field):
        counts = {}
        for item in incidents:
            value = str(getattr(item, field, None) or "Unknown")
            counts[value] = counts.get(value, 0) + 1
        return [{"label": k, "count": v} for k, v in sorted(counts.items(), key=lambda x: (-x[1], x[0]))]
    return {
        "total_incidents": len(incidents),
        "by_location": grouped("location"),
        "by_equipment": grouped("equipment"),
        "by_condition": grouped("condition"),
        "by_severity": grouped("severity"),
        "actions_by_status": {k: sum(str(a.status).lower() == k for a in actions) for k in ("proposed", "implemented", "verified")},
        "effectiveness": {k: sum(str(a.effectiveness or "unknown").lower() == k for a in actions) for k in ("effective", "ineffective", "inconclusive", "unknown")},
        "note": "Descriptive local-record counts only; not predictive scores or proof of causation."
    }


# ==================================================
# DASHBOARD
# ==================================================

@app.get("/api/dashboard")
def dashboard(
    db: Session = Depends(get_db),
):
    incidents = db.scalars(
        select(Incident)
    ).all()

    actions = db.scalars(
        select(CorrectiveAction)
    ).all()

    return {
        "total_incidents": len(incidents),

        "high_severity": sum(
            1
            for incident in incidents
            if str(incident.severity).lower() == "high"
        ),

        "open_actions": sum(
            1
            for action in actions
            if str(action.status).lower() != "completed"
        ),

        "completed_actions": sum(
            1
            for action in actions
            if str(action.status).lower() == "completed"
        ),

        "recent_incidents": [
            incident_dict(item)
            for item in sorted(
                incidents,
                key=lambda x: (
                    x.created_at
                    or datetime.min.replace(
                        tzinfo=timezone.utc
                    )
                ),
                reverse=True,
            )[:5]
        ],
    }


# ==================================================
# HINDSIGHT MEMORY STATUS
# ==================================================

@app.get("/api/memory")
def memory_status():
    return {
        "configured": bool(HINDSIGHT_API_KEY),
        "bank_id": HINDSIGHT_BANK_ID,
        "operations": [
            "retain",
            "recall",
            "reflect",
        ],
        "features": [
            "Semantic memory retrieval",
            "Memory deduplication",
            "Historical context",
            "Retrieved-memory reliability labels",
            "Incident and action ID linking",
            "Append-only corrective-action evidence history",
        ],
        "message": (
            "Memory operations are performed "
            "through Hindsight Cloud."
        ),
    }
