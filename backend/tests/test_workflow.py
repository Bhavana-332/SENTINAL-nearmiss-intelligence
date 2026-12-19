import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app import main


@pytest.fixture()
def client(monkeypatch):
    # Isolated in-memory DB: tests never write to the user's real SENTINEL DB.
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine
    )
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    async def no_op(*args, **kwargs):
        return None

    async def no_memories(*args, **kwargs):
        return []

    async def no_reflection(*args, **kwargs):
        return "Test reflection: use only recorded evidence."

    app.dependency_overrides[get_db] = override_get_db
    monkeypatch.setattr(main, "retain_incident", no_op)
    monkeypatch.setattr(main, "retain_action", no_op)
    monkeypatch.setattr(main, "retain_outcome", no_op)
    monkeypatch.setattr(main, "recall", no_memories)
    monkeypatch.setattr(main, "reflect", no_reflection)

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_full_corrective_action_lifecycle(client):
    incident_payload = {
        "incident_id": "INC-TEST-001",
        "location": "Demo Warehouse - Zone A",
        "equipment": "Forklift TEST-01",
        "shift": "Morning",
        "category": "Pedestrian Near-Miss",
        "condition": "Obstructed visibility",
        "description": "Synthetic test record for automated workflow validation.",
        "severity": "Medium",
    }
    created = client.post("/api/incidents", json=incident_payload)
    assert created.status_code == 200
    assert created.json()["incident"]["incident_id"] == "INC-TEST-001"

    action_payload = {
        "action_id": "ACT-TEST-001",
        "incident_id": "INC-TEST-001",
        "action": "Add a marked pedestrian exclusion zone in the test area.",
    }
    action_created = client.post("/api/actions", json=action_payload)
    assert action_created.status_code == 200
    assert action_created.json()["status"] == "proposed"

    # Verification must not be accepted before implementation evidence.
    premature = client.post(
        "/api/actions/ACT-TEST-001/verification",
        json={"evidence": "A verifier checked the completed control.", "recorded_by": "Test verifier"},
    )
    assert premature.status_code == 409

    implementation = client.post(
        "/api/actions/ACT-TEST-001/implementation",
        json={"evidence": "The exclusion-zone markings were applied in Demo Warehouse Zone A.", "recorded_by": "Test implementer"},
    )
    assert implementation.status_code == 200
    assert implementation.json()["status"] == "implemented"

    same_person_verification = client.post(
        "/api/actions/ACT-TEST-001/verification",
        json={"evidence": "A check was performed by the implementation reporter.", "recorded_by": "Test implementer"},
    )
    assert same_person_verification.status_code == 409

    verification = client.post(
        "/api/actions/ACT-TEST-001/verification",
        json={"evidence": "A separate walk-through confirmed the marked zone is visible and unobstructed.", "recorded_by": "Test verifier"},
    )
    assert verification.status_code == 200
    assert verification.json()["status"] == "verified"

    actions = client.get("/api/actions")
    assert actions.status_code == 200
    record = next(x for x in actions.json() if x["action_id"] == "ACT-TEST-001")
    assert record["status"] == "verified"
    assert [x["event_type"] for x in record["implementation_evidence"]] == ["implemented", "verified"] or {
        x["event_type"] for x in record["implementation_evidence"]
    } == {"implemented", "verified"}

    outcome = client.post(
        "/api/actions/ACT-TEST-001/outcome",
        json={"outcome": "A follow-up walk-through one week later found the markings still visible.", "effectiveness": "effective"},
    )
    assert outcome.status_code == 200
    assert outcome.json()["status"] == "verified"

    analytics = client.get("/api/analytics")
    assert analytics.status_code == 200
    assert analytics.json()["total_incidents"] == 1
    assert analytics.json()["actions_by_status"]["verified"] == 1


def test_duplicate_incident_and_unknown_action_link_are_rejected(client):
    payload = {
        "incident_id": "INC-TEST-002",
        "location": "Demo Zone B",
        "equipment": "Forklift TEST-02",
        "shift": "Night",
        "category": "Near-Miss",
        "condition": "Low visibility",
        "description": "Synthetic duplicate validation record.",
        "severity": "Low",
    }
    assert client.post("/api/incidents", json=payload).status_code == 200
    assert client.post("/api/incidents", json=payload).status_code == 409

    missing_parent = client.post(
        "/api/actions",
        json={"action_id": "ACT-ORPHAN", "incident_id": "INC-MISSING", "action": "Test action"},
    )
    assert missing_parent.status_code == 404


def test_investigation_returns_separate_empty_memory_and_database_counts(client):
    payload = {
        "incident_id": "INC-TEST-003",
        "location": "Demo Zone C",
        "equipment": "Forklift TEST-03",
        "shift": "Evening",
        "category": "Near-Miss",
        "condition": "Restricted view",
        "description": "Synthetic record for investigation response test.",
        "severity": "High",
    }
    client.post("/api/incidents", json=payload)
    response = client.post(
        "/api/investigate",
        json={"question": "Summarize near-miss history in the demo warehouse."},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["local_incident_count"] == 1
    assert body["unique_incident_ids"] == ["INC-TEST-003"]
    assert body["memory_results"] == []
