"""FastAPI dependency providers for conversation memory."""

from app.services.memory_service import (
    get_memory_service as get_memory_service_factory,
)
from app.services.memory_service import MemoryService


def get_memory_service() -> MemoryService:
    """Expose the process-wide memory service to route handlers."""
    return get_memory_service_factory()
