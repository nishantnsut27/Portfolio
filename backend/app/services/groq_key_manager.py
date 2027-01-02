"""Groq API key rotation manager.

Centralizes which Groq API key is active and rotates to the next available key
whenever the current one is exhausted (quota/rate-limit failures). The rest of
the application only calls `get_active` / `record_failure`; raw key values
never leave this module and are never logged.
"""

import logging
import threading
from collections.abc import Sequence
from functools import lru_cache

from app.core.config import settings

logger = logging.getLogger(__name__)


class GroqKeyManager:
    """Thread-safe holder of the configured Groq keys with circular rotation.

    Keys are identified by their 0-based position in the configuration order;
    logs report the 1-based index so messages stay human-readable and never
    contain the key values themselves.
    """

    def __init__(self, keys: Sequence[str]) -> None:
        self._keys = [key.strip() for key in keys if key and key.strip()]
        self._available: set[int] = set(range(len(self._keys)))
        self._active_index: int = 0 if self._keys else -1
        self._lock = threading.Lock()

    @property
    def key_count(self) -> int:
        """Number of configured keys, including exhausted ones."""
        return len(self._keys)

    def is_configured(self) -> bool:
        """Whether at least one key was loaded at startup."""
        return bool(self._keys)

    def get_active(self) -> tuple[int, str | None]:
        """Return the active (index, key); index -1 / key None when none."""
        with self._lock:
            if self._active_index < 0:
                return -1, None
            return self._active_index, self._keys[self._active_index]

    def all_exhausted(self) -> bool:
        """Whether every key has been marked exhausted."""
        with self._lock:
            return not self._available

    def record_failure(self, index: int, reason: str) -> None:
        """Mark the key at `index` exhausted and rotate to the next available.

        Rotation is circular and skips already-exhausted keys. Calling this for
        a key that is already exhausted (e.g. a concurrent request that started
        before rotation) is a no-op, so the active key is never double-rotated.
        """
        with self._lock:
            if index < 0 or index >= len(self._keys) or index not in self._available:
                return
            self._available.discard(index)
            if not self._available:
                self._active_index = -1
                logger.info("All Groq API keys exhausted — AI features will return 503")
                return
            next_index = self._next_available(from_index=index)
            self._active_index = next_index
            logger.info(
                "Rotated Groq API key from #%d to #%d due to %s.",
                index + 1,
                next_index + 1,
                reason,
            )

    def _next_available(self, from_index: int) -> int:
        """First available index greater than `from_index`, wrapping around."""
        ordered = sorted(self._available)
        for candidate in ordered:
            if candidate > from_index:
                return candidate
        return ordered[0]


@lru_cache
def get_groq_key_manager() -> GroqKeyManager:
    """Return the process-wide key rotation singleton."""
    return GroqKeyManager(settings.groq_api_keys)
