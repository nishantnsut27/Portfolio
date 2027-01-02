"""Candidate knowledge base loader.

Loads every JSON file in the knowledge base, validates it into strongly typed
domain models, and merges the result into a single `CandidateProfile`. Files
are read from disk once and cached in memory; subsequent calls reuse the
cache. No AI logic belongs here.
"""

import json
import logging
from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic import ValidationError

from app.core.constants import DATA_DIR, DEFAULT_ENCODING
from app.exceptions.knowledge_errors import (
    KnowledgeBaseError,
    KnowledgeFileMissingError,
    KnowledgeParseError,
    KnowledgeValidationError,
)
from app.models.candidate import (
    Achievement,
    CandidateProfile,
    Certification,
    Education,
    Experience,
    Profile,
    Project,
    SkillCategory,
    Social,
)

logger = logging.getLogger(__name__)

# Each candidate section maps to its JSON source file in the data directory.
_SOURCES: dict[str, str] = {
    "profile": "profile.json",
    "education": "education.json",
    "projects": "projects.json",
    "skills": "skills.json",
    "experience": "experience.json",
    "achievements": "achievements.json",
    "certifications": "certifications.json",
    "socials": "socials.json",
}


class CandidateLoader:
    """Loads, validates, caches, and serves the candidate knowledge base."""

    def __init__(self, data_dir: Path = DATA_DIR) -> None:
        self._data_dir = data_dir
        self._candidate: CandidateProfile | None = None

    def get_candidate(self) -> CandidateProfile:
        """Return the cached candidate profile, loading it on first use."""
        if self._candidate is None:
            self._candidate = self._load()
        return self._candidate

    def get_profile(self) -> Profile:
        return self.get_candidate().profile

    def get_education(self) -> list[Education]:
        return self.get_candidate().education

    def get_projects(self) -> list[Project]:
        return self.get_candidate().projects

    def get_skills(self) -> list[SkillCategory]:
        return self.get_candidate().skills

    def get_experience(self) -> list[Experience]:
        return self.get_candidate().experience

    def get_achievements(self) -> list[Achievement]:
        return self.get_candidate().achievements

    def get_certifications(self) -> list[Certification]:
        return self.get_candidate().certifications

    def get_socials(self) -> list[Social]:
        return self.get_candidate().socials

    def reload(self) -> CandidateProfile:
        """Drop the cache and reload everything from disk."""
        self._candidate = self._load()
        return self._candidate

    def _load(self) -> CandidateProfile:
        try:
            raw = {section: self._read_json(file) for section, file in _SOURCES.items()}
            candidate = CandidateProfile.model_validate(raw)
        except ValidationError as exc:
            logger.error("Knowledge base validation failed: %s", exc)
            raise KnowledgeValidationError(
                "Candidate knowledge base failed validation"
            ) from exc
        except KnowledgeBaseError:
            raise
        except Exception:
            logger.exception("Unexpected error while loading knowledge base")
            raise KnowledgeBaseError("Failed to load candidate knowledge base") from None

        logger.info(
            "Knowledge base loaded: name=%s projects=%d education=%d skills=%d "
            "achievements=%d certifications=%d socials=%d experience=%d",
            candidate.profile.name,
            len(candidate.projects),
            len(candidate.education),
            len(candidate.skills),
            len(candidate.achievements),
            len(candidate.certifications),
            len(candidate.socials),
            len(candidate.experience),
        )
        return candidate

    def _read_json(self, filename: str) -> Any:
        path = self._data_dir / filename
        if not path.is_file():
            raise KnowledgeFileMissingError(f"Knowledge base file missing: {filename}")
        try:
            content = path.read_text(encoding=DEFAULT_ENCODING)
        except OSError as exc:
            logger.error("Could not read knowledge base file %s: %s", filename, exc)
            raise KnowledgeBaseError(
                f"Could not read knowledge base file: {filename}"
            ) from exc
        if not content.strip():
            raise KnowledgeParseError(f"Knowledge base file is empty: {filename}")
        try:
            return json.loads(content)
        except json.JSONDecodeError as exc:
            logger.error("Invalid JSON in %s: %s", filename, exc)
            raise KnowledgeParseError(
                f"Knowledge base file contains invalid JSON: {filename}"
            ) from exc


@lru_cache
def get_candidate_loader() -> CandidateLoader:
    """Return a process-wide cached knowledge base loader singleton."""
    return CandidateLoader()
