# RAG Module initialization
# Exposing routers for registration in the main application

from app.rag.routes import kb_router, rag_router

__all__ = ["kb_router", "rag_router"]
