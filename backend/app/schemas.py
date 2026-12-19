from datetime import datetime
from pydantic import BaseModel, Field

class IncidentCreate(BaseModel):
    incident_id: str = Field(min_length=3, max_length=40)
    location: str
    equipment: str
    shift: str
    category: str
    condition: str
    description: str
    severity: str = "Unclassified"
    occurred_at: datetime | None = None

class IncidentOut(IncidentCreate):
    created_at: datetime
    class Config:
        from_attributes = True

class InvestigationRequest(BaseModel):
    question: str = Field(min_length=5)
    location: str | None = None

class ActionCreate(BaseModel):
    action_id: str
    incident_id: str
    action: str

class OutcomeCreate(BaseModel):
    outcome: str
    effectiveness: str = "unknown"


class ActionEvidenceCreate(BaseModel):
    evidence: str = Field(min_length=10, max_length=4000)
    recorded_by: str = Field(default="Human reviewer", min_length=2, max_length=120)
