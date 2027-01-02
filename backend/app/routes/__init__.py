"""API route aggregation.

Each feature exposes its own `APIRouter` under this package. New feature
routers are imported and included on `api_router`, then registered once in
`app.main`.
"""

from fastapi import APIRouter

from app.services.leetcode import router as leetcode_router
from app.routes.chat import router as chat_router
from app.routes.health import router as health_router
from app.routes.recruiter import router as recruiter_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(chat_router)
api_router.include_router(recruiter_router)

api_router.include_router(leetcode_router)
