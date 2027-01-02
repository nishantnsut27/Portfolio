"""Read one public profile. One in-flight refresh and a short shared cache."""
import asyncio
import json
import time
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, HTTPException, Response

router = APIRouter()
_QUERY = """query Profile($user: String!, $from: Int!, $to: Int!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: $user) {
    submitStats { acSubmissionNum { difficulty count } }
    profile { ranking }
    before: userCalendar(year: $from) { submissionCalendar }
    after: userCalendar(year: $to) { submissionCalendar }
  }
  userContestRanking(username: $user) { attendedContestsCount rating globalRanking totalParticipants topPercentage }
  userContestRankingHistory(username: $user) { attended rating ranking contest { title startTime } }
}"""
_lock = asyncio.Lock()
_snapshot = None
_next_check = 0.0
_stale = False


def _count(value):
    if type(value) is not int or value < 0:
        raise ValueError("Invalid LeetCode count")
    return value


def parse_profile(data, today):
    user = data["matchedUser"]
    ranking = data["userContestRanking"]
    totals = {r["difficulty"]: _count(r["count"]) for r in data["allQuestionsCount"]}
    solved = {r["difficulty"]: _count(r["count"]) for r in user["submitStats"]["acSubmissionNum"]}
    if sum(solved[k] for k in ("Easy", "Medium", "Hard")) != solved["All"]:
        raise ValueError("Inconsistent totals")
    if any(totals[k] < max(1, solved[k]) for k in solved):
        raise ValueError("Invalid question totals")
    calendar = {**json.loads(user["before"]["submissionCalendar"]),
                **json.loads(user["after"]["submissionCalendar"])}
    first = today.replace(year=today.year-1, day=1) + timedelta(days=today.day)
    days = [_count(calendar.get(str(int(first.timestamp()) + i*86400), 0))
            for i in range((today-first).days+1)]
    contests = [
        dict(time=_count(r["contest"]["startTime"]), title=str(r["contest"]["title"]),
             rating=round(r["rating"]), rank=_count(r["ranking"]))
        for r in data["userContestRankingHistory"] if r["attended"] and r["ranking"] > 0
    ]
    if not contests or not any(days) or any(c["rating"] < 0 or c["rating"] > 10000 for c in contests):
        raise ValueError("Missing profile history")
    return dict(updated=today.date().isoformat(), rank=_count(user["profile"]["ranking"]),
                solved={k.lower(): dict(solved=solved[k], total=totals[k])
                        for k in ("All", "Easy", "Medium", "Hard")},
                contest=dict(rating=round(ranking["rating"]), ranking=_count(ranking["globalRanking"]),
                             participants=_count(ranking["totalParticipants"]),
                             attended=_count(ranking["attendedContestsCount"]),
                             top=float(ranking["topPercentage"])),
                contests=contests, days=days)


async def _fetch():
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    variables = {"user":"yournishantraj", "from":today.year-1, "to":today.year}
    async with httpx.AsyncClient(timeout=12) as client:
        result = await client.post("https://leetcode.com/graphql",
            headers={"Referer":"https://leetcode.com/u/yourNishantRaj/"},
            json={"query":_QUERY, "variables":variables})
        result.raise_for_status()
        payload = result.json()
        if payload.get("errors"):
            raise ValueError("Incomplete query")
        return parse_profile(payload["data"], today)


def latest():
    return _snapshot


@router.get("/api/leetcode")
async def leetcode(response: Response):
    global _snapshot, _next_check, _stale
    response.headers["Cache-Control"] = "no-store"
    async with _lock:
        if time.monotonic() >= _next_check:
            try:
                _snapshot = await asyncio.wait_for(_fetch(), timeout=15)
                _stale = False
            except (httpx.HTTPError, ValueError, TypeError, KeyError, TimeoutError, OverflowError):
                _stale = True
            _next_check = time.monotonic() + (60 if _stale else 300)
    if not _snapshot:
        raise HTTPException(503, "LeetCode unavailable. Keep the saved results.")
    return {"stats": _snapshot, "stale": _stale}
