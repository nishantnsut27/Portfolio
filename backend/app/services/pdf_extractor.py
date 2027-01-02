"""Job description document extraction.

`DocumentExtractor` is the storage-agnostic interface for turning an uploaded
document into normalized text. The current implementation reads PDFs: PyMuPDF (`fitz`) is primary with pdfplumber as fallback, so a file that trips
one library still yields a report. DOCX/TXT extractors can be added later by
implementing the interface without touching the pipeline.
"""

import io
import logging
import re
from abc import ABC, abstractmethod
from pathlib import Path

from app.core.config import settings
from app.exceptions.recruiter_errors import (
    RecruiterExtractionError,
    RecruiterUnsupportedTypeError,
    RecruiterUploadError,
)
from app.models.recruiter import DocumentExtraction, ExtractionMetadata

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".pdf"}
_PDF_MAGIC = b"%PDF-"


class DocumentExtractor(ABC):
    """Interface for reading a document into normalized text."""

    @abstractmethod
    def extract(self, content: bytes, filename: str) -> DocumentExtraction:
        """Return normalized text extracted from `content`, or raise."""


class PDFExtractor(DocumentExtractor):
    """Validates and extracts text from a PDF, with a two-library fallback."""

    def validate(self, content: bytes, filename: str) -> None:
        """Reject files that are not readable, non-empty PDFs."""
        extension = Path(filename).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise RecruiterUnsupportedTypeError(
                f"Unsupported file type '{extension or 'none'}'. Only PDF files are supported."
            )
        if not content or not content.strip():
            raise RecruiterUploadError("The uploaded file is empty.")
        if not content.startswith(_PDF_MAGIC):
            raise RecruiterUploadError("The uploaded file is not a valid PDF.")

    def extract(self, content: bytes, filename: str) -> DocumentExtraction:
        self.validate(content, filename)
        import pymupdf
        try:
            with pymupdf.open(stream=content, filetype="pdf") as doc:
                if not doc.is_pdf or doc.needs_pass or not doc.page_count:
                    raise RecruiterExtractionError("Choose an unlocked PDF containing text.")
        except (RuntimeError, ValueError) as exc:
            raise RecruiterExtractionError("Unreadable PDF.") from exc
        for method in (self._extract_with_pymupdf, self._extract_with_pdfplumber):
            try:
                return method(content, filename)
            except Exception:
                logger.warning("Could not read PDF using %s", method.__name__)
        raise RecruiterExtractionError(
            "Could not read the PDF. It may be password-protected, scanned, "
            "or corrupted."
        )

    @staticmethod
    def _extract_with_pdfplumber(content: bytes, filename: str) -> DocumentExtraction:
        import pdfplumber

        max_pages = settings.recruiter_max_pages
        pages_processed = 0
        chunks: list[str] = []
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            page_count = len(pdf.pages)
            for page in pdf.pages[:max_pages]:
                pages_processed += 1
                text = page.extract_text() or ""
                if text.strip():
                    chunks.append(text)
                    if sum(map(len, chunks)) > settings.recruiter_max_jd_chars:
                        break
        if not chunks:
            raise RecruiterExtractionError("No text found in the PDF (scanned image?).")
        return DocumentExtraction(
            filename=filename,
            page_count=page_count,
            text=_normalize_text("\n".join(chunks)),
            metadata=ExtractionMetadata(
                pages_processed=pages_processed, method="pdfplumber"
            ),
        )

    @staticmethod
    def _extract_with_pymupdf(content: bytes, filename: str) -> DocumentExtraction:
        import fitz

        max_pages = settings.recruiter_max_pages
        pages_processed = 0
        chunks: list[str] = []
        with fitz.open(stream=content, filetype="pdf") as doc:
            page_count = doc.page_count
            for index in range(min(page_count, max_pages)):
                page = doc[index]
                pages_processed += 1
                text = page.get_text("text") or ""
                if text.strip():
                    chunks.append(text)
                    if sum(map(len, chunks)) > settings.recruiter_max_jd_chars:
                        break
        if not chunks:
            raise RecruiterExtractionError("No text found in the PDF (scanned image?).")
        return DocumentExtraction(
            filename=filename,
            page_count=page_count,
            text=_normalize_text("\n".join(chunks)),
            metadata=ExtractionMetadata(
                pages_processed=pages_processed, method="pymupdf"
            ),
        )


def _normalize_text(text: str) -> str:
    """Collapse repeated whitespace while preserving paragraph breaks."""
    text = text.replace("\x00", "")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r" *\r?\n *", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()
