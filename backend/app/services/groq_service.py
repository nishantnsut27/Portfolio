"""Groq-backed AI provider.

Thin, provider-specific adapter implementing the `AIProvider` protocol. It
wraps the Groq Python SDK, translates SDK failures into the application's
typed exceptions, and logs structured diagnostics. No business logic lives
here.

API key rotation is delegated to `GroqKeyManager`: the service requests the
currently active key, and on quota/rate-limit failures it reports the failed
key back to the manager (which rotates). Every other failure is surfaced as a
typed error without rotating.
"""

import logging
import re
from collections.abc import AsyncIterator

import groq

from app.core.config import settings
from app.exceptions.ai_errors import (
    AIAllKeysExhaustedError,
    AIAuthenticationError,
    AINetworkError,
    AIProviderNotConfiguredError,
    AIServiceError,
    AISessionExpiredError,
    AITimeoutError,
    AIUnexpectedError,
    ALL_KEYS_EXHAUSTED_MESSAGE,
    SESSION_EXPIRED_MESSAGE,
)
from app.services.base import AIProvider, AIMessage
from app.services.groq_key_manager import GroqKeyManager, get_groq_key_manager

logger = logging.getLogger(__name__)

# Explicit provider-side quota/usage language that must trigger rotation even
# when it arrives under a status code other than 429.
_QUOTA_PATTERN = re.compile(
    r"quota|rate\s?limit|token\s?limit|tokens?\s+per\s+(minute|day)|usage\s+limit",
    re.IGNORECASE,
)


class GroqService(AIProvider):
    """Reusable Groq client wrapper used by the whole application."""

    name = "groq"

    def __init__(
        self,
        *,
        key_manager: GroqKeyManager,
        model: str,
        timeout: float = 30.0,
        max_retries: int = 2,
    ) -> None:
        self._key_manager = key_manager
        self._model = model
        self._timeout = timeout
        self._max_retries = max_retries
        self._clients: dict[int, groq.AsyncGroq] = {}

        if key_manager.is_configured():
            logger.info(
                "Groq provider initialized (model=%s keys=%d)",
                self._model,
                key_manager.key_count,
            )
        else:
            logger.warning("Groq provider disabled: no API key configured")

    @classmethod
    def from_settings(cls) -> "GroqService":
        """Build a service instance from the application settings."""
        return cls(
            key_manager=get_groq_key_manager(),
            model=settings.groq_model,
            timeout=settings.groq_request_timeout,
            max_retries=settings.groq_max_retries,
        )

    def is_configured(self) -> bool:
        return self._key_manager.is_configured()

    async def check_connection(self) -> None:
        """Authenticate against Groq with a cheap models.list() call."""
        client, index = self._require_client()
        try:
            await client.models.list()
        except Exception as exc:
            raise self._translate_error(exc, operation="connection check", key_index=index) from exc
        logger.info("Groq connection verified")

    async def generate_chat(
        self,
        messages: list[AIMessage],
        *,
        temperature: float = 0.7,
        max_tokens: int | None = None,
    ) -> str:
        """Return a single non-streaming chat completion."""
        client, index = self._require_client()
        kwargs: dict[str, object] = {
            "model": self._model,
            "messages": messages,
            "temperature": temperature,
        }
        if self._model.startswith("openai/gpt-oss-"):
            kwargs.update(reasoning_effort="low", include_reasoning=False)
        if max_tokens is not None:
            kwargs["max_tokens"] = max_tokens

        try:
            completion = await client.chat.completions.create(**kwargs)
        except Exception as exc:
            raise self._translate_error(exc, operation="chat completion", key_index=index) from exc

        content = completion.choices[0].message.content
        if not content:
            raise AIUnexpectedError("The AI provider returned an empty completion")
        return content

    async def stream_chat(
        self,
        messages: list[AIMessage],
        *,
        temperature: float = 0.7,
        max_tokens: int | None = None,
    ) -> AsyncIterator[str]:
        """Yield content chunks from a streaming chat completion."""
        client, index = self._require_client()
        kwargs: dict[str, object] = {
            "model": self._model,
            "messages": messages,
            "temperature": temperature,
            "stream": True,
        }
        if self._model.startswith("openai/gpt-oss-"):
            kwargs.update(reasoning_effort="low", include_reasoning=False)
        if max_tokens is not None:
            kwargs["max_tokens"] = max_tokens

        try:
            stream = await client.chat.completions.create(**kwargs)
        except Exception as exc:
            raise self._translate_error(exc, operation="streaming chat completion", key_index=index) from exc

        try:
            async for chunk in stream:
                if not chunk.choices:
                    continue
                content = chunk.choices[0].delta.content
                if content:
                    yield content
        except Exception as exc:
            raise self._translate_error(exc, operation="streaming chat completion", key_index=index) from exc

    def _require_client(self) -> tuple[groq.AsyncGroq, int]:
        """Return the client for the active key and its 0-based index.

        Clients are cached per key index so a rotation is picked up by the next
        request without rebuilding the currently used client mid-flight.
        """
        index, key = self._key_manager.get_active()
        if key is None:
            raise AIProviderNotConfiguredError(
                "AI provider is not configured: no Groq API key available"
            )
        client = self._clients.get(index)
        if client is None:
            client = groq.AsyncGroq(
                api_key=key,
                timeout=self._timeout,
                max_retries=self._max_retries,
            )
            self._clients[index] = client
        return client, index

    def _translate_error(
        self, exc: Exception, *, operation: str, key_index: int
    ) -> AIServiceError:
        """Map provider SDK errors to application errors and log diagnostics.

        Only the error class is exposed to callers; SDK internals and API keys
        never cross this boundary. Quota/rate-limit failures report the failed
        key to the rotation manager before surfacing a typed error.
        """
        if isinstance(exc, groq.AuthenticationError):
            logger.error("Groq authentication failed during %s", operation)
            return AIAuthenticationError("Authentication with the AI provider failed")
        if self._is_rotation_error(exc) and self._key_manager.key_count == 1:
            from app.exceptions.ai_errors import AIRateLimitError
            return AIRateLimitError("Please wait a moment and retry")
        if self._is_rotation_error(exc):
            reason = self._rotation_reason(exc)
            logger.error(
                "Groq key #%d hit %s during %s",
                key_index + 1,
                reason,
                operation,
            )
            self._key_manager.record_failure(key_index, reason)
            if self._key_manager.all_exhausted():
                return AIAllKeysExhaustedError(ALL_KEYS_EXHAUSTED_MESSAGE)
            return AISessionExpiredError(SESSION_EXPIRED_MESSAGE)
        if isinstance(exc, groq.APITimeoutError):
            logger.error("Groq request timed out during %s", operation)
            return AITimeoutError("The AI provider request timed out")
        if isinstance(exc, groq.APIConnectionError):
            logger.error("Groq connection failed during %s", operation)
            return AINetworkError("Could not reach the AI provider")
        if isinstance(exc, groq.APIStatusError):
            logger.error(
                "Groq returned status %s during %s",
                exc.status_code,
                operation,
            )
            return AIUnexpectedError("The AI provider returned an unexpected status")
        logger.error("Unexpected Groq error during %s", operation)
        return AIUnexpectedError("An unexpected AI provider error occurred")

    def _is_rotation_error(self, exc: Exception) -> bool:
        """Whether the failure is a quota/rate-limit that should rotate the key."""
        if isinstance(exc, groq.RateLimitError):
            return True
        if isinstance(exc, groq.APIStatusError) and exc.status_code == 429:
            return True
        if isinstance(exc, groq.APIStatusError):
            text = _error_text(exc)
            if text and _QUOTA_PATTERN.search(text):
                return True
        return False

    def _rotation_reason(self, exc: Exception) -> str:
        """A short, human-readable reason for the rotation log line."""
        if isinstance(exc, groq.RateLimitError):
            return "rate limit exceeded (HTTP 429)"
        text = _error_text(exc)
        if text:
            match = _QUOTA_PATTERN.search(text)
            if match:
                return f"quota error ({match.group(0).lower()})"
        return "quota/rate limit exceeded"


def _error_text(exc: Exception) -> str:
    """Best-effort, key-free text representation of a provider error body."""
    parts = [str(exc) or ""]
    body = getattr(exc, "body", None)
    if isinstance(body, dict):
        message = body.get("message") or body.get("error") or ""
        if isinstance(message, (dict, list)):
            message = str(message)
        parts.append(str(message))
    elif body:
        parts.append(str(body))
    return " ".join(parts)
