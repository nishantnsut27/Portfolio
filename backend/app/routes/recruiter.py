"""AI Recruiter Mode API routes.

`POST /api/recruiter/analyze` accepts a PDF upload, runs the full analysis
pipeline, and returns the complete match report as a single JSON payload
(`conversation_id`, `report`, `sources`). No streaming is involved on the
recruiter path; the client shows a loading state while the report is generated.

The uploaded JD becomes part of the returned conversation's context, and
follow-up questions are then answered through the normal `/api/chat/stream`
endpoint. The recruiter turn itself (user prompt + generated report) is
recorded in conversation memory so the analysis is part of the chat history,
and `DELETE /api/recruiter/context` clears the JD context when the client
removes the uploaded PDF.
"""

import logging
from threading import Lock
from fastapi import Request
from starlette.concurrency import run_in_threadpool
from app.core.guard import guard

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.dependencies.ai import get_ai_service
from app.dependencies.candidate import get_candidate_service
from app.dependencies.memory import get_memory_service
from app.exceptions.ai_errors import (
    AIServiceError,
    map_ai_error,
)
from app.exceptions.memory_errors import ConversationIDError, ConversationNotFoundError, MemoryStoreError
from app.exceptions.recruiter_errors import (
    RecruiterExtractionError,
    RecruiterFileTooLargeError,
    RecruiterUnsupportedTypeError,
    RecruiterUploadError,
)
from app.models.recruiter import RecruiterReportResponse
from app.services.base import AIProvider
from app.services.candidate_loader import CandidateLoader
from app.services.jd_context import JdContextService, get_jd_context_service
from app.services.memory_service import MemoryService
from app.services.recruiter_service import RecruiterService

logger = logging.getLogger(__name__)

_pdf_lock = Lock()
router = APIRouter(tags=["recruiter"])

_DEFAULT_RECRUITER_PROMPT = "Analyze this job description."


@router.post("/api/recruiter/analyze", response_model=RecruiterReportResponse)
async def analyze_job_description(
    request: Request,
    file: UploadFile = File(...),
    conversation_id: str | None = Form(default=None),
    prompt: str | None = Form(default=None),
    regenerate: bool = Form(default=False),
    memory: MemoryService = Depends(get_memory_service),
    loader: CandidateLoader = Depends(get_candidate_service),
    provider: AIProvider = Depends(get_ai_service),
    jd_context: JdContextService = Depends(get_jd_context_service),
) -> RecruiterReportResponse:
    """Analyze an uploaded job description and return a complete match report."""
    service = RecruiterService(loader, provider, jd_context)
    if not (file.filename or "").lower().endswith(".pdf"):
        return _error_response(415, "Only PDF files are supported.")
    filename = "job_description.pdf"
    prompt_text = (prompt or "").strip()

    if len(prompt_text) > settings.recruiter_max_prompt_chars:
        return _error_response(
            400,
            f"Prompt must be at most {settings.recruiter_max_prompt_chars} characters.",
        )

    try:
        content = await _read_upload(file)
        if not _pdf_lock.acquire(blocking=False):
            return _error_response(503, "Please retry shortly.")
        try:
            extraction, jd, match = await run_in_threadpool(service.analyze_document, content, filename)
        finally:
            _pdf_lock.release()
    except RecruiterFileTooLargeError as exc:
        return _error_response(413, str(exc))
    except RecruiterUnsupportedTypeError as exc:
        return _error_response(415, str(exc))
    except RecruiterUploadError as exc:
        return _error_response(400, str(exc))
    except RecruiterExtractionError as exc:
        return _error_response(422, "Use an unlocked text PDF.", "UnreadablePDF")
    except MemoryStoreError as exc:
        logger.error("Recruiter analysis failed: memory error: %s", exc)
        return _error_response(500, "Analysis memory is unavailable")
    except Exception:
        logger.exception("Unexpected recruiter analysis failure")
        return _error_response(500, "An unexpected error occurred")

    if not (jd.required_skills or jd.preferred_skills or jd.title_hints):
        return _error_response(422, "No recognizable job requirements.", "UnreadableJD")
    if conversation_id:
        try:
            memory.get_conversation(conversation_id)
        except (ConversationNotFoundError, ConversationIDError):
            return _error_response(404, "Session expired")
    if denied := guard(request, prompt_text, extraction.text):
        return denied

    try:
        report = await service.build_report(jd, match, extraction, prompt_text)
    except AIServiceError as exc:
        info = map_ai_error(exc)
        logger.error("Recruiter report generation failed: %s", exc)
        return _error_response(info.status_code, info.message, info.code)
    except Exception:
        logger.exception("Unexpected recruiter report generation failure")
        return _error_response(500, "An unexpected error occurred")

    # Only a completed report may replace an existing document.
    try:
        conversation_id = _resolve_conversation(conversation_id, memory)
        if jd_context.get(conversation_id):
            memory.clear_conversation(conversation_id)
        _append_user_message(conversation_id, prompt_text, memory)
        service.store_context(conversation_id, jd)
        _append_assistant_report(conversation_id, report, memory)
    except (ConversationNotFoundError, ConversationIDError):
        return _error_response(404, "Session expired")
    logger.info(
        "Recruiter analysis complete (conversation=%s filename=%s overall=%d regenerate=%s)",
        conversation_id,
        extraction.filename,
        match.overall_match_score,
        regenerate,
    )
    return RecruiterReportResponse(conversation_id=conversation_id, report=report, sources=[])


@router.delete("/api/recruiter/context")
def clear_recruiter_context(
    conversation_id: str = Query(...),
    memory: MemoryService = Depends(get_memory_service),
    jd_context: JdContextService = Depends(get_jd_context_service),
) -> JSONResponse:
    """Clear derived history too, since it may quote the removed job."""
    if jd_context.get(conversation_id):
        jd_context.delete(conversation_id)
        try:
            memory.clear_conversation(conversation_id)
        except (ConversationNotFoundError, ConversationIDError):
            pass
    return JSONResponse(status_code=200, content={"success": True})


def _resolve_conversation(
    conversation_id: str | None, memory: MemoryService
) -> str:
    """Reuse a caller-provided conversation or create a fresh one."""
    if conversation_id:
        memory.get_conversation(conversation_id)
        return conversation_id
    return memory.create_conversation().conversation_id


def _append_user_message(conversation_id: str, prompt: str, memory: MemoryService) -> None:
    """Record the recruiter prompt (or a default) as the user's turn."""
    content = prompt or _DEFAULT_RECRUITER_PROMPT
    memory.append_message(conversation_id, "user", content)


def _append_assistant_report(
    conversation_id: str, report: str, memory: MemoryService
) -> None:
    """Persist the full recruiter report as the assistant's turn."""
    if not report.strip():
        return
    try:
        memory.append_message(conversation_id, "assistant", report)
    except MemoryStoreError as exc:
        logger.warning(
            "Failed to persist recruiter report to memory (conversation=%s): %s",
            conversation_id,
            exc,
        )


async def _read_upload(file: UploadFile) -> bytes:
    """Read the uploaded file, failing fast when it exceeds the size limit."""
    max_bytes = int(settings.recruiter_max_upload_mb * 1024 * 1024)
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await file.read(64 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise RecruiterFileTooLargeError(
                f"The file exceeds the {settings.recruiter_max_upload_mb:.0f} MB upload limit."
            )
        chunks.append(chunk)
    return b"".join(chunks)


def _error_response(status: int, error: str, code: str | None = None) -> JSONResponse:
    body: dict[str, object] = {"success": False, "error": error}
    if code:
        body["code"] = code
    return JSONResponse(status_code=status, content=body)
