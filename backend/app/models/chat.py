"""Chat API request/response models.

Keep the chat contract minimal and consistent: `success` plus either a
`response` (ok) or an `error` string (failure).
"""

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_MESSAGE_LENGTH = 4000


class ResponseMetadata(BaseModel):
    """Structured metadata describing where the response's information came from.

    Source names map to CandidateProfile sections that contained data and were
    included in the generated system prompt. It is returned to the client for
    transparency; it is never embedded in the AI-generated text itself.
    """

    sources: list[str] = Field(default_factory=list)


class ChatRequest(BaseModel):
    """A user message, optionally continuing an existing conversation."""

    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=1, max_length=MAX_MESSAGE_LENGTH)
    conversation_id: str | None = None
    regenerate: bool = False

    @field_validator("message")
    @classmethod
    def message_not_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("message must not be empty or whitespace")
        return stripped


class ChatResponse(BaseModel):
    """Successful chat completion with the conversation id."""

    conversation_id: str
    success: bool = True
    response: str
    metadata: ResponseMetadata = Field(default_factory=ResponseMetadata)


class ChatErrorResponse(BaseModel):
    """Failed chat completion with a meaningful error message."""

    success: bool = False
    error: str
    code: str | None = None


class ChatResult(BaseModel):
    """Internal result of a completed chat turn."""

    conversation_id: str
    response: str
    metadata: ResponseMetadata = Field(default_factory=ResponseMetadata)
