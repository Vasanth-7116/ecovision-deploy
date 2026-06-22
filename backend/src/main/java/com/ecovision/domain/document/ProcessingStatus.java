package com.ecovision.domain.document;

public enum ProcessingStatus {
    PENDING,
    EXTRACTING_TEXT,
    CHUNKING,
    GENERATING_EMBEDDINGS,
    INDEXING,
    COMPLETED,
    FAILED;

    public boolean isTerminal() {
        return this == COMPLETED || this == FAILED;
    }

    public boolean isInProgress() {
        return !isTerminal() && this != PENDING;
    }
}
