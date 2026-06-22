"""
Embeddings router — generate vector embeddings via IBM Slate.

Endpoints:
  POST /api/v1/embeddings/generate    — embed a list of texts
  POST /api/v1/embeddings/similarity  — compute cosine similarity between two texts
  GET  /api/v1/embeddings/models      — list available embedding models
"""

import math
from typing import List, Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
import structlog

from config import Settings
from models.schemas import EmbeddingRequest, EmbeddingResponse
from services.rag_service import EmbeddingService

log = structlog.get_logger()
router = APIRouter()
settings = Settings()

# Module-level singleton
_embedder = EmbeddingService()


# ---------------------------------------------------------------------------
# Additional request / response schemas local to this router
# ---------------------------------------------------------------------------


class SimilarityRequest(BaseModel):
    """Compute cosine similarity between two pieces of text."""

    text_a: str = Field(..., min_length=1, description="First text")
    text_b: str = Field(..., min_length=1, description="Second text")


class SimilarityResponse(BaseModel):
    similarity: float = Field(..., description="Cosine similarity in [0, 1]")
    text_a_preview: str
    text_b_preview: str
    model: str


class ModelInfo(BaseModel):
    model_id: str
    description: str
    dimensions: int
    provider: str


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------


def _cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
    """Compute cosine similarity between two unit vectors."""
    if len(vec_a) != len(vec_b):
        raise ValueError("Embedding dimensions do not match")
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    mag_a = math.sqrt(sum(a ** 2 for a in vec_a))
    mag_b = math.sqrt(sum(b ** 2 for b in vec_b))
    if mag_a == 0 or mag_b == 0:
        return 0.0
    return round(dot / (mag_a * mag_b), 6)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post(
    "/generate",
    response_model=EmbeddingResponse,
    summary="Generate Embeddings",
    description=(
        "Embed one or more texts using the configured IBM Slate model "
        "(or hash fallback in development mode). "
        "Maximum 100 texts per request."
    ),
)
async def generate_embeddings(request: EmbeddingRequest):
    """Generate vector embeddings for a list of texts."""
    if len(request.texts) > 100:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Maximum 100 texts per request. Split into batches for larger inputs.",
        )

    # Filter out empty strings
    texts = [t.strip() for t in request.texts]
    empty_indices = [i for i, t in enumerate(texts) if not t]
    if empty_indices:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Empty texts found at indices: {empty_indices}. All texts must be non-empty.",
        )

    try:
        embeddings = await _embedder.embed(texts)
    except Exception as e:
        log.error("Embedding generation error", error=str(e), count=len(texts))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Embedding service temporarily unavailable. Please try again.",
        )

    # Rough token estimate: ~0.75 words per token, ~5 chars per word
    total_tokens = sum(max(1, len(t) // 4) for t in texts)

    return EmbeddingResponse(
        embeddings=embeddings,
        model=_embedder.model_name,
        token_count=total_tokens,
    )


@router.post(
    "/similarity",
    response_model=SimilarityResponse,
    summary="Text Similarity",
    description="Compute cosine similarity between two texts using the embedding model.",
)
async def compute_similarity(request: SimilarityRequest):
    """
    Embed two texts and return their cosine similarity score.

    A score of 1.0 means identical meaning; 0.0 means orthogonal/unrelated.
    """
    try:
        embeddings = await _embedder.embed([request.text_a, request.text_b])
    except Exception as e:
        log.error("Similarity embedding failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Embedding service temporarily unavailable.",
        )

    similarity = _cosine_similarity(embeddings[0], embeddings[1])

    return SimilarityResponse(
        similarity=similarity,
        text_a_preview=request.text_a[:120],
        text_b_preview=request.text_b[:120],
        model=_embedder.model_name,
    )


@router.get(
    "/models",
    response_model=List[ModelInfo],
    summary="List Embedding Models",
    description="Return metadata about available embedding models.",
)
async def list_models():
    """Return information about the configured and available embedding models."""
    models = [
        ModelInfo(
            model_id=settings.GRANITE_EMBEDDING_MODEL,
            description="IBM Slate 125M English Retriever — high-quality semantic embeddings for RAG",
            dimensions=768,
            provider="IBM WatsonX",
        ),
        ModelInfo(
            model_id="hash-fallback",
            description="Deterministic SHA-256 hash embeddings (development only — not semantically meaningful)",
            dimensions=384,
            provider="Local",
        ),
    ]
    return models
