"""Dependency injection providers.

FastAPI dependencies (cached settings, future service instances) are defined
here and consumed via `Depends(...)` in route handlers.
"""

from app.dependencies.ai import get_ai_service
from app.dependencies.candidate import get_candidate_service
from app.dependencies.memory import get_memory_service

__all__ = ["get_ai_service", "get_candidate_service", "get_memory_service"]
