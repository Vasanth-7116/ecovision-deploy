"""
EcoVision AI — Python FastAPI Microservice
Provides IBM Granite LLM, RAG pipeline, and embedding services.
"""

import structlog
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import time

from config import Settings
from routers import chat, embeddings, rag, metrics, vision
from services.chroma_service import ChromaService

log = structlog.get_logger()
settings = Settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: startup and shutdown."""
    log.info("EcoVision AI Service starting...", version="1.0.0")
    # Initialize ChromaDB collection
    chroma = ChromaService()
    await chroma.initialize()
    log.info("ChromaDB initialized", collection=settings.CHROMA_COLLECTION_NAME)
    yield
    log.info("EcoVision AI Service shutting down...")


app = FastAPI(
    title="EcoVision AI Service",
    description="IBM Granite-powered sustainability AI service with RAG pipeline",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request timing middleware
@app.middleware("http")
async def add_timing_header(request: Request, call_next):
    start = time.monotonic()
    response = await call_next(request)
    duration = (time.monotonic() - start) * 1000
    response.headers["X-Process-Time-Ms"] = str(round(duration, 2))
    return response


# API key auth middleware
@app.middleware("http")
async def verify_api_key(request: Request, call_next):
    exempt_paths = ["/", "/health", "/docs", "/redoc", "/openapi.json"]
    if request.url.path in exempt_paths:
        return await call_next(request)
    api_key = request.headers.get("X-API-Key")
    if api_key != settings.API_KEY:
        return JSONResponse(status_code=401, content={"error": "Invalid API key"})
    return await call_next(request)


# Routers
app.include_router(chat.router, prefix="/api/v1/chat", tags=["Chat"])
app.include_router(embeddings.router, prefix="/api/v1/embeddings", tags=["Embeddings"])
app.include_router(rag.router, prefix="/api/v1/rag", tags=["RAG"])
app.include_router(metrics.router, prefix="/api/v1/metrics", tags=["Metrics"])
app.include_router(vision.router, prefix="/api/v1/vision", tags=["Vision"])


@app.get("/", summary="Root", tags=["Health"])
async def root():
    """Service root — returns basic service metadata."""
    return {
        "service": "EcoVision AI",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
    }


@app.get("/health", summary="Health Check", tags=["Health"])
async def health():
    """Health check endpoint — returns service health and model info."""
    return {
        "status": "healthy",
        "model": settings.GRANITE_MODEL_ID,
        "embedding_model": settings.GRANITE_EMBEDDING_MODEL,
        "chroma_host": f"{settings.CHROMA_HOST}:{settings.CHROMA_PORT}",
    }
