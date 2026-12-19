
import asyncio
from app.hindsight_service import get_client, HINDSIGHT_BANK_ID

async def main():
    client = get_client()

    try:
        result = await client.adelete_documents(
            bank_id=HINDSIGHT_BANK_ID,
            document_ids=[
                "c72e0119-047f-442f-979f-595519081dc8",
                "dbb68698-2d21-4ab3-8101-0513700c3bb6",
            ],
            dry_run=True,
        )

        print(result)
    finally:
        await client.aclose()

asyncio.run(main())
