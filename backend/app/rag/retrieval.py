import logging
from typing import List, Dict, Any
from app.rag.db import get_active_batch_ids
from app.rag.embeddings import generate_embedding
from app.rag.qdrant import search_projects

logger = logging.getLogger("rag_retrieval")


async def retrieve_relevant_projects(lead_text: str, top_k: int = 5) -> List[Dict[str, Any]]:
    """
    Executes the retrieval pipeline:
    1. Fetches active batches from MongoDB database.
    2. Returns empty results if no batches are active.
    3. Generates embedding vector for the lead text query.
    4. Searches Qdrant collection, filtering to active batch IDs.
    5. Returns matches sorted by similarity score.
    """
    logger.info(f"Retrieving top {top_k} projects for lead text of length {len(lead_text)}...")
    
    # 1. Fetch IDs of active batches from MongoDB
    active_batch_ids = await get_active_batch_ids()
    if not active_batch_ids:
        logger.warning("No active batches found in database. Returning empty list.")
        return []
    
    logger.info(f"Filtering search to active batches: {active_batch_ids}")
    
    # 2. Generate embedding for query text
    query_vector = generate_embedding(lead_text)
    
    # 3. Search Qdrant using the generated vector and the filter
    retrieved_results = await search_projects(
        vector=query_vector,
        limit=top_k,
        active_batch_ids=active_batch_ids
    )
    
    logger.info(f"Retrieved {len(retrieved_results)} relevant projects from Qdrant.")
    return retrieved_results
