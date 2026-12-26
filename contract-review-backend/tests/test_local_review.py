from pathlib import Path

import pytest
from dotenv import dotenv_values

from middlewares import security


def test_pairing_survives_separate_restarts(tmp_path, monkeypatch, capsys):
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[2]))
    from setup_local_review import configure

    api = tmp_path / "jury-ai-app/backend/.env"
    review = tmp_path / "contract-review-backend/.env"
    api.parent.mkdir(parents=True)
    review.parent.mkdir()
    api.write_text("NODE_ENV=development\nPORT=5000\nCONTRACT_REVIEW_API_KEY=\n")
    configure(tmp_path)
    key = dotenv_values(api)["CONTRACT_REVIEW_API_KEY"]
    assert key and len(key) == 64
    assert dotenv_values(api)["PORT"] == "5000"
    configure(tmp_path)
    assert key not in capsys.readouterr().out
    assert dotenv_values(api)["CONTRACT_REVIEW_API_KEY"] == key
    monkeypatch.setattr(security, "__file__", str(review.parent / "middlewares/security.py"))
    monkeypatch.delenv("CONTRACT_REVIEW_API_KEYS", raising=False)
    monkeypatch.delenv("APP_ENV", raising=False)
    assert security._load_api_keys() == {key}
    monkeypatch.setenv("APP_ENV", "production")
    assert security._load_api_keys() == set()
    monkeypatch.setenv("CONTRACT_REVIEW_API_KEYS", "explicit")
    assert security._load_api_keys() == {"explicit"}

    review.write_text("CONTRACT_REVIEW_API_KEYS=different\n")
    with pytest.raises(SystemExit, match="do not match"):
        configure(tmp_path)
    assert dotenv_values(review)["CONTRACT_REVIEW_API_KEYS"] == "different"
    assert dotenv_values(api)["CONTRACT_REVIEW_API_KEY"] == key
