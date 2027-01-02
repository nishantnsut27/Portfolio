"""Health-check routes used by infrastructure and monitoring."""

from fastapi import APIRouter

from app.schemas.responses import HealthResponse

router = APIRouter(tags=["health"])


@router.head("/health", include_in_schema=False)
@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service health for load balancers and uptime checks."""
    return HealthResponse(status="healthy")
