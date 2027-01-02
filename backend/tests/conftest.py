import pytest
from app.core import guard


@pytest.fixture(autouse=True)
def isolated_quota(monkeypatch):
    monkeypatch.setattr(guard, "_visitors", guard.OrderedDict())
