import os
import sys
import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = os.path.dirname(os.path.dirname(__file__))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from app.main import app as fastapi_app
from app.services.ai_service import ai_service as ai_service_instance


@pytest.fixture()
def client():
    return TestClient(fastapi_app)


def test_ai_suggest_invalid_action(client: TestClient):
    # Pydantic validation will fail first with 422
    payload = {"text": "Hello", "action": "unknown_action"}
    resp = client.post("/api/ai/suggest", json=payload)
    assert resp.status_code in (400, 422)


def test_ai_suggest_change_tone_requires_tone(client: TestClient):
    payload = {"text": "Hello", "action": "change_tone"}
    resp = client.post("/api/ai/suggest", json=payload)
    assert resp.status_code == 400


def test_ai_analyze_empty_content(client: TestClient):
    # Pydantic min_length validation returns 422
    payload = {"content": ""}
    resp = client.post("/api/ai/analyze", json=payload)
    assert resp.status_code == 422


def test_ai_suggest_valid_action_smoke(client: TestClient, monkeypatch):
    # Mock AI service to avoid external calls
    # Patch the singleton instance method to avoid real LLM calls

    async def fake_suggest(**kwargs):
        return {
            "suggestion": "Improved text",
            "original_text": kwargs.get("text", ""),
            "action": kwargs.get("action", "improve_writing"),
            "token_count": 5,
            "metadata": {
                "prompt_tokens": 10,
                "completion_tokens": 5,
                "estimated_cost": 0.0001,
                "model": "test-model",
                "context_used": False,
            },
        }

    monkeypatch.setattr(ai_service_instance, "suggest", fake_suggest)

    payload = {"text": "Hello", "action": "improve_writing"}
    resp = client.post("/api/ai/suggest", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["suggestion"] == "Improved text"
    assert data["action"] == "improve_writing"


