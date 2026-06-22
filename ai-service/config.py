"""
EcoVision AI — Application Configuration
Reads settings from environment variables or .env file.
"""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Server
    PORT: int = 8001
    LOG_LEVEL: str = "INFO"
    API_KEY: str = "eco_svc_k_9f8b2c4d5e6a7b8c9d0e1f2a3b4c5d6e"
    ALLOWED_ORIGINS: List[str] = ["http://localhost:8080", "http://localhost:5173"]

    # IBM WatsonX
    WATSONX_API_KEY: str = ""
    WATSONX_PROJECT_ID: str = ""
    WATSONX_URL: str = "https://us-south.ml.cloud.ibm.com"
    GRANITE_MODEL_ID: str = "ibm/granite-13b-instruct-v2"
    GRANITE_EMBEDDING_MODEL: str = "ibm/slate-125m-english-rtrvr"
    GRANITE_MAX_TOKENS: int = 2048
    GRANITE_TEMPERATURE: float = 0.3
    GRANITE_TOP_P: float = 0.95

    # ChromaDB
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8100
    CHROMA_COLLECTION_NAME: str = "ecovision_docs"

    # RAG settings
    CHUNK_SIZE: int = 512
    CHUNK_OVERLAP: int = 50
    RAG_TOP_K: int = 5
    RAG_SIMILARITY_THRESHOLD: float = 0.7

    class Config:
        env_file = ".env"
        case_sensitive = True

