"""Conversation and message models for the memory service."""

from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field

MessageRole = Literal["system", "user", "assistant"]


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ChatMessage(BaseModel):
    """A single stored message within a conversation."""

    role: MessageRole
    content: str
    timestamp: datetime = Field(default_factory=_utcnow)


class Conversation(BaseModel):
    """An ordered history of messages with lifecycle timestamps."""

    conversation_id: str
    messages: list[ChatMessage] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=_utcnow)
    updated_at: datetime = Field(default_factory=_utcnow)
