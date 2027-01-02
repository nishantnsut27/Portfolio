"""Provider-agnostic AI service contract.

Application code depends on the `AIProvider` protocol, never on a concrete
provider. Swapping Groq for another provider means adding a new implementation
and registering it in the service factory — nothing else changes.
"""

from collections.abc import AsyncIterator
from typing import Protocol, TypedDict


class AIMessage(TypedDict):
    """A single chat message in provider-neutral form."""

    role: str
    content: str


class AIProvider(Protocol):
    """Interface every AI provider adapter must implement."""

    name: str

    def is_configured(self) -> bool:
        """Whether the provider has a usable configuration."""
        ...

    async def check_connection(self) -> None:
        """Verify the provider configuration (auth, reachability) works."""
        ...

    async def generate_chat(
        self,
        messages: list[AIMessage],
        *,
        temperature: float = 0.7,
        max_tokens: int | None = None,
    ) -> str:
        """Return a single non-streaming completion for the given messages."""
        ...

    async def stream_chat(
        self,
        messages: list[AIMessage],
        *,
        temperature: float = 0.7,
        max_tokens: int | None = None,
    ) -> AsyncIterator[str]:
        """Yield the completion in content chunks as they are produced."""
        ...
