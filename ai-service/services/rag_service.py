"""
RAG (Retrieval-Augmented Generation) pipeline service.

Responsibilities:
  - Text chunking with configurable size and overlap
  - Embedding generation (IBM Slate / hash fallback)
  - Orchestrating ChromaDB ingestion and retrieval
"""

import asyncio
import hashlib
import struct
from typing import List, Tuple, Optional
import structlog
from tenacity import retry, stop_after_attempt, wait_exponential

from config import Settings
from models.schemas import (
    SourceDocument,
    DocumentIngestRequest,
    DocumentIngestResponse,
)
from services.chroma_service import ChromaService

log = structlog.get_logger()
settings = Settings()


# ===========================================================================
# Embedding Service
# ===========================================================================


class EmbeddingService:
    """
    Generate text embeddings using IBM Slate via WatsonX.

    Falls back to deterministic hash-based embeddings when WatsonX is not
    configured (development/testing only — NOT for production use).
    """

    # Dimensionality produced by IBM Slate 125M
    IBM_SLATE_DIM = 768
    HASH_DIM = 384

    def __init__(self):
        self._model = None
        self._dim = self.HASH_DIM
        self._model_name = "hash-fallback"
        self._setup_embedding_model()

    def _setup_embedding_model(self) -> None:
        """Try to initialise the IBM Slate embedding model."""
        if not settings.WATSONX_API_KEY or not settings.WATSONX_PROJECT_ID:
            log.warning(
                "WatsonX credentials missing — hash embeddings active (dev mode). "
                "RAG similarity scores will not be meaningful."
            )
            return

        try:
            from ibm_watsonx_ai import Credentials
            from ibm_watsonx_ai.foundation_models import Embeddings

            credentials = Credentials(
                url=settings.WATSONX_URL,
                api_key=settings.WATSONX_API_KEY,
            )
            self._model = Embeddings(
                model_id=settings.GRANITE_EMBEDDING_MODEL,
                credentials=credentials,
                project_id=settings.WATSONX_PROJECT_ID,
            )
            self._dim = self.IBM_SLATE_DIM
            self._model_name = settings.GRANITE_EMBEDDING_MODEL
            log.info("IBM Slate embedding model initialised", model=self._model_name)
        except ImportError:
            log.warning("ibm-watsonx-ai not installed — hash embeddings active")
        except Exception as e:
            log.error("Failed to initialise IBM embedding model", error=str(e))

    @property
    def model_name(self) -> str:
        return self._model_name

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=8))
    async def embed(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for a list of texts.

        Batches are sent to IBM WatsonX when available; otherwise hash embeddings
        are returned instantly.
        """
        if not texts:
            return []

        if self._model is None:
            return [self._hash_embedding(t) for t in texts]

        try:
            # IBM Slate API is synchronous — run in thread pool
            result = await asyncio.to_thread(
                self._model.embed_documents,
                texts=texts,
            )
            if isinstance(result, list) and result:
                return result
            log.warning("Unexpected embedding response shape — falling back to hash")
            return [self._hash_embedding(t) for t in texts]
        except Exception as e:
            log.error("Embedding generation failed", error=str(e), texts_count=len(texts))
            # Fallback instead of raising so ingestion doesn't completely fail
            return [self._hash_embedding(t) for t in texts]

    def _hash_embedding(self, text: str, dim: int = HASH_DIM) -> List[float]:
        """
        Produce a deterministic unit-vector from SHA-256 of the text.

        Useful for local development; NOT semantically meaningful.
        """
        raw = hashlib.sha256(text.encode("utf-8")).digest()  # 32 bytes
        # Repeat to fill required dimension (dim * 4 bytes for floats)
        needed = dim * 4
        extended = (raw * (needed // 32 + 1))[:needed]
        floats = list(struct.unpack(f"{dim}f", extended))

        # L2-normalise
        magnitude = sum(x ** 2 for x in floats) ** 0.5
        if magnitude > 0:
            floats = [x / magnitude for x in floats]
        return floats

    async def embed_single(self, text: str) -> List[float]:
        """Convenience wrapper for embedding a single text."""
        results = await self.embed([text])
        return results[0]


# ===========================================================================
# Text Chunker
# ===========================================================================


class TextChunker:
    """
    Split documents into overlapping chunks for RAG ingestion.

    Uses word-boundary splitting (no external tokeniser dependency) so it
    works without tiktoken. For production you may swap to a tiktoken-based
    splitter for precise token-budget control.
    """

    def __init__(self, chunk_size: int = 512, overlap: int = 50):
        if overlap >= chunk_size:
            raise ValueError("overlap must be less than chunk_size")
        self.chunk_size = chunk_size
        self.overlap = overlap

    def chunk_text(self, text: str) -> List[Tuple[str, int, int]]:
        """
        Split *text* into (chunk_text, start_char, end_char) tuples.

        Word positions are approximate because word splitting loses exact
        whitespace, but are sufficient for metadata purposes.
        """
        words = text.split()
        if not words:
            return []

        chunks: List[Tuple[str, int, int]] = []
        step = self.chunk_size - self.overlap
        i = 0

        while i < len(words):
            chunk_words = words[i : i + self.chunk_size]
            chunk_str = " ".join(chunk_words)

            # Approximate char position
            start_char = len(" ".join(words[:i])) + (1 if i > 0 else 0)
            end_char = start_char + len(chunk_str)

            chunks.append((chunk_str, start_char, end_char))

            i += step
            # Avoid infinite loop on very small texts
            if step <= 0:
                break

        return chunks

    def chunk_texts_to_list(self, text: str) -> List[str]:
        """Convenience method — returns only the chunk strings."""
        return [c[0] for c in self.chunk_text(text)]

    @staticmethod
    def estimate_tokens(text: str) -> int:
        """
        Rough token estimate using the common 1 token ≈ 0.75 words heuristic.
        Suitable for logging/monitoring, not for hard token-budget enforcement.
        """
        return max(1, int(len(text.split()) / 0.75))


# ===========================================================================
# RAG Service
# ===========================================================================


class RAGService:
    """
    Orchestrates the full RAG pipeline:
      ingest  → chunk → embed → store in ChromaDB
      query   → embed → similarity search → return SourceDocuments
    """

    def __init__(self):
        self.chunker = TextChunker(
            chunk_size=settings.CHUNK_SIZE,
            overlap=settings.CHUNK_OVERLAP,
        )
        self.embedder = EmbeddingService()
        self.chroma = ChromaService()
        self._chroma_ready = False

    async def _ensure_chroma(self) -> None:
        """Lazily initialise ChromaDB on first use."""
        if not self._chroma_ready:
            await self.chroma.initialize()
            self._chroma_ready = True

    # ------------------------------------------------------------------
    # Ingestion
    # ------------------------------------------------------------------

    async def ingest_document(
        self,
        request: DocumentIngestRequest,
    ) -> DocumentIngestResponse:
        """
        Embed and store a pre-chunked document in ChromaDB.

        The caller is responsible for chunking — pass raw chunks via
        ``request.chunks``. Use ``chunk_document()`` if raw text is available.
        """
        await self._ensure_chroma()

        if not request.chunks:
            return DocumentIngestResponse(
                document_id=request.document_id,
                chunks_stored=0,
                embedding_model=self.embedder.model_name,
            )

        log.info(
            "Ingesting document",
            document_id=request.document_id,
            filename=request.filename,
            chunks=len(request.chunks),
        )

        # Generate embeddings (batched)
        embeddings = await self.embedder.embed(request.chunks)

        # Merge caller metadata with required fields
        metadata = {
            **request.metadata,
            "filename": request.filename,
            "document_id": request.document_id,
        }

        chunks_stored = await self.chroma.add_documents(
            document_id=request.document_id,
            chunks=request.chunks,
            embeddings=embeddings,
            metadata=metadata,
        )

        log.info(
            "Document ingestion complete",
            document_id=request.document_id,
            chunks_stored=chunks_stored,
        )

        return DocumentIngestResponse(
            document_id=request.document_id,
            chunks_stored=chunks_stored,
            embedding_model=self.embedder.model_name,
        )

    # ------------------------------------------------------------------
    # Retrieval
    # ------------------------------------------------------------------

    async def query(
        self,
        query_text: str,
        top_k: int = 5,
        document_ids: Optional[List[str]] = None,
        similarity_threshold: float = 0.7,
    ) -> List[SourceDocument]:
        """
        Embed *query_text* and retrieve the most similar document chunks.

        Returns an empty list when ChromaDB is unavailable or no results
        exceed *similarity_threshold*.
        """
        await self._ensure_chroma()

        query_embedding = await self.embedder.embed_single(query_text)

        results = await self.chroma.query(
            query_embedding=query_embedding,
            top_k=top_k,
            document_ids=document_ids,
            similarity_threshold=similarity_threshold,
        )

        log.info(
            "RAG query complete",
            results_returned=len(results),
            top_k=top_k,
            query_preview=query_text[:60],
        )
        return results

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def chunk_document(self, text: str) -> List[str]:
        """
        Split raw text into chunks using the configured chunker.

        Use this before calling ``ingest_document()`` when you have raw text
        rather than pre-split chunks.
        """
        return self.chunker.chunk_texts_to_list(text)

    async def delete_document(self, document_id: str) -> int:
        """Delete all chunks of a document from the vector store."""
        await self._ensure_chroma()
        return await self.chroma.delete_document(document_id)

    async def get_stats(self) -> dict:
        """Return collection statistics from ChromaDB."""
        await self._ensure_chroma()
        return await self.chroma.get_collection_stats()
