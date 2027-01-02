"""Candidate knowledge base exception hierarchy.

Typed errors raised by the knowledge base loader. They map concrete failure
modes (missing files, invalid JSON, failed validation) so callers can react
precisely without inspecting file contents or SDK details.
"""


class KnowledgeBaseError(Exception):
    """Base class for all knowledge base loader errors."""


class KnowledgeFileMissingError(KnowledgeBaseError):
    """A required knowledge base file does not exist."""


class KnowledgeParseError(KnowledgeBaseError):
    """A knowledge base file is empty or contains invalid JSON."""


class KnowledgeValidationError(KnowledgeBaseError):
    """Knowledge base data failed model validation (types, required fields)."""
