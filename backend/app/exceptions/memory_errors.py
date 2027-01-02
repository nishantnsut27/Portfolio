"""Conversation memory exception hierarchy.

Typed errors raised by the memory service so callers can distinguish a bad
conversation id from a conversation that simply does not exist yet.
"""


class MemoryStoreError(Exception):
    """Base class for conversation memory errors."""


class ConversationIDError(MemoryStoreError):
    """The provided conversation id is malformed or empty."""


class ConversationNotFoundError(MemoryStoreError):
    """No conversation exists for the given id."""
