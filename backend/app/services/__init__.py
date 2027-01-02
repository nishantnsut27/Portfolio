"""Business logic layer.

Services contain the application's business rules and orchestrate models,
schemas, and external APIs. Routes stay thin and delegate here.

The `get_ai_provider` factory is the single registration point for the AI
provider implementation — swap Groq here and the rest of the app is unaware.
API key rotation is owned by `groq_key_manager` and reused by the provider.
"""

from functools import lru_cache

from app.services.base import AIProvider
from app.services.groq_service import GroqService


@lru_cache
def get_ai_provider() -> AIProvider:
    """Return the configured AI provider singleton (lazy, cached)."""
    return GroqService.from_settings()
