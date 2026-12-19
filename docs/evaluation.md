# SENTINEL evaluation protocol

## Purpose
Measure whether SENTINEL retrieves relevant historical context and keeps claims grounded in the local incident/action records. This is a prototype evaluation, not a certification of safety performance.

## Test data
Use a separate demo bank and synthetic incident IDs. Do not mix evaluation-only examples with operational records or the existing `sentinel-warehouse-demo` Hindsight bank. Never run old test scripts that retain fictional installation claims into the primary bank.

## Fixed query set
Create the following synthetic records in a dedicated evaluation database/bank, then run each question with a known expected incident ID:

| ID | Synthetic incident facts | Expected query |
|---|---|---|
| Q01 | INC-EVAL-001, Forklift E-01, Zone A, obstructed visibility | Which incidents involved forklift E-01? |
| Q02 | INC-EVAL-002, Forklift E-02, Zone B, pedestrian near-miss | Have pedestrians had near-misses in Zone B? |
| Q03 | INC-EVAL-003, pallet jack, Zone C, blocked aisle | Find reports involving blocked aisles. |
| Q04 | INC-EVAL-004, Forklift E-01, Zone D, low lighting | Are there multiple hazards associated with E-01? |
| Q05 | INC-EVAL-005, Forklift E-03, Zone A, obstructed visibility | Compare Zone A visibility reports. |
| Q06 | INC-EVAL-006, hand truck, Zone E, unstable load | Find unstable-load reports. |
| Q07 | INC-EVAL-007, Forklift E-02, Zone B, restricted sightline | Compare with the Zone B pedestrian report. |
| Q08 | INC-EVAL-008, conveyor C-01, Zone F, unguarded pinch point | Find conveyor-related near-misses. |
| Q09 | INC-EVAL-009, Forklift E-01, Zone A, pedestrian near-miss | Which distinct incidents involve E-01 in Zone A? |
| Q10 | INC-EVAL-010, forklift E-04, Zone G, poor floor condition | Find reports involving floor conditions. |

These are test fixtures, not facts about the real warehouse.

## Metrics
1. **Recall hit rate** = number of expected incident IDs present in retrieved results / total expected incident IDs.
2. **Incident identity accuracy** = correctly preserved unique IDs / all incident IDs stated in the answer.
3. **Evidence grounding** = factual answer claims directly supported by a cited local record or a returned memory source.
4. **Conflict handling** = number of seeded contradictory claims correctly labelled and disclosed / total seeded conflicts.
5. **Action-state correctness** = proposed, implemented, verified, and effectiveness states correctly distinguished / all action-state checks.

Record the raw query, expected IDs, returned IDs, answer, evidence references, and pass/fail decision. Do not report a percentage until the full test set has been run and independently checked.

## Baselines
Run the same query set with memory disabled and enabled. Compare retrieval and grounding separately. Do not attribute improvement to Hindsight unless the measured results support it.

## Release gate
- All automated API workflow tests pass.
- No duplicate incident IDs accepted.
- Verification cannot be recorded before implementation evidence.
- Historical memory claims do not override SQLite incident/action state.
- No unsupported claims about installation, causation, prevention, or effectiveness.
- Demo uses synthetic records and clearly labels them.
