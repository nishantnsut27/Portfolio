"""Chat API routes.

Thin coordination layer: validate the request, delegate to `ChatService`, and
translate failures into the chat error contract. No business logic lives here.
"""

import json
import logging
from collections.abc import AsyncIterator
from typing import Any

from fastapi import APIRouter, Depends, Response
from fastapi.responses import JSONResponse, StreamingResponse

from app.dependencies.ai import get_ai_service
from app.dependencies.candidate import get_candidate_service
from app.dependencies.memory import get_memory_service
from app.exceptions.ai_errors import (
    AIServiceError,
    map_ai_error,
)
from app.exceptions.knowledge_errors import KnowledgeBaseError
from app.exceptions.memory_errors import (
    ConversationIDError,
    ConversationNotFoundError,
    MemoryStoreError,
)
from fastapi import Request
from app.core.guard import guard, quota
from app.models.chat import ChatErrorResponse, ChatRequest, ChatResponse
from app.services.base import AIProvider
from app.services.candidate_loader import CandidateLoader
from app.services.chat_service import ChatService
from app.services.jd_context import JdContextService, get_jd_context_service
from app.services.memory_service import MemoryService

logger = logging.getLogger(__name__)

router = APIRouter(tags=["chat"])


@router.get("/api/chat/quota")
def quota_status(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    result = quota(request.client.host if request.client else "unknown")
    result.pop("allowed")
    return result


@router.post("/api/chat")
async def create_chat(
    request: ChatRequest,
    http: Request,
    response: Response,
    loader: CandidateLoader = Depends(get_candidate_service),
    provider: AIProvider = Depends(get_ai_service),
    memory: MemoryService = Depends(get_memory_service),
    jd_context: JdContextService = Depends(get_jd_context_service),
) -> ChatResponse | ChatErrorResponse:
    """Answer a question about Nishant Raj, continuing the conversation if given."""
    if request.conversation_id:
        try:
            memory.get_conversation(request.conversation_id)
        except (ConversationNotFoundError, ConversationIDError):
            return _chat_error_response(404, "Session expired")
    if denied := guard(http, request.message):
        return denied
    service = ChatService(loader, provider, memory, jd_context)
    try:
        result = await service.answer(
            request.message, request.conversation_id, regenerate=request.regenerate
        )
    except ConversationIDError as exc:
        logger.error("Chat failed: %s", exc)
        response.status_code = 400
        return ChatErrorResponse(error=str(exc))
    except ConversationNotFoundError as exc:
        logger.error("Chat failed: %s", exc)
        response.status_code = 404
        return ChatErrorResponse(error=str(exc))
    except MemoryStoreError as exc:
        logger.error("Chat failed: memory error: %s", exc)
        response.status_code = 500
        return ChatErrorResponse(error="Conversation memory is unavailable")
    except KnowledgeBaseError as exc:
        logger.error("Chat failed: knowledge base unavailable: %s", exc)
        response.status_code = 503
        return ChatErrorResponse(error=str(exc))
    except AIServiceError as exc:
        info = map_ai_error(exc)
        logger.error("Chat failed: %s", exc)
        response.status_code = info.status_code
        return ChatErrorResponse(error=info.message, code=info.code)
    except Exception:
        logger.exception("Unexpected chat failure")
        response.status_code = 500
        return ChatErrorResponse(error="An unexpected error occurred")
    return ChatResponse(
        conversation_id=result.conversation_id,
        response=result.response,
        metadata=result.metadata,
    )


@router.post("/api/chat/stream")
async def create_chat_stream(
    request: ChatRequest,
    http: Request,
    loader: CandidateLoader = Depends(get_candidate_service),
    provider: AIProvider = Depends(get_ai_service),
    memory: MemoryService = Depends(get_memory_service),
    jd_context: JdContextService = Depends(get_jd_context_service),
) -> Response:
    """Stream the assistant's answer as Server-Sent Events.

    Events: `conversation` (id), one or more `delta` (content), then `done`
    (sources) or `error`. Setup failures return a regular JSON error response
    before the stream starts.
    """
    if request.conversation_id:
        try:
            memory.get_conversation(request.conversation_id)
        except (ConversationNotFoundError, ConversationIDError):
            return _chat_error_response(404, "Session expired")
    if denied := guard(http, request.message):
        return denied
    service = ChatService(loader, provider, memory, jd_context)
    try:
        turn = service.prepare_turn(
            request.message,
            request.conversation_id,
            regenerate=request.regenerate,
        )
    except ConversationIDError as exc:
        logger.error("Chat stream failed: %s", exc)
        return _chat_error_response(400, str(exc))
    except ConversationNotFoundError as exc:
        logger.error("Chat stream failed: %s", exc)
        return _chat_error_response(404, str(exc))
    except MemoryStoreError as exc:
        logger.error("Chat stream failed: memory error: %s", exc)
        return _chat_error_response(500, "Conversation memory is unavailable")
    except KnowledgeBaseError as exc:
        logger.error("Chat stream failed: knowledge base unavailable: %s", exc)
        return _chat_error_response(503, str(exc))
    except AIServiceError as exc:
        info = map_ai_error(exc)
        logger.error("Chat stream failed: %s", exc)
        return _chat_error_response(info.status_code, info.message, info.code)
    except Exception:
        logger.exception("Unexpected chat stream setup failure")
        return _chat_error_response(500, "An unexpected error occurred")

    async def event_stream() -> AsyncIterator[str]:
        yield _sse({"type": "conversation", "conversation_id": turn.conversation_id})
        try:
            async for chunk in service.stream_answer(turn):
                yield _sse({"type": "delta", "content": chunk})
        except AIServiceError as exc:
            info = map_ai_error(exc)
            logger.error("Chat stream aborted: %s", exc)
            yield _sse(
                {
                    "type": "error",
                    "error": info.message,
                    "status_code": info.status_code,
                    "code": info.code,
                }
            )
            return
        except Exception:
            logger.exception("Unexpected chat stream failure")
            yield _sse(
                {"type": "error", "error": "An unexpected error occurred", "status_code": 500}
            )
            return
        yield _sse({"type": "done", "sources": turn.sources})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )


def _sse(payload: dict[str, Any]) -> str:
    """Serialize a single Server-Sent Event line."""
    return f"data: {json.dumps(payload)}\n\n"


def _chat_error_response(status: int, error: str, code: str | None = None) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content=ChatErrorResponse(error=error, code=code).model_dump(),
    )


@router.delete("/api/chat/{conversation_id}")
def forget_chat(
    conversation_id: str,
    memory: MemoryService = Depends(get_memory_service),
    jd_context: JdContextService = Depends(get_jd_context_service),
):
    """Discard the current chat and any attached document context."""
    jd_context.delete(conversation_id)
    try:
        memory.delete_conversation(conversation_id)
    except ConversationNotFoundError:
        pass
    return Response(status_code=204)
