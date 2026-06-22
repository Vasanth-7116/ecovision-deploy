"""
EcoVision AI — Pydantic Schemas / Data Models
Defines all request/response models used across the API.
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum


class MessageRole(str, Enum):
    USER = "USER"
    ASSISTANT = "ASSISTANT"
    SYSTEM = "SYSTEM"


class ChatMessage(BaseModel):
    """A single message in a conversation thread."""
    role: MessageRole
    content: str


class ChatRequest(BaseModel):
    """Request body for chat completion endpoints."""
    session_id: str = Field(..., description="Unique session / conversation identifier")
    messages: List[ChatMessage] = Field(..., min_length=1, description="Conversation history")
    use_rag: bool = Field(default=True, description="Whether to retrieve context documents")
    temperature: float = Field(default=0.3, ge=0.0, le=1.0, description="Sampling temperature")
    max_tokens: int = Field(default=2048, ge=100, le=4096, description="Max tokens to generate")
    campus_context: Optional[Dict[str, Any]] = Field(
        default=None, description="Optional campus-specific metadata"
    )


class SourceDocument(BaseModel):
    """A retrieved document chunk from ChromaDB."""
    document_id: str
    chunk_id: str
    filename: str
    content_preview: str = Field(..., description="First 500 chars of the chunk")
    similarity_score: float = Field(..., ge=0.0, le=1.0)
    page_number: Optional[int] = None


class ChatResponse(BaseModel):
    """Response body from chat completion."""
    session_id: str
    content: str
    source_documents: List[SourceDocument] = []
    token_count: int
    latency_ms: int
    model_used: str


class EmbeddingRequest(BaseModel):
    """Request body for embedding generation."""
    texts: List[str] = Field(..., min_length=1, description="Texts to embed")
    model: Optional[str] = Field(default=None, description="Override default embedding model")


class EmbeddingResponse(BaseModel):
    """Response body for embedding generation."""
    embeddings: List[List[float]]
    model: str
    token_count: int


class DocumentIngestRequest(BaseModel):
    """Request body to ingest a pre-chunked document into ChromaDB."""
    document_id: str = Field(..., description="Globally unique document identifier")
    filename: str = Field(..., description="Original filename for citation purposes")
    chunks: List[str] = Field(..., min_length=1, description="Pre-split text chunks")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Additional metadata")


class DocumentIngestResponse(BaseModel):
    """Response body after document ingestion."""
    document_id: str
    chunks_stored: int
    embedding_model: str


class RAGQueryRequest(BaseModel):
    """Request body for RAG vector search."""
    query: str = Field(..., min_length=1, description="Query text to search for")
    top_k: int = Field(default=5, ge=1, le=20, description="Max results to return")
    similarity_threshold: float = Field(
        default=0.7, ge=0.0, le=1.0, description="Minimum cosine similarity"
    )
    document_ids: Optional[List[str]] = Field(
        default=None, description="Restrict search to specific document IDs"
    )
    generate_answer: bool = Field(
        default=False, description="Generate an AI answer from retrieved context"
    )


class RAGQueryResponse(BaseModel):
    """Response body for RAG query."""
    query: str
    results: List[SourceDocument]
    answer: Optional[str] = None


class WasteAnalysisRequest(BaseModel):
    """Request body for AI waste analysis."""
    plastic_kg: float = Field(default=0.0, ge=0.0)
    paper_kg: float = Field(default=0.0, ge=0.0)
    food_kg: float = Field(default=0.0, ge=0.0)
    e_waste_kg: float = Field(default=0.0, ge=0.0)
    hazardous_kg: float = Field(default=0.0, ge=0.0)
    other_kg: float = Field(default=0.0, ge=0.0)
    campus_context: Optional[str] = Field(
        default=None, description="Free-text campus context for personalised recommendations"
    )


class CarbonInsightRequest(BaseModel):
    """Request body for AI carbon footprint insight generation."""
    total_carbon_kg: float = Field(..., ge=0.0)
    electricity_carbon_kg: float = Field(..., ge=0.0)
    transport_carbon_kg: float = Field(..., ge=0.0)
    waste_carbon_kg: float = Field(..., ge=0.0)
    food_carbon_kg: float = Field(..., ge=0.0)
    water_carbon_kg: float = Field(..., ge=0.0)
    report_month: str = Field(..., description="e.g. '2024-11'")
    campus_name: Optional[str] = None


class DeleteDocumentResponse(BaseModel):
    """Response body for document deletion."""
    document_id: str
    chunks_deleted: int
    success: bool


class CollectionStatsResponse(BaseModel):
    """Response body for ChromaDB collection statistics."""
    available: bool
    collection: Optional[str] = None
    total_chunks: Optional[int] = None
