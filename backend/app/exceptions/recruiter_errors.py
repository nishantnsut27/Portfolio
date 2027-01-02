"""Recruiter mode exception hierarchy.

Internal exceptions raised by the recruiter service layer. Each maps a distinct
failure (invalid upload, unreadable PDF) to a meaningful, typed error so routes
stay thin and only translate exceptions to status codes.
"""


class RecruiterError(Exception):
    """Base class for all recruiter layer errors."""


class RecruiterUploadError(RecruiterError):
    """The uploaded file is missing, wrong type, too large, or empty."""


class RecruiterFileTooLargeError(RecruiterUploadError):
    """The uploaded file exceeds the configured size limit (HTTP 413)."""


class RecruiterUnsupportedTypeError(RecruiterUploadError):
    """The uploaded file is not an allowed document type (HTTP 415)."""


class RecruiterExtractionError(RecruiterError):
    """The document could not be read into text."""
