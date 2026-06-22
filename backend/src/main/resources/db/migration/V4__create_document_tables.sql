-- ============================================================
-- V4: Document management for RAG pipeline
-- EcoVision AI — Flyway Migration
-- ============================================================

-- ─── documents ────────────────────────────────────────────────
CREATE TABLE documents (
    id                  UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
    uploaded_by         UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    campus_id           UUID            REFERENCES campuses(id) ON DELETE SET NULL,

    -- File metadata
    filename            VARCHAR(255)    NOT NULL,
    original_name       VARCHAR(500)    NOT NULL,
    file_size           BIGINT          NOT NULL CHECK (file_size > 0),
    mime_type           VARCHAR(100)    NOT NULL,
    storage_url         TEXT            NOT NULL,

    -- Processing pipeline
    processing_status   processing_status NOT NULL DEFAULT 'PENDING',
    processing_error    TEXT,
    extracted_text      TEXT,
    chunk_count         INTEGER         NOT NULL DEFAULT 0 CHECK (chunk_count >= 0),
    embedding_model     VARCHAR(100),

    -- Document properties
    page_count          INTEGER         CHECK (page_count IS NULL OR page_count > 0),
    language            VARCHAR(10)     NOT NULL DEFAULT 'en',
    tags                TEXT[]          NOT NULL DEFAULT '{}',
    metadata            JSONB           NOT NULL DEFAULT '{}',

    -- Timestamps
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- Full-text search vector (generated column)
ALTER TABLE documents
    ADD COLUMN search_vector tsvector
    GENERATED ALWAYS AS (
        to_tsvector(
            'english',
            COALESCE(original_name, '') || ' ' ||
            COALESCE(extracted_text, '')
        )
    ) STORED;

-- ─── Indexes for documents ────────────────────────────────────
CREATE INDEX idx_documents_uploaded_by  ON documents(uploaded_by, created_at DESC);
CREATE INDEX idx_documents_status       ON documents(processing_status);
CREATE INDEX idx_documents_campus       ON documents(campus_id, created_at DESC);
CREATE INDEX idx_documents_created_at   ON documents(created_at DESC);
CREATE INDEX idx_documents_tags         ON documents USING GIN(tags);
CREATE INDEX idx_documents_fts          ON documents USING GIN(search_vector);
CREATE INDEX idx_documents_metadata     ON documents USING GIN(metadata);
CREATE INDEX idx_documents_mime_type    ON documents(mime_type);

COMMENT ON TABLE  documents                 IS 'Uploaded documents fed into the RAG pipeline';
COMMENT ON COLUMN documents.filename        IS 'Sanitized filename stored in object storage';
COMMENT ON COLUMN documents.original_name  IS 'Original filename as uploaded by the user';
COMMENT ON COLUMN documents.storage_url    IS 'S3/R2 object key or full URL';
COMMENT ON COLUMN documents.chunk_count    IS 'Number of text chunks embedded into ChromaDB';
COMMENT ON COLUMN documents.search_vector  IS 'tsvector for PostgreSQL full-text search';
COMMENT ON COLUMN documents.tags           IS 'User and auto-generated tags for filtering';

-- ─── document_chunks ──────────────────────────────────────────
CREATE TABLE document_chunks (
    id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id     UUID        NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_index     INTEGER     NOT NULL CHECK (chunk_index >= 0),
    chunk_text      TEXT        NOT NULL CHECK (length(chunk_text) > 0),
    token_count     INTEGER     CHECK (token_count IS NULL OR token_count > 0),
    start_char      INTEGER     CHECK (start_char IS NULL OR start_char >= 0),
    end_char        INTEGER     CHECK (end_char IS NULL OR end_char > 0),
    page_number     INTEGER     CHECK (page_number IS NULL OR page_number > 0),
    chroma_id       VARCHAR(255) UNIQUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (document_id, chunk_index)
);

CREATE INDEX idx_chunks_document_id  ON document_chunks(document_id, chunk_index ASC);
CREATE INDEX idx_chunks_chroma_id    ON document_chunks(chroma_id) WHERE chroma_id IS NOT NULL;

COMMENT ON TABLE  document_chunks           IS 'Text chunks extracted from documents for embedding/retrieval';
COMMENT ON COLUMN document_chunks.chunk_index IS 'Zero-based sequential index within the parent document';
COMMENT ON COLUMN document_chunks.chroma_id  IS 'Corresponding vector ID in ChromaDB';
COMMENT ON COLUMN document_chunks.token_count IS 'Approximate token count for context-window budget';

-- ─── Updated_at trigger for documents ────────────────────────
CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
