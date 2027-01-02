"""FastAPI dependency providers for the AI service layer."""

from app.services import get_ai_provider
from app.services.base import AIProvider


def get_ai_service() -> AIProvider:
    """Expose the configured AI provider to route handlers via Depends()."""
    return get_ai_provider()
