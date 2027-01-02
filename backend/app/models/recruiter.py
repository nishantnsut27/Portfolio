"""Recruiter mode models: job description analysis, matching, and the report.

The uploaded job description is never dumped into the chat. Instead it is
reduced to a structured `JDAnalysis`, scored against the candidate by a
deterministic `MatchResult`, and both feed a complete `RecruiterReportResponse`
that is returned as one JSON payload (no streaming on the recruiter path).
"""

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class SkillImportance(str, Enum):
    """Whether a JD skill is required or preferred."""

    required = "required"
    preferred = "preferred"


class ExtractionMetadata(BaseModel):
    """How the document text was obtained."""

    pages_processed: int = Field(default=0, description="Pages successfully read")
    method: str = Field(default="", description="Extractor used: pdfplumber | pymupdf")


class DocumentExtraction(BaseModel):
    """Normalized text pulled from an uploaded document."""

    filename: str
    page_count: int = 0
    text: str = ""
    metadata: ExtractionMetadata = Field(default_factory=ExtractionMetadata)


class JDAnalysis(BaseModel):
    """Structured requirements extracted deterministically from a JD."""

    model_config = ConfigDict(extra="forbid")

    title_hints: list[str] = Field(default_factory=list)
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    programming_languages: list[str] = Field(default_factory=list)
    frameworks: list[str] = Field(default_factory=list)
    libraries: list[str] = Field(default_factory=list)
    tools: list[str] = Field(default_factory=list)
    cloud_platforms: list[str] = Field(default_factory=list)
    databases: list[str] = Field(default_factory=list)
    responsibilities: list[str] = Field(default_factory=list)
    required_experience: str = ""
    preferred_experience: str = ""
    education_requirements: list[str] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)
    keywords: list[str] = Field(default_factory=list)


class MissingSkill(BaseModel):
    """A JD skill the candidate does not demonstrate."""

    skill: str
    importance: SkillImportance


class RelevantProject(BaseModel):
    """A candidate project scored against the JD, before the AI explains it."""

    name: str
    relevance: int = Field(ge=0, le=100, description="0-100 deterministic relevance")


class MatchResult(BaseModel):
    """Deterministic candidate-vs-JD comparison computed before any AI call."""

    model_config = ConfigDict(extra="forbid")

    overall_match_score: int = Field(ge=0, le=100)
    category_scores: dict[str, int] = Field(default_factory=dict)
    matched_required: list[str] = Field(default_factory=list)
    missing_required: list[MissingSkill] = Field(default_factory=list)
    matched_preferred: list[str] = Field(default_factory=list)
    missing_preferred: list[MissingSkill] = Field(default_factory=list)
    relevant_projects: list[RelevantProject] = Field(default_factory=list)
    transferable_skills: list[str] = Field(default_factory=list)
    education_match: str = ""
    hiring_recommendation: str = ""


class RecruiterReportResponse(BaseModel):
    """The complete recruiter match report, returned as a single JSON payload.

    `report` is the full markdown match report (deterministic sections plus the
    AI-written narrative). `sources` is reserved for source attribution and is
    always empty for now.
    """

    conversation_id: str
    report: str
    sources: list[str] = Field(default_factory=list)
