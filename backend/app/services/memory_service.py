"""Short-term conversation memory.

The `MemoryService` interface keeps the rest of the application decoupled from
the storage backend, so the in-memory implementation can later be replaced by
Redis or a database without touching the API layer. History is capped both in
storage (trimmed) and per request (windowed) to avoid sending unbounded
context to the LLM.
"""

import logging
import threading
import uuid
from abc import ABC, abstractmethod
from datetime import datetime, timezone
from functools import lru_cache

from app.core.config import settings
from app.exceptions.memory_errors import (
    ConversationIDError,
    ConversationNotFoundError,
)
from app.models.conversation import ChatMessage, Conversation
from app.services.jd_context import get_jd_context_service

logger = logging.getLogger(__name__)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class MemoryService(ABC):
    """Storage-agnostic interface for conversation memory."""

    @abstractmethod
    def create_conversation(self) -> Conversation:
        """Create and return a new empty conversation."""

    @abstractmethod
    def get_conversation(self, conversation_id: str) -> Conversation:
        """Return an existing conversation or raise an error."""

    @abstractmethod
    def append_message(self, conversation_id: str, role: str, content: str) -> Conversation:
        """Append a message, trimming history beyond the storage limit."""

    @abstractmethod
    def get_recent_messages(
        self, conversation_id: str, window: int | None = None
    ) -> list[ChatMessage]:
        """Return the most recent messages, at most `window` of them."""

    @abstractmethod
    def pop_messages(self, conversation_id: str, count: int) -> None:
        """Remove the last `count` messages from a conversation."""

    @abstractmethod
    def clear_conversation(self, conversation_id: str) -> None:
        """Remove all messages from a conversation."""

    @abstractmethod
    def delete_conversation(self, conversation_id: str) -> None:
        """Delete a conversation entirely."""

    @abstractmethod
    def generate_conversation_id(self) -> str:
        """Generate a new unique conversation id."""


class InMemoryMemoryService(MemoryService):
    """Thread-safe conversation memory backed by a process-local dict."""

    def __init__(
        self,
        *,
        max_messages: int = settings.memory_max_messages,
        window: int = settings.memory_window,
    ) -> None:
        self._max_messages = max_messages
        self._window = window
        self._conversations: dict[str, Conversation] = {}
        self._lock = threading.Lock()

    def _expire(self) -> None:
        # Called under the memory lock. Bound server memory even if tabs vanish.
        now = _utcnow()
        stale = [key for key, conv in self._conversations.items()
                 if (now - conv.updated_at).total_seconds() >= 1800]
        for key in stale:
            self._conversations.pop(key)
            get_jd_context_service().delete(key)

    def create_conversation(self) -> Conversation:
        conversation = Conversation(conversation_id=self.generate_conversation_id())
        with self._lock:
            self._expire()
            if len(self._conversations) >= 250:
                oldest = min(self._conversations, key=lambda k: self._conversations[k].updated_at)
                self._conversations.pop(oldest)
                get_jd_context_service().delete(oldest)
            self._conversations[conversation.conversation_id] = conversation
        logger.info("Created conversation %s", conversation.conversation_id)
        return conversation

    def get_conversation(self, conversation_id: str) -> Conversation:
        self._validate_id(conversation_id)
        with self._lock:
            self._expire()
            conversation = self._conversations.get(conversation_id)
        if conversation is None:
            raise ConversationNotFoundError(f"Conversation '{conversation_id}' not found")
        return conversation

    def append_message(self, conversation_id: str, role: str, content: str) -> Conversation:
        self._validate_id(conversation_id)
        message = ChatMessage(role=role, content=content)
        with self._lock:
            self._expire()
            conversation = self._conversations.get(conversation_id)
            if conversation is None:
                raise ConversationNotFoundError(f"Conversation '{conversation_id}' not found")
            conversation.messages.append(message)
            conversation.updated_at = _utcnow()
            self._trim(conversation)
        return conversation

    def get_recent_messages(
        self, conversation_id: str, window: int | None = None
    ) -> list[ChatMessage]:
        conversation = self.get_conversation(conversation_id)
        limit = window if window is not None else self._window
        if limit <= 0:
            return []
        return conversation.messages[-limit:]

    def pop_messages(self, conversation_id: str, count: int) -> None:
        self._validate_id(conversation_id)
        if count <= 0:
            return
        with self._lock:
            self._expire()
            conversation = self._conversations.get(conversation_id)
            if conversation is None:
                raise ConversationNotFoundError(f"Conversation '{conversation_id}' not found")
            if conversation.messages:
                del conversation.messages[-count:]
                conversation.updated_at = _utcnow()

    def clear_conversation(self, conversation_id: str) -> None:
        self._validate_id(conversation_id)
        with self._lock:
            self._expire()
            conversation = self._conversations.get(conversation_id)
            if conversation is None:
                raise ConversationNotFoundError(f"Conversation '{conversation_id}' not found")
            conversation.messages.clear()
            conversation.updated_at = _utcnow()

    def delete_conversation(self, conversation_id: str) -> None:
        self._validate_id(conversation_id)
        with self._lock:
            if conversation_id not in self._conversations:
                raise ConversationNotFoundError(f"Conversation '{conversation_id}' not found")
            del self._conversations[conversation_id]
        logger.info("Deleted conversation %s", conversation_id)

    def generate_conversation_id(self) -> str:
        return uuid.uuid4().hex

    def _validate_id(self, conversation_id: str) -> None:
        if not conversation_id or not conversation_id.strip():
            raise ConversationIDError("conversation_id must not be empty")

    def _trim(self, conversation: Conversation) -> None:
        if len(conversation.messages) > self._max_messages:
            logger.info(
                "Trimming conversation %s (messages=%d -> %d)",
                conversation.conversation_id,
                len(conversation.messages),
                self._max_messages,
            )
            conversation.messages = conversation.messages[-self._max_messages :]


@lru_cache
def get_memory_service() -> MemoryService:
    """Return the process-wide in-memory memory service singleton."""
    return InMemoryMemoryService()
