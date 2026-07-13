import logging
from datetime import datetime, timezone
from typing import List, Optional
from bson import ObjectId

from app.database.mongodb import db
from app.prompt_engine.config import (
    PROMPT_TEMPLATES_COLLECTION,
    SETTINGS_COLLECTION,
    SETTINGS_DOCUMENT_ID,
    DEFAULT_PROMPT_TEMPLATES,
)

logger = logging.getLogger("prompt_engine_db")


def serialize_template(doc: dict) -> dict:
    """Helper to convert MongoDB prompt template document to a serializable dict."""
    return {
        "id": str(doc["_id"]),
        "name": doc.get("name"),
        "type": doc.get("type"),
        "description": doc.get("description"),
        "prompt_content": doc.get("prompt_content"),
        "is_active": doc.get("is_active", True),
        "version": doc.get("version", "1.0.0"),
        "creator": doc.get("creator", "admin"),
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at")
    }


def serialize_settings(doc: dict) -> dict:
    """Helper to convert MongoDB settings document to a serializable dict."""
    return {
        "active_provider": doc.get("active_provider", "groq"),
        "active_model": doc.get("active_model", "llama-3.3-70b-versatile"),
        "active_system_prompt_type": doc.get("active_system_prompt_type", "system"),
        "active_user_prompt_type": doc.get("active_user_prompt_type", "professional"),
        "providers": doc.get("providers", {
            "groq": {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0},
            "openai": {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0},
            "gemini": {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0}
        }),
        "updated_at": doc.get("updated_at")
    }


async def seed_prompt_engine():
    """
    Seeds initial prompt templates and default configuration settings in MongoDB
    if they do not already exist.
    """
    try:
        templates_col = db[PROMPT_TEMPLATES_COLLECTION]
        settings_col = db[SETTINGS_COLLECTION]

        # 1. Seed prompt templates
        existing_templates_count = await templates_col.count_documents({})
        if existing_templates_count == 0:
            now = datetime.now(timezone.utc)
            templates_to_insert = []
            for t in DEFAULT_PROMPT_TEMPLATES:
                doc = {
                    **t,
                    "creator": "admin",
                    "created_at": now,
                    "updated_at": now
                }
                templates_to_insert.append(doc)
            
            await templates_col.insert_many(templates_to_insert)
            logger.info(f"[*] Seeded {len(templates_to_insert)} default prompt templates in DB.")
        else:
            logger.info("[*] Prompt templates already present in DB. Skipping templates seeding.")

        # 2. Seed AI settings document
        settings_doc = await settings_col.find_one({"_id": SETTINGS_DOCUMENT_ID})
        if not settings_doc:
            now = datetime.now(timezone.utc)
            default_settings = {
                "_id": SETTINGS_DOCUMENT_ID,
                "active_provider": "groq",
                "active_model": "llama-3.3-70b-versatile",
                "active_system_prompt_type": "system",
                "active_user_prompt_type": "professional",
                "providers": {
                    "groq": {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0},
                    "openai": {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0},
                    "gemini": {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0}
                },
                "updated_at": now
            }
            await settings_col.insert_one(default_settings)
            logger.info("[*] Seeded default AI settings in DB.")
        else:
            logger.info("[*] AI settings already present in DB. Skipping settings seeding.")

    except Exception as e:
        logger.error(f"[*] ERROR: Failed to seed AI configuration: {e}", exc_info=True)
        raise e


async def get_all_templates_db() -> List[dict]:
    """Fetches all templates from MongoDB prompt_templates collection."""
    templates_col = db[PROMPT_TEMPLATES_COLLECTION]
    cursor = templates_col.find()
    docs = await cursor.to_list(length=100)
    return [serialize_template(doc) for doc in docs]


async def get_template_by_type_db(prompt_type: str) -> Optional[dict]:
    """Retrieves a single template by its type identifier."""
    templates_col = db[PROMPT_TEMPLATES_COLLECTION]
    doc = await templates_col.find_one({"type": prompt_type})
    if doc:
        return serialize_template(doc)
    return None


async def create_template_db(template_data: dict) -> dict:
    """Inserts a new prompt template into MongoDB prompt_templates collection."""
    templates_col = db[PROMPT_TEMPLATES_COLLECTION]
    now = datetime.now(timezone.utc)
    
    doc = {
        **template_data,
        "created_at": now,
        "updated_at": now
    }
    
    result = await templates_col.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_template(doc)


async def update_template_db(prompt_type: str, update_fields: dict) -> Optional[dict]:
    """
    Updates fields of a template and updates its 'updated_at' timestamp.
    Returns the updated serialized template.
    """
    templates_col = db[PROMPT_TEMPLATES_COLLECTION]
    update_fields["updated_at"] = datetime.now(timezone.utc)
    
    updated_doc = await templates_col.find_one_and_update(
        {"type": prompt_type},
        {"$set": update_fields},
        return_document=True
    )
    if updated_doc:
        return serialize_template(updated_doc)
    return None


async def delete_template_db(prompt_type: str) -> bool:
    """Permanently deletes a prompt template from prompt_templates collection."""
    templates_col = db[PROMPT_TEMPLATES_COLLECTION]
    result = await templates_col.delete_one({"type": prompt_type})
    return result.deleted_count > 0


async def get_settings_db() -> Optional[dict]:
    """Fetches the AI settings configuration document."""
    settings_col = db[SETTINGS_COLLECTION]
    doc = await settings_col.find_one({"_id": SETTINGS_DOCUMENT_ID})
    if doc:
        return serialize_settings(doc)
    return None


async def update_settings_db(update_fields: dict) -> Optional[dict]:
    """
    Updates the AI configuration settings document.
    Handles partial updates of dictionary fields (e.g., merging providers config).
    """
    settings_col = db[SETTINGS_COLLECTION]
    now = datetime.now(timezone.utc)
    
    # Flatten provider updates so that it does not overwrite other providers
    query_set = {}
    for key, value in update_fields.items():
        if key == "providers" and isinstance(value, dict):
            for provider_name, provider_data in value.items():
                if provider_data:
                    for param_name, param_value in provider_data.items():
                        query_set[f"providers.{provider_name}.{param_name}"] = param_value
        else:
            query_set[key] = value
            
    query_set["updated_at"] = now
    
    updated_doc = await settings_col.find_one_and_update(
        {"_id": SETTINGS_DOCUMENT_ID},
        {"$set": query_set},
        upsert=True,
        return_document=True
    )
    if updated_doc:
        return serialize_settings(updated_doc)
    return None


def serialize_provider_config(doc: dict) -> dict:
    """Helper to convert MongoDB provider config document to a serializable dict (masked API key)."""
    # Mask API key if set
    key = doc.get("api_key")
    masked_key = ""
    if key:
        from app.utils.encryption import decrypt_api_key
        try:
            raw_key = decrypt_api_key(key)
            if raw_key:
                if len(raw_key) <= 8:
                    masked_key = "********"
                else:
                    masked_key = f"{raw_key[:4]}...{raw_key[-4:]}"
        except Exception:
            masked_key = "********"

    return {
        "id": str(doc["_id"]),
        "provider_name": doc.get("provider_name"),
        "model_name": doc.get("model_name"),
        "model_id": doc.get("model_id"),
        "api_key": masked_key,
        "base_url": doc.get("base_url"),
        "temperature": doc.get("temperature", 0.7),
        "max_tokens": doc.get("max_tokens", 2048),
        "timeout": doc.get("timeout", 30.0),
        "is_active": doc.get("is_active", False),
        "is_custom": doc.get("is_custom", False),
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at")
    }


async def get_provider_configs_db() -> list[dict]:
    """Fetches all configurations from ai_provider_configs collection."""
    col = db["ai_provider_configs"]
    cursor = col.find()
    docs = await cursor.to_list(length=100)
    return [serialize_provider_config(doc) for doc in docs]


async def get_provider_config_db(config_id: str) -> Optional[dict]:
    """Fetches a single configuration from ai_provider_configs collection."""
    col = db["ai_provider_configs"]
    try:
        doc = await col.find_one({"_id": ObjectId(config_id)})
        if doc:
            return serialize_provider_config(doc)
    except Exception:
        pass
    return None


async def create_provider_config_db(data: dict) -> dict:
    """Inserts a new configuration into ai_provider_configs collection."""
    col = db["ai_provider_configs"]
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)
    
    doc = {
        **data,
        "is_custom": True,
        "created_at": now,
        "updated_at": now
    }
    
    # If this is active, deactivate others
    if doc.get("is_active"):
        await col.update_many({}, {"$set": {"is_active": False}})
        
    result = await col.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_provider_config(doc)


async def update_provider_config_db(config_id: str, data: dict) -> Optional[dict]:
    """Updates an existing configuration in ai_provider_configs collection."""
    col = db["ai_provider_configs"]
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)
    
    # Handle api_key encryption if updating api_key
    if "api_key" in data:
        api_key = data["api_key"]
        if api_key and ("*" in api_key or "..." in api_key):
            # Masked key sent by UI, skip updating api_key field
            data.pop("api_key")
        elif api_key is not None:
            from app.utils.encryption import encrypt_api_key
            data["api_key"] = encrypt_api_key(api_key)
            
    data["updated_at"] = now
    
    # If is_active is true, deactivate others
    if data.get("is_active"):
        await col.update_many({}, {"$set": {"is_active": False}})
        
    try:
        updated_doc = await col.find_one_and_update(
            {"_id": ObjectId(config_id)},
            {"$set": data},
            return_document=True
        )
        if updated_doc:
            return serialize_provider_config(updated_doc)
    except Exception:
        pass
    return None


async def delete_provider_config_db(config_id: str) -> bool:
    """Permanently deletes a configuration from ai_provider_configs collection."""
    col = db["ai_provider_configs"]
    try:
        # Check if the document being deleted is active
        doc = await col.find_one({"_id": ObjectId(config_id)})
        if doc and doc.get("is_active"):
            # Set another default model as active if we delete active one
            first_fallback = await col.find_one({"_id": {"$ne": ObjectId(config_id)}})
            if first_fallback:
                await col.update_one({"_id": first_fallback["_id"]}, {"$set": {"is_active": True}})
                
        result = await col.delete_one({"_id": ObjectId(config_id)})
        return result.deleted_count > 0
    except Exception:
        return False


async def activate_provider_config_db(config_id: str) -> bool:
    """Marks one configuration as active and deactivates all others."""
    col = db["ai_provider_configs"]
    try:
        # Deactivate all
        await col.update_many({}, {"$set": {"is_active": False}})
        # Activate the selected one
        res = await col.update_one({"_id": ObjectId(config_id)}, {"$set": {"is_active": True}})
        return res.modified_count > 0 or res.matched_count > 0
    except Exception:
        return False

