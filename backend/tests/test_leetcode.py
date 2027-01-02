import asyncio
import httpx

from app.main import app
from app.services import leetcode


def test_refresh_and_stale_cache(monkeypatch):
    calls = []
    async def fake_fetch():
        calls.append(1)
        if len(calls) > 1:
            raise ValueError("bad upstream response")
        return {"updated": "2027-01-02"}

    monkeypatch.setattr(leetcode, "_snapshot", None)
    monkeypatch.setattr(leetcode, "_next_check", 0)
    monkeypatch.setattr(leetcode, "_stale", False)
    monkeypatch.setattr(leetcode, "_lock", asyncio.Lock())
    monkeypatch.setattr(leetcode, "_fetch", fake_fetch)

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as c:
            first, second = await asyncio.gather(c.get("/api/leetcode"), c.get("/api/leetcode"))
            assert first.json() == second.json() and len(calls) == 1
            monkeypatch.setattr(leetcode, "_next_check", 0)
            cached = (await c.get("/api/leetcode")).json()
            assert cached["stale"] and cached["stats"] == first.json()["stats"]
            assert (await c.get("/api/chat/quota")).json()["remaining"] == 4
    asyncio.run(run())
