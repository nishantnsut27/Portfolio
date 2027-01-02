"""Deterministic candidate-vs-job-description matching engine.

Computes the ATS-style scores before any LLM call. Every number in a report
(overall score, category scores, project relevance, transferable skills) is
derived here from the validated candidate knowledge base and the structured
`JDAnalysis`. The AI layer later writes only narrative text around these
numbers, so the report is reproducible and never invents scores.
"""

import logging
import re

from app.models.candidate import CandidateProfile
from app.models.recruiter import (
    JDAnalysis,
    MatchResult,
    MissingSkill,
    RelevantProject,
    SkillImportance,
)
from app.services.jd_analyzer import catalog_category

logger = logging.getLogger(__name__)

_CATEGORY_WEIGHTS = {
    "technical_skills": 0.40,
    "projects": 0.20,
    "education": 0.15,
    "keyword_match": 0.10,
    "experience": 0.10,
    "certifications": 0.05,
}

_RECOMMENDATION_BANDS = [
    (80, "Strong Match — Highly Recommended"),
    (65, "Good Match — Recommended"),
    (50, "Moderate Match — Conditional"),
    (0, "Low Match — Not Recommended"),
]


def _tokens(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9+#.]+", text.lower()))


def _candidate_skill_set(candidate: CandidateProfile) -> set[str]:
    """All skills the candidate demonstrates, across every knowledge section."""
    skills: set[str] = set()
    for category in candidate.skills:
        skills.update(s.lower() for s in category.skills)
    for project in candidate.projects:
        skills.update(s.lower() for s in project.technologies)
    for role in candidate.experience:
        skills.update(s.lower() for s in role.technologies)
    return skills


def _candidate_text(candidate: CandidateProfile) -> str:
    parts = [
        candidate.profile.current_role,
        candidate.profile.current_status,
    ]
    for category in candidate.skills:
        parts.append(" ".join(category.skills))
    for project in candidate.projects:
        parts.append(f"{project.name} {project.description} {' '.join(project.technologies)}")
    for role in candidate.experience:
        parts.append(f"{role.role} {role.company} {' '.join(role.technologies)}")
    for achievement in candidate.achievements:
        parts.append(f"{achievement.title} {achievement.description or ''} {achievement.platform or ''}")
    for certification in candidate.certifications:
        parts.append(f"{certification.name} {certification.issuer}")
    return " ".join(parts)


def _has_skill(candidate_skills: set[str], skill: str) -> bool:
    target = re.sub(r"[^a-z0-9+#.]", "", skill.lower())
    if not target:
        return False
    for existing in candidate_skills:
        normalized = re.sub(r"[^a-z0-9+#.]", "", existing)
        if normalized == target:
            return True
        if len(target) >= 5 and (target in normalized or normalized in target):
            return True
    return False


class MatchingEngine:
    """Compares the candidate profile against a structured JD analysis."""

    def __init__(self, candidate: CandidateProfile) -> None:
        self._candidate = candidate

    def match(self, jd: JDAnalysis) -> MatchResult:
        candidate_skills = _candidate_skill_set(self._candidate)
        candidate_tokens = _tokens(_candidate_text(self._candidate))

        matched_required, missing_required = self._compare_skills(
            jd.required_skills, candidate_skills, SkillImportance.required
        )
        matched_preferred, missing_preferred = self._compare_skills(
            jd.preferred_skills, candidate_skills, SkillImportance.preferred
        )

        category_scores = {
            "technical_skills": self._score_technical(
                matched_required, jd.required_skills, matched_preferred, jd.preferred_skills
            ),
            "projects": self._score_projects(jd),
            "education": self._score_education(jd),
            "experience": self._score_experience(jd),
            "certifications": self._score_certifications(jd),
            "keyword_match": self._score_keywords(jd, candidate_tokens),
        }

        overall = round(
            sum(category_scores[name] * weight for name, weight in _CATEGORY_WEIGHTS.items())
        )
        overall = max(0, min(100, overall))

        relevant_projects = self._score_relevant_projects(jd)
        transferable = self._transferable_skills(jd, candidate_skills)

        return MatchResult(
            overall_match_score=overall,
            category_scores=category_scores,
            matched_required=matched_required,
            missing_required=missing_required,
            matched_preferred=matched_preferred,
            missing_preferred=missing_preferred,
            relevant_projects=relevant_projects,
            transferable_skills=transferable,
            education_match=self._education_statement(jd),
            hiring_recommendation=self._recommendation(overall),
        )

    def _compare_skills(
        self,
        jd_skills: list[str],
        candidate_skills: set[str],
        importance: SkillImportance,
    ) -> tuple[list[str], list[MissingSkill]]:
        matched: list[str] = []
        missing: list[MissingSkill] = []
        for skill in jd_skills:
            if _has_skill(candidate_skills, skill):
                matched.append(skill)
            else:
                missing.append(MissingSkill(skill=skill, importance=importance))
        return matched, missing

    def _score_technical(
        self,
        matched_required: list[str],
        required_skills: list[str],
        matched_preferred: list[str],
        preferred_skills: list[str],
    ) -> int:
        required_score = (len(matched_required) / len(required_skills)) if required_skills else 1.0
        preferred_score = (len(matched_preferred) / len(preferred_skills)) if preferred_skills else 1.0
        combined = required_score * 0.7 + preferred_score * 0.3
        return round(combined * 100)

    def _score_projects(self, jd: JDAnalysis) -> int:
        projects = self._score_relevant_projects(jd)
        if not projects:
            return 0
        return round(sum(p.relevance for p in projects) / len(projects))

    def _score_relevant_projects(self, jd: JDAnalysis) -> list[RelevantProject]:
        jd_skill_tokens = _tokens(" ".join(jd.required_skills + jd.preferred_skills))
        jd_extra_tokens = _tokens(" ".join(jd.keywords)) - jd_skill_tokens
        if not jd_skill_tokens and not jd_extra_tokens:
            return []
        scored: list[RelevantProject] = []
        for project in self._candidate.projects:
            tech_tokens = _tokens(" ".join(project.technologies))
            extra_tokens = _tokens(
                f"{project.name} {project.description} {' '.join(project.features)}"
            )
            tech_overlap = len(tech_tokens & jd_skill_tokens)
            extra_overlap = len(extra_tokens & jd_extra_tokens)
            relevance = min(100, tech_overlap * 30 + extra_overlap * 3)
            if relevance > 0:
                scored.append(RelevantProject(name=project.name, relevance=relevance))
        scored.sort(key=lambda p: p.relevance, reverse=True)
        return scored[:3]

    def _score_education(self, jd: JDAnalysis) -> int:
        if not jd.education_requirements:
            return 100
        education_text = " ".join(jd.education_requirements).lower()
        has_bachelor = any(t in education_text for t in ("bachelor", "b.tech", "b.e.", "degree", "engineering"))
        has_master_phd = any(t in education_text for t in ("master", "m.tech", "m.sc", "m.c.a", "ph.d", "phd", "doctorate"))
        if has_master_phd:
            return 50
        if has_bachelor:
            return 100
        return 60

    def _score_experience(self, jd: JDAnalysis) -> int:
        required_years = _parse_years(jd.required_experience)
        if required_years is None:
            return 100
        if required_years <= 1:
            return 60
        if required_years <= 3:
            return 40
        return 20

    def _score_certifications(self, jd: JDAnalysis) -> int:
        if not jd.certifications or self._candidate.certifications:
            return 100
        return 0

    def _score_keywords(self, jd: JDAnalysis, candidate_tokens: set[str]) -> int:
        if not jd.keywords:
            return 100
        jd_tokens = _tokens(" ".join(jd.keywords))
        if not jd_tokens:
            return 100
        overlap = len(jd_tokens & candidate_tokens)
        return round((overlap / len(jd_tokens)) * 100)

    def _transferable_skills(
        self, jd: JDAnalysis, candidate_skills: set[str]
    ) -> list[str]:
        """Candidate skills in the same catalog category as a missing JD skill."""
        missing = list(jd.required_skills) + list(jd.preferred_skills)
        transferable: list[str] = []
        seen: set[str] = set()
        for skill in missing:
            if _has_skill(candidate_skills, skill):
                continue
            category = catalog_category(skill)
            if category is None:
                continue
            for existing in sorted(candidate_skills):
                if existing in seen:
                    continue
                if catalog_category(existing) == category:
                    transferable.append(existing)
                    seen.add(existing)
        return transferable[:8]

    def _education_statement(self, jd: JDAnalysis) -> str:
        if not jd.education_requirements:
            return "No specific education requirement listed."
        degrees = [self._candidate.profile.current_status]
        for entry in self._candidate.education:
            if hasattr(entry, "degree"):
                degrees.append(f"{entry.degree} in {entry.field}")
        return ", ".join(dict.fromkeys(degrees))

    @staticmethod
    def _recommendation(overall: int) -> str:
        for threshold, label in _RECOMMENDATION_BANDS:
            if overall >= threshold:
                return label
        return _RECOMMENDATION_BANDS[-1][1]


def _parse_years(value: str) -> int | None:
    if not value:
        return None
    numbers = [int(part) for part in re.findall(r"\d+", value) if part]
    return max(numbers) if numbers else None


def get_matching_engine(candidate: CandidateProfile) -> MatchingEngine:
    """Return a matching engine bound to the given candidate profile."""
    return MatchingEngine(candidate)
