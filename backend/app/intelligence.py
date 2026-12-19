import re

def classify_memories(memories, incidents, actions, evidence_by_action):
    incident_map = {x.id: x for x in incidents}
    action_map = {x.id: x for x in actions}
    output = []
    for memory in memories:
        body = str(memory.get("text") or "")
        low = body.lower()
        ids = sorted(set(re.findall(r"\bINC-[A-Za-z0-9_-]+\b", body, re.I)))
        aids = sorted(set(re.findall(r"\bACT-[A-Za-z0-9_-]+\b", body, re.I)))
        linked = [incident_map[x] for x in ids if x in incident_map]
        linked_actions = [action_map[x] for x in aids if x in action_map]
        label, reasons = "unverified", []
        if len(ids) > 1:
            label = "conflicting"
            reasons.append("Multiple incident IDs appear in one memory; records may have been blended.")
        installed = bool(re.search(r"\b(installed|implemented|deployed|put up)\b", low))
        if installed and "warning sign" in low:
            match = any("warning sign" in a.action.lower() for a in linked_actions)
            evidence = any(
                any(e.event_type in {"implemented", "verified"} for e in evidence_by_action.get(a.id, []))
                for a in linked_actions
            )
            if not match or not evidence:
                label = "conflicting"
                reasons.append("Memory claims a warning sign was implemented, but matching local evidence is absent.")
        if label == "unverified" and len(linked) == 1:
            inc = linked[0]
            hits = sum(bool(v and str(v).lower() in low) for v in (inc.location, inc.equipment, inc.category))
            if hits >= 2:
                label = "partially_supported"
                reasons.append("Incident identity fields partially match one SQLite record; narrative claims remain unverified.")
        if not reasons:
            reasons.append("No sufficient matching local evidence was found.")
        output.append({**memory, "reliability": label, "reliability_reasons": reasons,
                       "linked_incident_ids": [x.id for x in linked],
                       "linked_action_ids": [x.id for x in linked_actions]})
    return output
