import uuid
from typing import List, Dict, Any
from fastapi import HTTPException, status
from app.rag.csv_processor import parse_and_validate_csv
from app.rag.embeddings import format_project_for_embedding, generate_embeddings
from app.rag.qdrant import upsert_projects, delete_projects_by_batch
from app.rag.db import (
    create_batch,
    get_batches,
    get_batch,
    toggle_batch,
    delete_batch_metadata
)
from app.rag.retrieval import retrieve_relevant_projects


async def process_kb_upload(file_bytes: bytes, filename: str, uploaded_by: str) -> Dict[str, Any]:
    """
    Validates CSV, generates unique batch ID, computes project embeddings, 
    upserts vectors to Qdrant, and saves metadata to MongoDB.
    """
    # 1. Parse and validate CSV data
    projects = parse_and_validate_csv(file_bytes)
    total_records = len(projects)
    
    # 2. Generate a unique Batch ID
    batch_id = str(uuid.uuid4())
    
    # 3. Format project records to list of text representations for embeddings
    texts_to_embed = [
        format_project_for_embedding(
            project_title=p["project_title"],
            tech_stack=p["tech_stack"],
            problem_statement=p["problem_statement"],
            solution_summary=p["solution_summary"],
            outcome=p["outcome"],
            client_industry=p.get("client_industry"),
            project_url=p.get("project_url")
        )
        for p in projects
    ]
    
    # 4. Generate embeddings in batch
    try:
        vectors = generate_embeddings(texts_to_embed)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate embeddings: {str(e)}"
        )
        
    # 5. Insert vectors & project metadata into Qdrant
    try:
        await upsert_projects(batch_id, projects, vectors)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save embeddings in vector database: {str(e)}"
        )
        
    # 6. Save batch upload metadata in MongoDB database
    try:
        await create_batch(
            batch_id=batch_id,
            filename=filename,
            uploaded_by=uploaded_by,
            total_records=total_records
        )
    except Exception as e:
        # Note: Rollback of Qdrant points could be performed here in production.
        # For simplicity, we just raise the error.
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to store batch metadata: {str(e)}"
        )
        
    return {
        "message": "Knowledge base file uploaded and processed successfully.",
        "batch_id": batch_id,
        "total_records": total_records
    }


async def get_all_kb_batches() -> List[Dict[str, Any]]:
    """
    Service to fetch all uploaded batches metadata.
    """
    return await get_batches()


async def toggle_kb_batch_status(batch_id: str) -> Dict[str, Any]:
    """
    Service to toggle is_active flag of a specific batch.
    """
    # Verify batch exists first
    batch = await get_batch(batch_id)
    if not batch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Batch with ID '{batch_id}' not found."
        )
    
    updated_batch = await toggle_batch(batch_id)
    if not updated_batch:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update batch active status."
        )
    return updated_batch


async def delete_kb_batch(batch_id: str) -> Dict[str, Any]:
    """
    Service to permanently delete a batch from MongoDB and remove all its points from Qdrant.
    """
    # Verify batch exists first
    batch = await get_batch(batch_id)
    if not batch:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Batch with ID '{batch_id}' not found."
        )
        
    # 1. Delete points in Qdrant
    try:
        await delete_projects_by_batch(batch_id)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete points from vector database: {str(e)}"
        )
        
    # 2. Delete metadata in MongoDB
    try:
        deleted = await delete_batch_metadata(batch_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Batch metadata could not be deleted from database."
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete batch metadata: {str(e)}"
        )
        
    return {"message": f"Batch '{batch_id}' has been permanently deleted from knowledge base."}


async def retrieve_knowledge_context(lead_text: str, top_k: int) -> List[Dict[str, Any]]:
    """
    Service to retrieve matched projects context.
    """
    return await retrieve_relevant_projects(lead_text, top_k)
