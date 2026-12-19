import asyncio
from app.hindsight_service import get_client, HINDSIGHT_BANK_ID

async def main():
    client = get_client()

    try:
        response = await client.arecall(
            bank_id=HINDSIGHT_BANK_ID,
            query="SENTINEL forklift near-miss Warehouse B Zone 2 Zone 3 warning sign corrective action implementation effectiveness",
            max_tokens=8000,
            budget="high",
            rerank={"dedup": True},
        )

        for i, item in enumerate(response.results, 1):
            print(f"\n--- MEMORY {i} ---")
            print("Memory ID:", item.id)
            print("Document ID:", item.document_id)
            print("Type:", item.type)
            print("Text:", item.text)
            print("Tags:", item.tags)
            print("Metadata:", item.metadata)
    finally:
        await client.aclose()

asyncio.run(main())
