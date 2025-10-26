import os
import sys
import asyncio
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch


# Ensure required env vars exist in test env
os.environ.setdefault("OPENAI_API_KEY", "test-key")
# Disable rate limiting for tests
os.environ.setdefault("DISABLE_RATE_LIMITING", "true")


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session")
def app():
    # Ensure backend/app is importable as package 'app'
    backend_root = os.path.dirname(os.path.dirname(__file__))
    if backend_root not in sys.path:
        sys.path.insert(0, backend_root)
    
    # Mock the rate limiter middleware to disable it during tests
    with patch('app.middleware.rate_limiter.RateLimiterMiddleware'):
        from app.main import app as fastapi_app
        return fastapi_app


@pytest.fixture()
def client(app):
    return TestClient(app)
