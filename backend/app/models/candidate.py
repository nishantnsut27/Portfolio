"""Strongly typed domain models for the candidate knowledge base.

Every model maps 1:1 to a JSON file in `app/data`. Strict validation
(required fields, types, ranges, unique ids) guarantees the merged
`CandidateProfile` is safe to hand to the AI provider in later phases.
"""

from typing import Annotated, Literal, Union

from pydantic import BaseModel, ConfigDict, Field, model_validator

_STRICT = ConfigDict(extra="forbid")


class Metric(BaseModel):
    """A labeled numeric result (project metric, achievement metric)."""

    model_config = _STRICT

    label: str = Field(min_length=1)
    value: float
    unit: str | None = None


class Cgpa(BaseModel):
    """Cumulative grade point average with its grading scale."""

    model_config = _STRICT

    value: float = Field(gt=0, le=10)
    scale: int = Field(default=10, gt=0)


class Profile(BaseModel):
    """Candidate identity and current standing."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    current_role: str = Field(min_length=1)
    current_status: str = Field(min_length=1)


class UndergraduateEducation(BaseModel):
    """Degree-level education entry."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    type: Literal["undergraduate"]
    institution: str = Field(min_length=1)
    degree: str = Field(min_length=1)
    field: str = Field(min_length=1)
    start_year: int = Field(ge=1950, le=2100)
    end_year: int | None = Field(default=None, ge=1950, le=2100)
    status: str = Field(min_length=1)
    cgpa: Cgpa | None = None


class SecondaryEducation(BaseModel):
    """School-level education entry (secondary / higher-secondary)."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    type: Literal["secondary", "higher-secondary"]
    status: str = Field(min_length=1)
    percentage: float = Field(gt=0, le=100)


Education = Annotated[
    Union[UndergraduateEducation, SecondaryEducation],
    Field(discriminator="type"),
]


class Project(BaseModel):
    """A candidate project."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    description: str = Field(min_length=1)
    category: str = Field(min_length=1)
    tier: Literal["major", "additional"]
    topics: list[str] = Field(min_length=1)
    repository: str | None = None
    technologies: list[str] = Field(default_factory=list)
    features: list[str] = Field(default_factory=list)
    metrics: list[Metric] = Field(default_factory=list)


class SkillCategory(BaseModel):
    """A named group of related skills."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    category: str = Field(min_length=1)
    skills: list[str] = Field(min_length=1)


class Experience(BaseModel):
    """A professional / work experience entry."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    role: str = Field(min_length=1)
    company: str = Field(min_length=1)
    location: str | None = None
    start_year: int | None = Field(default=None, ge=1950, le=2100)
    end_year: int | None = Field(default=None, ge=1950, le=2100)
    current: bool = False
    responsibilities: list[str] = Field(default_factory=list)
    technologies: list[str] = Field(default_factory=list)


class Achievement(BaseModel):
    """A notable accomplishment or recognition."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    description: str | None = None
    platform: str | None = None
    metric: Metric | None = None


class Certification(BaseModel):
    """A professional certification or credential."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    issuer: str = Field(min_length=1)
    year: int | None = Field(default=None, ge=1950, le=2100)
    url: str | None = None


class Social(BaseModel):
    """A link to a candidate profile or online presence."""

    model_config = _STRICT

    id: str = Field(min_length=1)
    platform: str = Field(min_length=1)
    url: str = Field(min_length=1)


def _ensure_unique(items: list[BaseModel], collection: str) -> None:
    seen: set[str] = set()
    for item in items:
        item_id = item.id
        if item_id in seen:
            raise ValueError(f"Duplicate id '{item_id}' in {collection}")
        seen.add(item_id)


class CandidateProfile(BaseModel):
    """The merged, validated knowledge base for a candidate."""

    model_config = _STRICT

    profile: Profile
    education: list[Education]
    projects: list[Project]
    skills: list[SkillCategory]
    experience: list[Experience]
    achievements: list[Achievement]
    certifications: list[Certification]
    socials: list[Social]

    @model_validator(mode="after")
    def validate_unique_ids(self) -> "CandidateProfile":
        """Reject duplicate ids within each collection."""
        _ensure_unique(self.projects, "projects")
        _ensure_unique(self.skills, "skills")
        _ensure_unique(self.experience, "experience")
        _ensure_unique(self.achievements, "achievements")
        _ensure_unique(self.certifications, "certifications")
        _ensure_unique(self.education, "education")
        _ensure_unique(self.socials, "socials")
        return self
