import datetime
from typing import List, Optional
from app.database.mongodb import db
from app.rag.config import MONGODB_BATCHES_COLLECTION


async def create_batch(batch_id: str, filename: str, uploaded_by: str, total_records: int) -> dict:
    """
    Creates a new batch metadata entry in MongoDB.
    Using the custom batch_id string as the primary '_id' for simplicity and clean URLs.
    """
    batches_collection = db[MONGODB_BATCHES_COLLECTION]
    batch_doc = {
        "_id": batch_id,
        "filename": filename,
        "uploaded_at": datetime.datetime.now(datetime.timezone.utc),
        "uploaded_by": uploaded_by,
        "is_active": True,
        "total_records": total_records
    }
    await batches_collection.insert_one(batch_doc)
    
    # Return formatted dict (map _id to id)
    return serialize_batch(batch_doc)


async def get_batches() -> List[dict]:
    """
    Retrieves all batch upload metadata entries from MongoDB.
    """
    batches_collection = db[MONGODB_BATCHES_COLLECTION]
    cursor = batches_collection.find()
    batches = await cursor.to_list(length=1000)
    return [serialize_batch(b) for b in batches]


async def get_batch(batch_id: str) -> Optional[dict]:
    """
    Retrieves metadata for a specific batch by its ID.
    """
    batches_collection = db[MONGODB_BATCHES_COLLECTION]
    batch = await batches_collection.find_one({"_id": batch_id})
    if batch:
        return serialize_batch(batch)
    return None


async def toggle_batch(batch_id: str) -> Optional[dict]:
    """
    Toggles the is_active status of a batch and returns the updated document.
    """
    batches_collection = db[MONGODB_BATCHES_COLLECTION]
    batch = await batches_collection.find_one({"_id": batch_id})
    if not batch:
        return None
    
    new_status = not batch.get("is_active", True)
    updated_batch = await batches_collection.find_one_and_update(
        {"_id": batch_id},
        {"$set": {"is_active": new_status}},
        return_document=True
    )
    if updated_batch:
        return serialize_batch(updated_batch)
    return None


async def delete_batch_metadata(batch_id: str) -> bool:
    """
    Permanently deletes a batch metadata document from MongoDB.
    """
    batches_collection = db[MONGODB_BATCHES_COLLECTION]
    result = await batches_collection.delete_one({"_id": batch_id})
    return result.deleted_count > 0


async def get_active_batch_ids() -> List[str]:
    """
    Retrieves all batch IDs that are currently active.
    This list is used to filter vectors during retrieval.
    """
    batches_collection = db[MONGODB_BATCHES_COLLECTION]
    cursor = batches_collection.find({"is_active": True}, {"_id": 1})
    active_batches = await cursor.to_list(length=1000)
    return [b["_id"] for b in active_batches]


def serialize_batch(batch: dict) -> dict:
    """
    Helper to serialize batch document, mapping MongoDB _id to standard id.
    """
    return {
        "id": batch["_id"],
        "filename": batch.get("filename"),
        "uploaded_at": batch.get("uploaded_at"),
        "uploaded_by": batch.get("uploaded_by"),
        "is_active": batch.get("is_active", True),
        "total_records": batch.get("total_records", 0)
    }
