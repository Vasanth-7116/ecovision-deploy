"""
ChromaDB vector database service for the RAG pipeline.
Manages async HTTP client, collection lifecycle, document storage, and similarity search.
"""

import asyncio
import structlog
from typing import List, Optional, Dict, Any

from config import Settings
from models.schemas import SourceDocument

log = structlog.get_logger()
settings = Settings()


class ChromaService:
    """
    Async wrapper around ChromaDB's HTTP client.

    One instance is created at application startup and reused across requests.
    If ChromaDB is unreachable the service degrades gracefully — all methods
    return empty results rather than raising exceptions.
    """

    def __init__(self):
        self._client = None
        self._collection = None
        self.collection_name = settings.CHROMA_COLLECTION_NAME

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    async def initialize(self) -> None:
        """
        Connect to ChromaDB and create/open the collection.

        Safe to call multiple times — idempotent if already initialised.
        """
        if self._collection is not None:
            return  # already initialised

        try:
            import chromadb

            self._client = await chromadb.AsyncHttpClient(
                host=settings.CHROMA_HOST,
                port=settings.CHROMA_PORT,
            )
            self._collection = await self._client.get_or_create_collection(
                name=self.collection_name,
                metadata={"hnsw:space": "cosine"},
            )
            count = await self._collection.count()
            log.info(
                "ChromaDB collection ready",
                name=self.collection_name,
                existing_documents=count,
            )
        except Exception as e:
            log.warning(
                "ChromaDB not available — RAG retrieval will be disabled",
                error=str(e),
                host=settings.CHROMA_HOST,
                port=settings.CHROMA_PORT,
            )
            self._client = None
            self._collection = None

    # ------------------------------------------------------------------
    # Write operations
    # ------------------------------------------------------------------

    async def add_documents(
        self,
        document_id: str,
        chunks: List[str],
        embeddings: List[List[float]],
        metadata: Optional[Dict[str, Any]] = None,
    ) -> int:
        """
        Store document chunks with pre-computed embeddings.

        Returns the number of chunks actually stored (0 if ChromaDB unavailable).
        """
        if not self._collection:
            log.warning("ChromaDB not initialised — skipping document ingestion")
            return 0

        if not chunks or not embeddings:
            return 0

        if len(chunks) != len(embeddings):
            raise ValueError(
                f"chunks ({len(chunks)}) and embeddings ({len(embeddings)}) length mismatch"
            )

        ids = [f"{document_id}_chunk_{i}" for i in range(len(chunks))]
        metadatas = [
            {
                "document_id": document_id,
                "chunk_index": i,
                **(metadata or {}),
            }
            for i in range(len(chunks))
        ]

        # ChromaDB upsert so re-ingesting the same document is safe
        await self._collection.upsert(
            ids=ids,
            documents=chunks,
            embeddings=embeddings,
            metadatas=metadatas,
        )
        log.info(
            "Documents upserted into ChromaDB",
            document_id=document_id,
            chunks=len(chunks),
        )
        return len(chunks)

    # ------------------------------------------------------------------
    # Read operations
    # ------------------------------------------------------------------

    async def query(
        self,
        query_embedding: List[float],
        top_k: int = 5,
        document_ids: Optional[List[str]] = None,
        similarity_threshold: float = 0.7,
    ) -> List[SourceDocument]:
        """
        Perform a nearest-neighbour search in ChromaDB.

        Returns a list of SourceDocument objects whose cosine similarity
        exceeds *similarity_threshold*, sorted by descending similarity.
        """
        if not self._collection:
            return []

        where_filter: Optional[Dict[str, Any]] = None
        if document_ids:
            if len(document_ids) == 1:
                where_filter = {"document_id": {"$eq": document_ids[0]}}
            else:
                where_filter = {"document_id": {"$in": document_ids}}

        try:
            results = await self._collection.query(
                query_embeddings=[query_embedding],
                n_results=min(top_k, await self._collection.count() or 1),
                where=where_filter,
                include=["documents", "metadatas", "distances"],
            )
        except Exception as e:
            log.error("ChromaDB query failed", error=str(e))
            return []

        source_docs: List[SourceDocument] = []

        if not results.get("documents") or not results["documents"][0]:
            return []

        for i, (doc, meta, distance) in enumerate(
            zip(
                results["documents"][0],
                results["metadatas"][0],
                results["distances"][0],
            )
        ):
            # Cosine distance in ChromaDB is in [0, 2]; convert to similarity [0, 1]
            similarity = max(0.0, 1.0 - distance)
            if similarity >= similarity_threshold:
                source_docs.append(
                    SourceDocument(
                        document_id=meta.get("document_id", ""),
                        chunk_id=results["ids"][0][i],
                        filename=meta.get("filename", "Unknown"),
                        content_preview=doc[:500],
                        similarity_score=round(similarity, 4),
                        page_number=meta.get("page_number"),
                    )
                )

        return sorted(source_docs, key=lambda x: x.similarity_score, reverse=True)

    # ------------------------------------------------------------------
    # Delete operations
    # ------------------------------------------------------------------

    async def delete_document(self, document_id: str) -> int:
        """
        Delete all chunks belonging to a document.

        Returns the number of chunks deleted (0 if none found or unavailable).
        """
        if not self._collection:
            return 0

        try:
            results = await self._collection.get(
                where={"document_id": {"$eq": document_id}},
                include=[],  # only need the IDs
            )
            if results.get("ids"):
                await self._collection.delete(ids=results["ids"])
                deleted = len(results["ids"])
                log.info("Document deleted from ChromaDB", document_id=document_id, chunks=deleted)
                return deleted
        except Exception as e:
            log.error("ChromaDB delete failed", document_id=document_id, error=str(e))

        return 0

    # ------------------------------------------------------------------
    # Utility
    # ------------------------------------------------------------------

    async def get_collection_stats(self) -> Dict[str, Any]:
        """Return basic statistics about the ChromaDB collection."""
        if not self._collection:
            return {"available": False}
        try:
            count = await self._collection.count()
            return {
                "available": True,
                "collection": self.collection_name,
                "total_chunks": count,
            }
        except Exception as e:
            log.error("Failed to get ChromaDB stats", error=str(e))
            return {"available": False, "error": str(e)}
