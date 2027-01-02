"""FastAPI dependency providers for the candidate knowledge base."""

from app.services.candidate_loader import CandidateLoader, get_candidate_loader


def get_candidate_service() -> CandidateLoader:
    """Expose the cached candidate loader to route handlers via Depends()."""
    return get_candidate_loader()
