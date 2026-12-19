
from functools import lru_cache

from hindsight_client import Hindsight

from .config import (
    HINDSIGHT_API_KEY,
    HINDSIGHT_BASE_URL,
    HINDSIGHT_BANK_ID,
)


class HindsightNotConfigured(RuntimeError):
    pass


@lru_cache(maxsize=1)
def get_client():
    if not HINDSIGHT_API_KEY:
        raise HindsightNotConfigured(
            "HINDSIGHT_API_KEY is missing. Add it to backend/.env and restart."
        )

    return Hindsight(
        base_url=HINDSIGHT_BASE_URL,
        api_key=HINDSIGHT_API_KEY,
    )


async def create_bank():
    client = get_client()

    return await client.acreate_bank(
        bank_id=HINDSIGHT_BANK_ID,
        name="SENTINEL Warehouse Near-Miss Intelligence",
        background=(
            "You are SENTINEL, an advisory industrial near-miss learning agent. "
            "Remember incident facts, equipment, locations, conditions, corrective "
            "actions and follow-up outcomes. Distinguish evidence from hypotheses. "
            "Never invent incidents or claim an intervention worked without "
            "supporting follow-up evidence."
        ),
    )


async def retain_incident(incident):
    content = (
        f"Incident ID: {incident.id}\n"
        f"Location: {incident.location}\n"
        f"Equipment: {incident.equipment}\n"
        f"Shift: {incident.shift}\n"
        f"Category: {incident.category}\n"
        f"Condition: {incident.condition}\n"
        f"Severity: {incident.severity}\n"
        f"Description: {incident.description}\n"
        "Record type: reported near-miss. Treat this as a reported event, "
        "not independently verified fact."
    )

    return await get_client().aretain(
        bank_id=HINDSIGHT_BANK_ID,
        content=content,
    )



async def retain_action(action, incident):
    status = str(action.status).lower()

    content = (
        f"Corrective action ID: {action.id}\n"
        f"Related incident ID: {incident.id}\n"
        f"Action description: {action.action}\n"
        f"Recorded status: {status}\n"
        "Implementation status: unverified unless explicit "
        "implementation evidence is provided.\n"
        "Effectiveness status: unknown unless supported by "
        "documented follow-up evidence.\n"
        "Record type: corrective action.\n"
        "Important: Recording or proposing an action does not "
        "mean that the action was physically implemented."
    )

    return await get_client().aretain(
        bank_id=HINDSIGHT_BANK_ID,
        content=content,
    )


async def retain_outcome(action, incident):
    content = (
        f"Follow-up for corrective action {action.id}, "
        f"related incident {incident.id}.\n"
        f"Action: {action.action}\n"
        f"Outcome evidence: {action.outcome}\n"
        f"Effectiveness assessment: {action.effectiveness}.\n"
        "Do not generalize beyond the evidence in this follow-up."
    )

    return await get_client().aretain(
        bank_id=HINDSIGHT_BANK_ID,
        content=content,
    )


async def recall(query):
    result = await get_client().arecall(
        bank_id=HINDSIGHT_BANK_ID,
        query=query,
        budget="high",
        max_tokens=8000,
        rerank={
            "dedup": True,
            "prune": True,
        },
        prefer_observations=True,
    )

    return [
        {
            "id": item.id,
            "document_id": item.document_id,
            "text": item.text,
            "type": item.type or "unknown",
            "context": item.context,
            "occurred_start": item.occurred_start,
            "occurred_end": item.occurred_end,
            "mentioned_at": item.mentioned_at,
            "metadata": item.metadata,
            "tags": item.tags or [],
        }
        for item in result.results
    ]


async def reflect(query, context=None):
    response = await get_client().areflect(
        bank_id=HINDSIGHT_BANK_ID,
        query=query,
        context=context or (
            "SENTINEL warehouse near-miss investigation. "
            "Use only available evidence."
        ),
    )

    return response.text


async def close_client():
    if get_client.cache_info().currsize:
        await get_client().aclose()
        get_client.cache_clear()
