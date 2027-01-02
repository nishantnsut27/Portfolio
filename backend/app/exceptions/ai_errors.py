"""AI provider exception hierarchy.

Internal exceptions raised by the service layer. Each maps a distinct
provider failure (missing config, auth, rate limits, timeouts, network) to a
meaningful, typed error so routes and handlers never depend on provider SDK
exception classes.
"""

from dataclasses import dataclass

# User-facing messages that never expose SDK internals or API keys.
SESSION_EXPIRED_MESSAGE = (
    "The current AI session reached its usage limit. I've switched to another "
    "AI instance. Please start a new chat to continue."
)
ALL_KEYS_EXHAUSTED_MESSAGE = (
    "All AI instances have reached their daily usage limit. Please try again later."
)


class AIServiceError(Exception):
    """Base class for all AI provider layer errors."""

    code: str | None = None


class AIProviderNotConfiguredError(AIServiceError):
    """The provider has no usable configuration (e.g. missing API key)."""

    code = "provider_not_configured"


class AIAuthenticationError(AIServiceError):
    """The provider rejected the credentials."""

    code = "authentication_failed"


class AIRateLimitError(AIServiceError):
    """The provider throttled the request (HTTP 429)."""

    code = "rate_limited"


class AITimeoutError(AIServiceError):
    """The provider request exceeded the allowed time."""

    code = "timeout"


class AINetworkError(AIServiceError):
    """A network-level failure occurred while reaching the provider."""

    code = "network_error"


class AIUnexpectedError(AIServiceError):
    """Any other provider-side or unknown failure."""

    code = "unexpected_error"


class AISessionExpiredError(AIServiceError):
    """The active key hit its quota mid-request; the key was rotated.

    Raised for quota/rate-limit failures while the current conversation is in
    flight. The next request (a new chat) automatically uses the rotated key.
    """

    code = "SessionExpired"


class AIAllKeysExhaustedError(AIServiceError):
    """Every configured key has been exhausted (daily quota reached)."""

    code = "AllKeysExhausted"


@dataclass(frozen=True)
class AIErrorInfo:
    """Normalized AI failure: message, HTTP status, and stable machine code."""

    message: str
    status_code: int
    code: str | None = None


def map_ai_error(exc: AIServiceError) -> AIErrorInfo:
    """Map a typed AI error to a user-facing message, status, and code.

    Shared by every route so the AI error contract stays consistent across
    endpoints instead of drifting between copies.
    """
    if isinstance(exc, AIProviderNotConfiguredError):
        return AIErrorInfo(str(exc), 503, exc.code)
    if isinstance(exc, AIRateLimitError):
        return AIErrorInfo(str(exc), 429, exc.code)
    if isinstance(exc, AITimeoutError):
        return AIErrorInfo(str(exc), 504, exc.code)
    if isinstance(exc, AIAllKeysExhaustedError):
        return AIErrorInfo(str(exc), 503, exc.code)
    if isinstance(exc, AISessionExpiredError):
        return AIErrorInfo(str(exc), 429, exc.code)
    if isinstance(exc, (AIAuthenticationError, AINetworkError, AIUnexpectedError)):
        return AIErrorInfo(str(exc), 502, exc.code)
    return AIErrorInfo(str(exc), 502, getattr(exc, "code", None))
