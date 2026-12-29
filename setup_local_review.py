"""Pair the local Node API and contract reviewer without printing their service key."""
from pathlib import Path
from secrets import token_hex

from dotenv import dotenv_values, set_key


def configure(root: Path) -> None:
    api_file = root / "jury-ai-app/backend/.env"
    review_file = root / "contract-review-backend/.env"
    api = dotenv_values(api_file, interpolate=False)
    review = dotenv_values(review_file, interpolate=False)
    if api.get("NODE_ENV") != "development" or review.get("APP_ENV") == "production":
        raise SystemExit("Local pairing requires a development backend .env file.")
    if api.get("CONTRACT_REVIEW_URL") not in (
        None, "", "http://localhost:8001", "http://127.0.0.1:8001"
    ):
        raise SystemExit("A custom review URL is configured. Configure its service key separately.")

    key = (api.get("CONTRACT_REVIEW_API_KEY") or "").strip()
    allowed = (review.get("CONTRACT_REVIEW_API_KEYS") or "").strip()
    if allowed and (not key or key not in [item.strip() for item in allowed.split(",")]):
        raise SystemExit("Existing review keys do not match. No keys were changed.")
    if not key:
        key = token_hex(32)
        set_key(str(api_file), "CONTRACT_REVIEW_API_KEY", key)
    if not allowed:
        set_key(str(review_file), "CONTRACT_REVIEW_API_KEYS", key)
    print("Local review configuration ready. Restart both backends if already running.")


if __name__ == "__main__":
    configure(Path(__file__).resolve().parent)
