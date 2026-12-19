import os
from dotenv import load_dotenv

load_dotenv()

HINDSIGHT_API_KEY = os.getenv("HINDSIGHT_API_KEY", "")
HINDSIGHT_BASE_URL = os.getenv("HINDSIGHT_BASE_URL", "https://api.hindsight.ai")
HINDSIGHT_BANK_ID = os.getenv("HINDSIGHT_BANK_ID", "sentinel-warehouse-demo")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./sentinel.db")
