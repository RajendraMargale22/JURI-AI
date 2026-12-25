"""Exercise the bundled classifier without a model registry or training packages."""
import json
import pytest
from jury_v2 import inference


def test_expert_screening():
    text = 'We reserve the right to terminate your account at any time for any reason without notice.'
    row = inference.predict([('4', text)])[0]
    assert row['ml_risk_level'] == 'medium'
    assert row['evidence'] == text
    assert row['unfair_score'] > 0.29
    assert inference.predict([('5', 'Please contact our support team for assistance.')])[0]['evidence'] == ''


def test_bundled_evaluation():
    metrics = json.loads((inference.MODEL/'unfair.json').read_text())
    assert metrics['train'] == 5415 and metrics['test'] == 1557
    assert metrics['report']['flagged']['support'] == 167
    assert inference.load_models()[2] == metrics['threshold']


def test_missing_artifact_fails_at_startup(monkeypatch, tmp_path):
    inference.load_models.cache_clear()
    monkeypatch.setattr(inference, 'MODEL', tmp_path)
    with pytest.raises(FileNotFoundError):
        inference.load_models()
