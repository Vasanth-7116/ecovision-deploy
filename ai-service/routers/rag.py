"""
RAG router — document ingestion, vector search, and collection management.

Endpoints:
  POST   /api/v1/rag/ingest             — ingest pre-chunked document
  POST   /api/v1/rag/ingest/raw         — ingest raw text (auto-chunk)
  POST   /api/v1/rag/query              — semantic search with optional answer generation
  DELETE /api/v1/rag/documents/{doc_id} — remove all chunks for a document
  GET    /api/v1/rag/stats              — ChromaDB collection statistics
"""

from typing import List, Optional

from fastapi import APIRouter, HTTPException, Path, status
from pydantic import BaseModel, Field
import structlog

from models.schemas import (
    DocumentIngestRequest,
    DocumentIngestResponse,
    RAGQueryRequest,
    RAGQueryResponse,
    SourceDocument,
    DeleteDocumentResponse,
    CollectionStatsResponse,
    ChatMessage,
    MessageRole,
)
from services.rag_service import RAGService
from services.granite_service import GraniteService

log = structlog.get_logger()
router = APIRouter()

# Module-level singletons
rag_service = RAGService()
granite = GraniteService()


# ---------------------------------------------------------------------------
# Additional schemas local to this router
# ---------------------------------------------------------------------------


class RawIngestRequest(BaseModel):
    """Ingest raw text that will be auto-chunked by the service."""

    document_id: str = Field(..., description="Globally unique document identifier")
    filename: str = Field(..., description="Original filename")
    text: str = Field(..., min_length=1, description="Full raw document text")
    metadata: dict = Field(default_factory=dict, description="Additional metadata")


# ---------------------------------------------------------------------------
# Document ingestion
# ---------------------------------------------------------------------------


@router.post(
    "/ingest",
    response_model=DocumentIngestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest Pre-chunked Document",
    description=(
        "Store a pre-split document in ChromaDB. "
        "Use this endpoint when the caller has already chunked the document."
    ),
)
async def ingest_document(request: DocumentIngestRequest):
    """
    Embed and store pre-chunked document text in the ChromaDB vector store.

    Existing chunks for the same *document_id* are overwritten (upsert semantics).
    """
    if not request.chunks:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="chunks list must not be empty.",
        )

    try:
        result = await rag_service.ingest_document(request)
        log.info(
            "Document ingested",
            document_id=request.document_id,
            chunks_stored=result.chunks_stored,
        )
        return result
    except Exception as e:
        log.error("Document ingestion failed", error=str(e), document_id=request.document_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document ingestion failed: {str(e)}",
        )


@router.post(
    "/ingest/raw",
    response_model=DocumentIngestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest Raw Text (Auto-chunk)",
    description=(
        "Provide raw document text and let the service split it into overlapping chunks "
        "before embedding and storing in ChromaDB."
    ),
)
async def ingest_raw_document(request: RawIngestRequest):
    """
    Auto-chunk raw text and ingest into the vector store.

    Chunk size and overlap are controlled by the service configuration
    (CHUNK_SIZE and CHUNK_OVERLAP environment variables).
    """
    # Chunk the raw text
    chunks = rag_service.chunk_document(request.text)
    if not chunks:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Text produced zero chunks after splitting. Ensure the text is non-empty.",
        )

    ingest_request = DocumentIngestRequest(
        document_id=request.document_id,
        filename=request.filename,
        chunks=chunks,
        metadata=request.metadata,
    )

    try:
        result = await rag_service.ingest_document(ingest_request)
        log.info(
            "Raw document ingested",
            document_id=request.document_id,
            chunks_created=len(chunks),
            chunks_stored=result.chunks_stored,
        )
        return result
    except Exception as e:
        log.error("Raw document ingestion failed", error=str(e), document_id=request.document_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document ingestion failed: {str(e)}",
        )


# ---------------------------------------------------------------------------
# RAG query
# ---------------------------------------------------------------------------


@router.post(
    "/query",
    response_model=RAGQueryResponse,
    summary="Semantic Search + Optional Answer",
    description=(
        "Perform vector similarity search against the document store. "
        "Optionally generate an AI answer grounded in the retrieved context."
    ),
)
async def rag_query(request: RAGQueryRequest):
    """
    Search ChromaDB for relevant document chunks and optionally generate an answer.

    Set ``generate_answer=true`` to have IBM Granite synthesise an answer from
    the retrieved context. The response will include both ``results`` and ``answer``.
    """
    if not request.query.strip():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="query must not be blank.",
        )

    try:
        results = await rag_service.query(
            query_text=request.query,
            top_k=request.top_k,
            document_ids=request.document_ids,
            similarity_threshold=request.similarity_threshold,
        )
    except Exception as e:
        log.error("RAG query failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"RAG query failed: {str(e)}",
        )

    # Optionally generate a grounded answer
    answer: Optional[str] = None
    if request.generate_answer:
        try:
            context_note = ""
            if results:
                context_note = "\n\nRelevant documents have been retrieved from the knowledge base."
            messages = [
                ChatMessage(
                    role=MessageRole.USER,
                    content=request.query + context_note,
                )
            ]
            gen_result = await granite.generate(
                messages=messages,
                context_docs=results if results else None,
                temperature=0.3,
            )
            answer = gen_result["content"]
        except Exception as e:
            log.warning("Answer generation failed — returning results only", error=str(e))
            answer = "[Answer generation unavailable. Please review the retrieved documents above.]"

    return RAGQueryResponse(
        query=request.query,
        results=results,
        answer=answer,
    )


# ---------------------------------------------------------------------------
# Document management
# ---------------------------------------------------------------------------


@router.delete(
    "/documents/{document_id}",
    response_model=DeleteDocumentResponse,
    summary="Delete Document",
    description="Remove all vector chunks belonging to a specific document from the store.",
)
async def delete_document(
    document_id: str = Path(
        ...,
        description="The document_id used during ingestion",
        min_length=1,
    )
):
    """Delete all chunks for a document from ChromaDB."""
    try:
        chunks_deleted = await rag_service.delete_document(document_id)
        if chunks_deleted == 0:
            log.info("Delete requested but no chunks found", document_id=document_id)
        else:
            log.info("Document deleted", document_id=document_id, chunks=chunks_deleted)

        return DeleteDocumentResponse(
            document_id=document_id,
            chunks_deleted=chunks_deleted,
            success=True,
        )
    except Exception as e:
        log.error("Document deletion failed", document_id=document_id, error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Document deletion failed: {str(e)}",
        )


# ---------------------------------------------------------------------------
# Collection statistics
# ---------------------------------------------------------------------------


@router.get(
    "/stats",
    response_model=CollectionStatsResponse,
    summary="Collection Statistics",
    description="Return the number of stored chunks and ChromaDB availability status.",
)
async def collection_stats():
    """Return ChromaDB collection statistics."""
    try:
        stats = await rag_service.get_stats()
        return CollectionStatsResponse(**stats)
    except Exception as e:
        log.error("Failed to fetch collection stats", error=str(e))
        return CollectionStatsResponse(available=False)
