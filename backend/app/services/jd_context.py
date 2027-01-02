"""Per-conversation job description context.

When a recruiter uploads a JD, the structured analysis is stored against the
conversation id so that follow-up questions in the same conversation can be
answered with the JD in scope. The interface keeps the rest of the app
decoupled from the storage backend (Redis/database later) and reuses the same
in-memory strategy as conversation memory.
"""

import logging
import threading
from abc import ABC, abstractmethod
from functools import lru_cache

logger = logging.getLogger(__name__)


class JdContextService(ABC):
    """Storage-agnostic interface for per-conversation JD context."""

    @abstractmethod
    def set(self, conversation_id: str, context: str) -> None:
        """Store the JD context for a conversation, replacing any prior one."""

    @abstractmethod
    def get(self, conversation_id: str) -> str | None:
        """Return the JD context for a conversation, or None if none exists."""

    @abstractmethod
    def delete(self, conversation_id: str) -> None:
        """Remove the JD context for a conversation, if any."""


class InMemoryJdContextService(JdContextService):
    """Thread-safe JD context backed by a process-local dict."""

    def __init__(self) -> None:
        self._contexts: dict[str, str] = {}
        self._lock = threading.Lock()

    def set(self, conversation_id: str, context: str) -> None:
        with self._lock:
            self._contexts[conversation_id] = context
        logger.info("Stored JD context for conversation %s", conversation_id)

    def get(self, conversation_id: str) -> str | None:
        with self._lock:
            return self._contexts.get(conversation_id)

    def delete(self, conversation_id: str) -> None:
        with self._lock:
            self._contexts.pop(conversation_id, None)


@lru_cache
def get_jd_context_service() -> JdContextService:
    """Return the process-wide JD context service singleton."""
    return InMemoryJdContextService()
