"""Deterministic job description analyzer.

Runs BEFORE any AI call. It scans the extracted JD text against a fixed
technology catalog and section heuristics to produce a structured
`JDAnalysis`. Keeping this layer deterministic means the candidate-vs-JD
comparison is reproducible and never hallucinated — the AI only explains the
results afterwards.
"""

import logging
import re
from collections.abc import Sequence

from app.models.recruiter import JDAnalysis

logger = logging.getLogger(__name__)

# A term is recognized only when it appears as a whole word, so "Go" never
# matches "Google". Terms containing `+`/`#` (C++, C#) need an extended right
# boundary so the punctuation stays part of the term.
_TERM_PATTERN = r"(?<![A-Za-z0-9+#])(?:{term}){after}"

_TERM_AFTER_EXTENDED = r"(?![A-Za-z0-9+])"
_TERM_AFTER = r"(?![A-Za-z0-9])"

_SKILL_CATALOG: dict[str, list[str]] = {
    "programming_languages": [
        "python",
        "javascript",
        "typescript",
        "java",
        "c++",
        "c#",
        "golang",
        "go",
        "rust",
        "swift",
        "kotlin",
        "ruby",
        "php",
        "scala",
        "dart",
        "sql",
        "bash",
        "shell scripting",
        "perl",
        "r",
        "matlab",
    ],
    "frameworks": [
        "react",
        "react.js",
        "next.js",
        "nextjs",
        "vue",
        "angular",
        "svelte",
        "node.js",
        "nodejs",
        "express",
        "express.js",
        "fastapi",
        "django",
        "flask",
        "spring boot",
        "spring",
        "laravel",
        "rails",
        "asp.net",
        ".net",
        "tailwind css",
        "tailwind",
        "bootstrap",
        "vite",
    ],
    "libraries": [
        "tensorflow",
        "keras",
        "pytorch",
        "scikit-learn",
        "sklearn",
        "xgboost",
        "lightgbm",
        "catboost",
        "pandas",
        "numpy",
        "matplotlib",
        "seaborn",
        "plotly",
        "opencv",
        "langchain",
        "nltk",
        "spacy",
        "transformers",
        "hugging face",
        "jax",
        "optuna",
        "jupyter",
        "scrapy",
        "beautifulsoup",
        "requests",
        "graphql",
        "redux",
        "zustand",
        "react query",
        "webpack",
    ],
    "tools": [
        "git",
        "github",
        "gitlab",
        "docker",
        "kubernetes",
        "jenkins",
        "terraform",
        "ansible",
        "ci/cd",
        "jira",
        "postman",
        "linux",
        "ubuntu",
        "airflow",
        "mlflow",
        "celery",
        "pytest",
        "jest",
        "selenium",
        "figma",
        "slack",
        "notion",
        "vs code",
        "intellij",
        "vscode",
        "docker compose",
        "helm",
        "prometheus",
        "grafana",
    ],
    "cloud_platforms": [
        "aws",
        "amazon web services",
        "azure",
        "gcp",
        "google cloud",
        "google cloud platform",
        "heroku",
        "vercel",
        "netlify",
        "firebase",
        "cloudflare",
        "render",
        "lambda",
        "ec2",
        "s3",
        "dynamodb",
    ],
    "databases": [
        "postgresql",
        "postgres",
        "mysql",
        "sqlite",
        "mongodb",
        "redis",
        "elasticsearch",
        "sql server",
        "oracle",
        "cassandra",
        "neo4j",
        "clickhouse",
        "snowflake",
        "bigquery",
        "dynamodb",
        "mariadb",
    ],
}

_SOFT_SKILLS = [
    "communication",
    "teamwork",
    "team player",
    "collaboration",
    "collaborative",
    "leadership",
    "problem solving",
    "problem-solving",
    "analytical",
    "adaptability",
    "time management",
    "self-motivated",
    "self starter",
    "ownership",
    "mentoring",
    "attention to detail",
    "critical thinking",
    "creativity",
    "agile",
    "fast learner",
    "stakeholder",
    "cross-functional",
]

_EDUCATION_TERMS = [
    "bachelor",
    "b.tech",
    "b.e.",
    "master",
    "m.tech",
    "m.sc",
    "m.c.a",
    "b.c.a",
    "ph.d",
    "phd",
    "doctorate",
    "degree",
    "engineering",
    "computer science",
    "related field",
]

_CERTIFICATION_TERMS = [
    "aws certified",
    "aws certification",
    "azure certified",
    "azure certification",
    "google cloud certified",
    "gcp certified",
    "pmp",
    "scrum master",
    "certified kubernetes",
    "cka",
    "ckad",
    "tensorflow developer",
    "hugging face certification",
    "databricks certified",
    "snowflake certified",
    "mongodb certification",
    "red hat certified",
    "cisco certified",
    "comptia",
]

# Rough title keywords -> normalized title hints, checked against the first
# two pages worth of text.
_TITLE_HINTS = [
    "machine learning engineer",
    "ml engineer",
    "data scientist",
    "data engineer",
    "software engineer",
    "software developer",
    "full stack engineer",
    "full stack developer",
    "frontend engineer",
    "front-end engineer",
    "frontend developer",
    "backend engineer",
    "back-end engineer",
    "backend developer",
    "ai engineer",
    "artificial intelligence engineer",
    "devops engineer",
    "cloud engineer",
    "mobile developer",
    "python developer",
    "react developer",
    "product manager",
    "research engineer",
]

# Section headers used to separate "what you will do" from "what we require".
_RESPONSIBILITY_SECTION_HINTS = [
    "responsibilities",
    "what you will do",
    "what you'll do",
    "role overview",
    "about the role",
    "job description",
    "key responsibilities",
    "your day to day",
    "you will",
    "you'll",
]
_REQUIREMENT_SECTION_HINTS = [
    "requirements",
    "qualifications",
    "what we look for",
    "what you need",
    "must have",
    "required",
    "minimum qualifications",
    "who you are",
    "skills & experience",
    "skills and experience",
    "we are looking for",
]
_PREFERRED_SECTION_HINTS = [
    "preferred",
    "nice to have",
    "plus",
    "bonus",
    "good to have",
    "desired",
    "would be a plus",
]

_YEARS_RE = re.compile(r"(\d{1,2})\s*(?:\+|\b)?\s*(?:to|-|–)\s*\d{1,2}\s*\+?\s*(?:years?|yrs?)", re.I)
_YEARS_RE_SIMPLE = re.compile(r"(\d{1,2})\s*(?:\+|to|-|–)\s*(?:years?|yrs?)|\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)", re.I)


class JDAnalyzer:
    """Extracts structured requirements from job description text."""

    def analyze(self, text: str) -> JDAnalysis:
        sections = _split_sections(text)
        matched = self._match_catalog(text)
        responsibilities = self._extract_responsibilities(sections)

        required_experience = _find_experience(sections["requirements"])
        preferred_experience = _find_experience(sections["preferred"])

        required_skills, preferred_skills = _split_required_preferred(
            matched, sections
        )

        return JDAnalysis(
            title_hints=_find_title_hints(text),
            required_skills=required_skills,
            preferred_skills=preferred_skills,
            programming_languages=matched.get("programming_languages", []),
            frameworks=matched.get("frameworks", []),
            libraries=matched.get("libraries", []),
            tools=matched.get("tools", []),
            cloud_platforms=matched.get("cloud_platforms", []),
            databases=matched.get("databases", []),
            responsibilities=responsibilities,
            required_experience=required_experience,
            preferred_experience=preferred_experience,
            education_requirements=_match_terms(text, _EDUCATION_TERMS),
            certifications=_match_terms(text, _CERTIFICATION_TERMS),
            soft_skills=_match_terms(text, _SOFT_SKILLS),
            keywords=_collect_keywords(text),
        )

    def _match_catalog(self, text: str) -> dict[str, list[str]]:
        result: dict[str, list[str]] = {}
        for category, terms in _SKILL_CATALOG.items():
            matched = [term for term in terms if _contains_term(text, term)]
            result[category] = _dedup_terms(matched)
        return result

    def _extract_responsibilities(self, sections: dict[str, str]) -> list[str]:
        raw = sections["responsibilities"]
        lines = []
        for line in re.split(r"[\n•▪·;]", raw):
            line = re.sub(r"^[\s\-*•·◦▪]+", "", line).strip()
            if not line or len(line) < 4 or _looks_like_header(line):
                continue
            if not re.match(r"^[A-Za-z]", line):
                continue
            if line not in lines:
                lines.append(line)
        return lines[:12]

    def _catalog_for_skill(self, skill: str) -> str | None:
        for category, terms in _SKILL_CATALOG.items():
            if any(_terms_equal(skill, term) for term in terms):
                return category
        return None


def _split_sections(text: str) -> dict[str, str]:
    """Split the JD text into responsibilities / requirements / preferred / body.

    Headers are detected case-insensitively on their own line. When no section
    headers are present the whole text becomes the body and nothing is
    classified as preferred.
    """
    lines = text.splitlines()
    current = "body"
    sections: dict[str, str] = {"responsibilities": "", "requirements": "", "preferred": "", "body": ""}
    for line in lines:
        stripped = line.strip()
        lowered = stripped.lower()
        hint = _classify_header(lowered)
        if hint and _looks_like_header(stripped) and len(stripped) < 80:
            current = hint
            continue
        if current == "body" and len(stripped) > 80:
            current = "body"
        sections[current] += stripped + "\n"
    return sections


def _classify_header(lowered: str) -> str | None:
    if any(h in lowered for h in _PREFERRED_SECTION_HINTS):
        return "preferred"
    if any(h in lowered for h in _REQUIREMENT_SECTION_HINTS):
        return "requirements"
    if any(h in lowered for h in _RESPONSIBILITY_SECTION_HINTS):
        return "responsibilities"
    return None


def _looks_like_header(line: str) -> bool:
    """Heuristic: a header is short, capitalized, and free of closing punct."""
    if not line or len(line) > 80:
        return False
    if line.endswith((".", ",", ":", ";")) and line.count(" ") < 3:
        return True
    return line[0].isupper() and not line.rstrip().endswith((".", ",", ";", ":", ")"))


def _find_experience(text: str) -> str:
    if not text:
        return ""
    simple = _YEARS_RE_SIMPLE.findall(text)
    spans = [int(y or m) for y, m in simple if (y or m)]
    if spans:
        lo = min(spans)
        hi = max(spans)
        return f"{lo}" if lo == hi else f"{lo}-{hi}"
    return ""


def _split_required_preferred(
    matched: dict[str, list[str]], sections: dict[str, str]
) -> tuple[list[str], list[str]]:
    preferred_text = sections["preferred"].lower()
    preferred: list[str] = []
    required: list[str] = []
    for category in _SKILL_CATALOG:
        for term in matched[category]:
            if _contains_term(preferred_text, term):
                preferred.append(_display_name(term))
            else:
                required.append(_display_name(term))
    return required, preferred


def _dedup_terms(terms: list[str]) -> list[str]:
    """Drop a term when a longer matched term in the same category subsumes it.

    Prevents pairs like React/React.js or Node/Node.js from appearing twice.
    """
    if len(terms) < 2:
        return terms
    normalized = {term: _normalize_term(term) for term in terms}
    kept: list[str] = []
    for term in terms:
        key = normalized[term]
        if any(key != other and key in other and len(key) < len(other) for other in normalized.values()):
            continue
        kept.append(term)
    return kept


def _match_terms(text: str, terms: Sequence[str]) -> list[str]:
    return [term for term in terms if _contains_term(text, term)]


def _contains_term(text: str, term: str) -> bool:
    after = _TERM_AFTER_EXTENDED if ("+" in term or "#" in term) else _TERM_AFTER
    pattern = _TERM_PATTERN.format(term=re.escape(term), after=after)
    return re.search(pattern, text, re.I) is not None


def _terms_equal(a: str, b: str) -> bool:
    return _normalize_term(a) == _normalize_term(b)


def _normalize_term(term: str) -> str:
    return re.sub(r"[^a-z0-9]", "", term.lower())


def _display_name(term: str) -> str:
    return term


def catalog_category(skill: str) -> str | None:
    """Return the skill catalog category a skill belongs to, if any."""
    for category, terms in _SKILL_CATALOG.items():
        if any(_terms_equal(skill, term) for term in terms):
            return category
    return None


def _find_title_hints(text: str) -> list[str]:
    head = text[:1200].lower()
    return [title for title in _TITLE_HINTS if title in head]


def _collect_keywords(text: str) -> list[str]:
    """Return the recognized catalog terms plus prominent soft skills."""
    keywords: set[str] = set()
    for terms in _SKILL_CATALOG.values():
        keywords.update(term for term in terms if _contains_term(text, term))
    keywords.update(term for term in _SOFT_SKILLS if _contains_term(text, term))
    return sorted(keywords)


def get_jd_analyzer() -> JDAnalyzer:
    """Return the process-wide JD analyzer."""
    return JDAnalyzer()
