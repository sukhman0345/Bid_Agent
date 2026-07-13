import logging
import uuid
from typing import List, Dict, Any, Optional
from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct, Distance, VectorParams, Filter, FieldCondition, MatchValue, MatchAny
from app.rag.config import QDRANT_URL, QDRANT_API_KEY, QDRANT_COLLECTION_NAME, EMBEDDING_DIMENSION, QDRANT_TIMEOUT

logger = logging.getLogger("rag_qdrant")

_qdrant_client: Optional[QdrantClient] = None


def get_qdrant_client() -> QdrantClient:
    """
    Lazy-loads and returns the QdrantClient singleton.
    """
    global _qdrant_client
    if _qdrant_client is None:
        logger.info(f"Initializing Qdrant client with URL: {QDRANT_URL} (timeout={QDRANT_TIMEOUT}s)")
        _qdrant_client = QdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY, timeout=QDRANT_TIMEOUT)
    return _qdrant_client


async def ensure_collection():
    """
    Checks if the Qdrant collection exists; if not, creates it.
    """
    client = get_qdrant_client()
    try:
        client.get_collection(collection_name=QDRANT_COLLECTION_NAME)
        logger.info(f"Qdrant collection '{QDRANT_COLLECTION_NAME}' already exists.")
        # Ensure payload index on batch_id is created (important for cloud Qdrant constraints)
        try:
            client.create_payload_index(
                collection_name=QDRANT_COLLECTION_NAME,
                field_name="batch_id",
                field_schema="keyword"
            )
        except Exception as idx_err:
            logger.debug(f"Payload index creation bypassed: {idx_err}")
    except Exception as e:
        logger.info(f"Collection '{QDRANT_COLLECTION_NAME}' not found or error encountered: {e}. Creating collection...")
        try:
            client.create_collection(
                collection_name=QDRANT_COLLECTION_NAME,
                vectors_config=VectorParams(size=EMBEDDING_DIMENSION, distance=Distance.COSINE)
            )
            logger.info(f"Successfully created Qdrant collection '{QDRANT_COLLECTION_NAME}' (dim={EMBEDDING_DIMENSION}).")
            
            # Create payload index for batch_id
            try:
                client.create_payload_index(
                    collection_name=QDRANT_COLLECTION_NAME,
                    field_name="batch_id",
                    field_schema="keyword"
                )
                logger.info(f"Successfully created keyword payload index for 'batch_id' in '{QDRANT_COLLECTION_NAME}'.")
            except Exception as idx_err:
                logger.warning(f"Could not create payload index on batch_id: {idx_err}")
        except Exception as create_err:
            logger.error(f"Error creating collection or payload index: {create_err}")
            raise create_err


async def upsert_projects(batch_id: str, projects: List[Dict[str, Any]], vectors: List[List[float]]):
    """
    Upserts project records and their vectors to the Qdrant collection.
    """
    client = get_qdrant_client()
    await ensure_collection()
    
    points = []
    for i, project in enumerate(projects):
        point_id = str(uuid.uuid4())
        
        # Build metadata payload
        payload = {
            "batch_id": batch_id,
            "project_title": project["project_title"],
            "tech_stack": project["tech_stack"],
            "problem_statement": project["problem_statement"],
            "solution_summary": project["solution_summary"],
            "outcome": project["outcome"],
            "client_industry": project.get("client_industry"),
            "project_url": project.get("project_url")
        }
        
        points.append(
            PointStruct(
                id=point_id,
                vector=vectors[i],
                payload=payload
            )
        )
    
    if points:
        client.upsert(
            collection_name=QDRANT_COLLECTION_NAME,
            wait=True,
            points=points
        )
        logger.info(f"Successfully upserted {len(points)} points to Qdrant collection '{QDRANT_COLLECTION_NAME}'.")


async def search_projects(vector: List[float], limit: int, active_batch_ids: List[str]) -> List[Dict[str, Any]]:
    """
    Searches Qdrant for projects matching the input vector.
    Applies filter to restrict search only to the provided active batch IDs.
    """
    if not active_batch_ids:
        # If there are no active batches, return no results immediately
        logger.info("No active batch IDs provided. Skipping Qdrant search.")
        return []
    
    client = get_qdrant_client()
    await ensure_collection()
    
    # Restrict search only to points whose batch_id is in the active_batch_ids list
    search_filter = Filter(
        must=[
            FieldCondition(
                key="batch_id",
                match=MatchAny(any=active_batch_ids)
            )
        ]
    )
    
    results = client.query_points(
        collection_name=QDRANT_COLLECTION_NAME,
        query=vector,
        query_filter=search_filter,
        limit=limit
    ).points
    
    projects_result = []
    for hit in results:
        payload = hit.payload or {}
        projects_result.append({
            "project_title": payload.get("project_title", ""),
            "tech_stack": payload.get("tech_stack", ""),
            "problem_statement": payload.get("problem_statement", ""),
            "solution_summary": payload.get("solution_summary", ""),
            "outcome": payload.get("outcome", ""),
            "client_industry": payload.get("client_industry"),
            "project_url": payload.get("project_url"),
            "score": hit.score,
            "batch_id": payload.get("batch_id", "")
        })
        
    return projects_result


async def delete_projects_by_batch(batch_id: str):
    """
    Permanently deletes all points in Qdrant associated with the given batch_id.
    """
    client = get_qdrant_client()
    await ensure_collection()
    
    # Filter points matching the batch_id
    delete_filter = Filter(
        must=[
            FieldCondition(
                key="batch_id",
                match=MatchValue(value=batch_id)
            )
        ]
    )
    
    client.delete(
        collection_name=QDRANT_COLLECTION_NAME,
        points_selector=delete_filter
    )
    logger.info(f"Successfully deleted all points with batch_id='{batch_id}' from Qdrant.")
