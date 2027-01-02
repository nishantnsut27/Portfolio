"""Chat orchestration service.

Coordinates the existing backend components into a single turn:
CandidateLoader -> PromptBuilder -> AIProvider, while maintaining per
conversation short-term memory. Routes stay thin and only translate the result
into an HTTP response.
"""

import logging
from collections.abc import AsyncIterator
from dataclasses import dataclass

from app.models.chat import ChatResult, ResponseMetadata
from app.services.base import AIProvider, AIMessage
from app.services.candidate_loader import CandidateLoader
from app.services.jd_context import JdContextService
from app.services.memory_service import MemoryService
from app.services.prompt_builder import PromptBuilder

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class PreparedTurn:
    """Everything needed to run a single chat turn against the provider."""

    conversation_id: str
    messages: list[AIMessage]
    sources: list[str]


class ChatService:
    """Answers user questions with multi-turn context within a conversation."""

    def __init__(
        self,
        loader: CandidateLoader,
        provider: AIProvider,
        memory: MemoryService,
        jd_context: JdContextService | None = None,
    ) -> None:
        self._loader = loader
        self._provider = provider
        self._memory = memory
        self._jd_context = jd_context

    def prepare_turn(
        self,
        message: str,
        conversation_id: str | None = None,
        *,
        regenerate: bool = False,
    ) -> PreparedTurn:
        """Resolve the conversation, record the user message, build the prompt.

        When `regenerate` is true the trailing assistant reply is dropped and
        the original user prompt is reused, so history is never duplicated.

        Returns everything the provider needs plus the source metadata derived
        from the candidate sections used, so callers never duplicate this logic.
        """
        conversation = (
            self._memory.get_conversation(conversation_id)
            if conversation_id
            else self._memory.create_conversation()
        )
        logger.info(
            "Processing chat message (conversation=%s chars=%d regenerate=%s)",
            conversation.conversation_id,
            len(message),
            regenerate,
        )

        if regenerate:
            recent = self._memory.get_recent_messages(
                conversation.conversation_id, window=1
            )
            if recent and recent[-1].role == "assistant":
                self._memory.pop_messages(conversation.conversation_id, 1)
        else:
            self._memory.append_message(conversation.conversation_id, "user", message)
        history = self._memory.get_recent_messages(conversation.conversation_id)

        candidate = self._loader.get_candidate()
        builder = PromptBuilder(candidate)
        system_prompt = builder.build_system_prompt()
        sources = builder.get_used_sections()
        logger.info("System prompt built (chars=%d)", len(system_prompt))

        messages: list[AIMessage] = [{"role": "system", "content": system_prompt}]
        jd_context_text = (
            self._jd_context.get(conversation.conversation_id)
            if self._jd_context
            else None
        )
        if jd_context_text:
            messages.append({"role": "user", "content": "Job description for comparison only: " + jd_context_text})
        messages.extend(
            {"role": turn.role, "content": turn.content} for turn in history
        )
        return PreparedTurn(
            conversation_id=conversation.conversation_id,
            messages=messages,
            sources=sources,
        )

    async def answer(
        self,
        message: str,
        conversation_id: str | None = None,
        *,
        regenerate: bool = False,
    ) -> ChatResult:
        """Answer within a conversation, creating one if none is provided."""
        turn = self.prepare_turn(
            message, conversation_id, regenerate=regenerate
        )
        response = await self._provider.generate_chat(turn.messages, max_tokens=1024)
        self._memory.append_message(turn.conversation_id, "assistant", response)
        logger.info(
            "Chat response generated (conversation=%s chars=%d)",
            turn.conversation_id,
            len(response),
        )
        return ChatResult(
            conversation_id=turn.conversation_id,
            response=response,
            metadata=ResponseMetadata(sources=turn.sources),
        )

    async def stream_answer(self, turn: PreparedTurn) -> AsyncIterator[str]:
        """Stream the provider's completion in chunks.

        The full assistant message is persisted only after the stream completes
        successfully, so partial or failed streams never pollute history.
        """
        chunks: list[str] = []
        async for chunk in self._provider.stream_chat(turn.messages, temperature=0.3, max_tokens=1024):
            chunks.append(chunk)
            yield chunk
        if not "".join(chunks).strip():
            from app.exceptions.ai_errors import AIUnexpectedError
            raise AIUnexpectedError("The provider returned no text")
        self._memory.append_message(turn.conversation_id, "assistant", "".join(chunks))
        logger.info(
            "Streaming chat response generated (conversation=%s chars=%d)",
            turn.conversation_id,
            len("".join(chunks)),
        )
