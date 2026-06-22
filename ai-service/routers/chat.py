"""
Chat router — IBM Granite chat with RAG integration and SSE streaming.

Endpoints:
  POST /api/v1/chat/complete         — blocking chat completion
  POST /api/v1/chat/stream           — Server-Sent Events streaming
  POST /api/v1/chat/analyze/waste    — AI waste analysis
  POST /api/v1/chat/analyze/carbon   — AI carbon footprint insights
"""

import json
import time
import asyncio
from typing import AsyncGenerator, List

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
import structlog

from models.schemas import (
    ChatRequest,
    ChatResponse,
    SourceDocument,
    CarbonInsightRequest,
    WasteAnalysisRequest,
    MessageRole,
)
from services.granite_service import GraniteService
from services.rag_service import RAGService

log = structlog.get_logger()
router = APIRouter()

# Module-level singletons — initialised once per worker process
granite = GraniteService()
rag_service = RAGService()

# Similarity threshold slightly relaxed relative to the stored default so
# that the chat endpoint is more inclusive than a direct RAG query.
_CHAT_SIMILARITY_THRESHOLD = 0.65


def _last_user_message(request: ChatRequest) -> str | None:
    """Return the most recent USER-role message content, or None."""
    for msg in reversed(request.messages):
        if msg.role == MessageRole.USER:
            return msg.content
    return None


# ---------------------------------------------------------------------------
# Non-streaming chat
# ---------------------------------------------------------------------------


@router.post(
    "/complete",
    response_model=ChatResponse,
    summary="Complete Chat Response",
    description="Return a full (non-streaming) AI response, optionally using RAG context.",
)
async def chat_complete(request: ChatRequest):
    """Blocking chat completion with optional RAG retrieval."""
    start_time = time.monotonic()

    # RAG retrieval
    source_docs: List[SourceDocument] = []
    if request.use_rag:
        last_user_msg = _last_user_message(request)
        if last_user_msg:
            try:
                source_docs = await rag_service.query(
                    query_text=last_user_msg,
                    top_k=5,
                    similarity_threshold=_CHAT_SIMILARITY_THRESHOLD,
                )
                log.info("RAG retrieved", docs=len(source_docs), session=request.session_id)
            except Exception as e:
                log.warning("RAG query failed — proceeding without context", error=str(e))

    # LLM generation
    try:
        result = await granite.generate(
            messages=request.messages,
            context_docs=source_docs if source_docs else None,
            temperature=request.temperature,
            max_tokens=request.max_tokens,
        )
    except Exception as e:
        log.error("Granite generation error", error=str(e), session=request.session_id)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI generation service is temporarily unavailable. Please try again.",
        )

    return ChatResponse(
        session_id=request.session_id,
        content=result["content"],
        source_documents=source_docs,
        token_count=result["token_count"],
        latency_ms=result["latency_ms"],
        model_used=result["model_used"],
    )


# ---------------------------------------------------------------------------
# Streaming chat (SSE)
# ---------------------------------------------------------------------------


@router.post(
    "/stream",
    summary="Streaming Chat Response (SSE)",
    description=(
        "Returns a Server-Sent Events stream. "
        "Event types: `sources` (JSON array), `token` (text fragment), `done` (completion metadata)."
    ),
    responses={
        200: {
            "content": {"text/event-stream": {}},
            "description": "SSE stream of chat tokens.",
        }
    },
)
async def chat_stream(request: ChatRequest):
    """Streaming chat completion via Server-Sent Events."""

    # Retrieve context documents before opening the stream so the first
    # `sources` event arrives promptly.
    source_docs: List[SourceDocument] = []
    if request.use_rag:
        last_user_msg = _last_user_message(request)
        if last_user_msg:
            try:
                source_docs = await rag_service.query(
                    query_text=last_user_msg,
                    top_k=5,
                    similarity_threshold=_CHAT_SIMILARITY_THRESHOLD,
                )
            except Exception as e:
                log.warning("RAG query failed during stream — no context", error=str(e))

    async def generate_events() -> AsyncGenerator[str, None]:
        # 1. Emit source documents (if any) as the first event
        if source_docs:
            docs_payload = [
                {
                    "document_id": d.document_id,
                    "chunk_id": d.chunk_id,
                    "filename": d.filename,
                    "content_preview": d.content_preview,
                    "similarity_score": d.similarity_score,
                    "page_number": d.page_number,
                }
                for d in source_docs
            ]
            yield f"event: sources\ndata: {json.dumps(docs_payload)}\n\n"

        # 2. Stream content tokens
        token_count = 0
        try:
            async for token in granite.stream(
                messages=request.messages,
                context_docs=source_docs if source_docs else None,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            ):
                token_count += 1
                yield f"event: token\ndata: {json.dumps({'text': token})}\n\n"
        except Exception as e:
            log.error("Streaming error", error=str(e), session=request.session_id)
            error_msg = "\n\n[Error: AI service temporarily unavailable. Please try again.]"
            yield f"event: token\ndata: {json.dumps({'text': error_msg})}\n\n"

        # 3. Completion event
        yield (
            f"event: done\n"
            f"data: {json.dumps({'token_count': token_count, 'session_id': request.session_id})}\n\n"
        )

    return StreamingResponse(
        generate_events(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # disable nginx buffering
        },
    )


# ---------------------------------------------------------------------------
# Specialised analysis endpoints
# ---------------------------------------------------------------------------


@router.post(
    "/analyze/waste",
    summary="AI Waste Analysis",
    description="Classify waste categories, calculate environmental impact, and generate recycling recommendations.",
)
async def analyze_waste(request: WasteAnalysisRequest):
    """AI-powered waste data analysis with classification and disposal guidance."""
    try:
        result = await granite.generate_waste_analysis(request)
        return {
            "success": True,
            "data": {
                "content": result["content"],
                "token_count": result["token_count"],
                "latency_ms": result["latency_ms"],
                "model_used": result["model_used"],
            },
        }
    except Exception as e:
        log.error("Waste analysis failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Waste analysis service temporarily unavailable.",
        )


@router.post(
    "/analyze/carbon",
    summary="Carbon Footprint Insights",
    description="Generate AI narrative insights, prioritised recommendations, and SDG alignment for a carbon report.",
)
async def analyze_carbon(request: CarbonInsightRequest):
    """Generate AI insights and recommendations for a campus carbon footprint report."""
    try:
        result = await granite.generate_carbon_insights(request)
        return {
            "success": True,
            "data": {
                "content": result["content"],
                "token_count": result["token_count"],
                "latency_ms": result["latency_ms"],
                "model_used": result["model_used"],
            },
        }
    except Exception as e:
        log.error("Carbon insight generation failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Carbon insight service temporarily unavailable.",
        )
