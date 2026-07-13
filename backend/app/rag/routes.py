from fastapi import APIRouter, Depends, UploadFile, File, status, HTTPException
from typing import List
from app.utils.auth_helper import get_current_user, require_role
from app.rag.schemas import (
    UploadResponse,
    BatchResponse,
    RetrieveRequest,
    RetrieveResponse,
    GenerateCoverLetterRequest,
    GenerateCoverLetterResponse,
)
from app.rag.services import (
    process_kb_upload,
    get_all_kb_batches,
    toggle_kb_batch_status,
    delete_kb_batch,
    retrieve_knowledge_context,
)
from app.rag.generation import generate_cover_letter_service

# ----------------- Routers Definitions -----------------

# Knowledge base management (Admin only)
kb_router = APIRouter(
    prefix="/kb",
    tags=["Knowledge Base Management"],
    dependencies=[Depends(require_role(["admin"]))]
)

# Retrieval pipeline (Authenticated users - admin or team)
rag_router = APIRouter(
    prefix="/rag",
    tags=["RAG Retrieval Pipeline"],
    dependencies=[Depends(get_current_user)]
)


# ----------------- Knowledge Base Routes -----------------

@kb_router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_kb_csv(
    file: UploadFile = File(..., description="Historical project CSV file to import"),
    current_user: dict = Depends(require_role(["admin"]))
):
    """
    Uploads a historical projects CSV, validates its schema, generates embeddings,
    and stores vectors in Qdrant with MongoDB batch metadata tracking.
    """
    # Verify the file is actually a CSV
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Only CSV files (.csv) are allowed."
        )
    
    file_bytes = await file.read()
    return await process_kb_upload(file_bytes, file.filename, current_user["id"])


@kb_router.get("/batches", response_model=List[BatchResponse])
async def get_batches():
    """
    Retrieves all uploaded knowledge base batch metadata logs.
    """
    return await get_all_kb_batches()


@kb_router.patch("/batches/{id}/toggle", response_model=BatchResponse)
async def toggle_batch_status(id: str):
    """
    Toggles the active state of an upload batch. 
    Inactive batches are ignored during query retrieval.
    """
    return await toggle_kb_batch_status(id)


@kb_router.delete("/batches/{id}", status_code=status.HTTP_200_OK)
async def delete_batch(id: str):
    """
    Permanently deletes a batch, removing its MongoDB metadata and all Qdrant vector points.
    """
    return await delete_kb_batch(id)


# ----------------- RAG Retrieval Routes -----------------

@rag_router.post("/retrieve", response_model=RetrieveResponse)
async def retrieve_context(request: RetrieveRequest):
    """
    Retrieves top relevant project contexts matching a given lead description.
    Only queries against vector points associated with active batches.
    """
    results = await retrieve_knowledge_context(request.lead_text, request.top_k)
    return {"retrieved_projects": results}


@rag_router.post("/generate-cover-letter", response_model=GenerateCoverLetterResponse)
async def generate_cover_letter(
    request: GenerateCoverLetterRequest,
    current_user: dict = Depends(require_role(["admin", "team"]))
):
    """
    Generates a tailored cover letter for a client lead description by retrieving 
    matching projects context and completing the prompt using the Groq API.
    """
    return await generate_cover_letter_service(request.lead_text, request.top_k, request.tone)


from pydantic import BaseModel

class ActiveAIModelResponse(BaseModel):
    provider_name: str
    model_name: str

@rag_router.get("/active-model", response_model=ActiveAIModelResponse)
async def get_active_ai_model():
    """
    Retrieves the currently active AI provider and model names.
    Accessible to all authenticated users (Admin and Team).
    """
    from app.database.mongodb import db
    col = db["ai_provider_configs"]
    active = await col.find_one({"is_active": True})
    if not active:
        active = await col.find_one({})
    if not active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No AI provider configuration is configured in the database."
        )
    return {
        "provider_name": active.get("provider_name", "Unknown"),
        "model_name": active.get("model_name", "Unknown")
    }

