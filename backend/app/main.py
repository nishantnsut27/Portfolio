"""Application entrypoint.

Wires together logging, configuration, middleware, global exception
handlers, and the aggregated router.
Run with: uvicorn app.main:app --reload
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.core.guard import RequestLimits
from app.core.logging import get_logger, setup_logging
from app.exceptions.handlers import (
    http_exception_handler,
    unhandled_exception_handler,
    validation_error_handler,
)
from app.routes import api_router
from app.schemas.responses import RootResponse
from app.services.candidate_loader import get_candidate_loader

setup_logging()

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s v%s", settings.app_name, settings.api_version)
    get_candidate_loader().get_candidate()
    yield
    logger.info("Shutting down %s", settings.app_name)


app = FastAPI(
    title=settings.app_name,
    version=settings.api_version,
    description="Public portfolio assistant for Nishant Raj.",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(RequestLimits)

# CORS: allow the React (Vite) frontend to call this API from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "HEAD", "POST", "DELETE"],
    allow_headers=["Content-Type"],
)

# Global exception handlers — every error returns a consistent JSON envelope.
app.add_exception_handler(RequestValidationError, validation_error_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)

# Register all feature routers through the aggregated router.
app.include_router(api_router)


@app.get("/", response_model=RootResponse)
def read_root() -> RootResponse:
    """Root endpoint describing the running service."""
    return RootResponse(message="AI Portfolio Backend Running")
