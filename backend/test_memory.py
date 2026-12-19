import os
from dotenv import load_dotenv
from hindsight_client import Hindsight

load_dotenv()

client = Hindsight(
    base_url=os.getenv("HINDSIGHT_BASE_URL", "https://api.hindsight.ai"),
    api_key=os.environ["HINDSIGHT_API_KEY"]
)
bank_id = os.getenv("HINDSIGHT_BANK_ID", "sentinel-warehouse-demo")

try:
    print("Creating bank (if it already exists, use the existing bank and continue)...")
    try:
        bank = client.create_bank(
            bank_id=bank_id,
            name="SENTINEL Warehouse Near-Miss Intelligence",
            background=(
                "Advisory warehouse safety memory. Track incident facts, equipment, "
                "locations, corrective actions and follow-up outcomes. Never invent evidence."
            )
        )
        print("Bank ready:", getattr(bank, "bank_id", bank_id))
    except Exception as exc:
        print("Bank creation returned:", exc)
        print("If this bank already exists, continue with the same bank ID.")

    print("\n1) Retaining a test incident...")
    client.retain(
        bank_id=bank_id,
        content=(
            "Incident ID: SENTINEL-TEST-001. Warehouse B Zone 3. Forklift F-07. "
            "Evening shift. A pedestrian near-miss occurred because storage racks "
            "obstructed visibility. A warning sign was installed. A later follow-up "
            "reported another similar near-miss after the sign was installed."
        )
    )
    print("Retain request completed.")

    print("\n2) Recalling with different wording...")
    recalled = client.recall(
        bank_id=bank_id,
        query="What previous warehouse events involved a forklift and poor sight lines?"
    )
    for item in recalled.results:
        print("-", item.text)

    print("\n3) Reflecting over the remembered event...")
    response = client.reflect(
        bank_id=bank_id,
        query=(
            "What happened in the historical forklift pedestrian near-miss, "
            "what action was taken, and what did the follow-up report?"
        ),
        context=(
            "SENTINEL memory connectivity test. Only report details supported by memories. "
            "Do not infer that the warning sign caused or prevented an incident."
        )
    )
    print(response.text)
finally:
    client.close()
