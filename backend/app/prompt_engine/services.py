import logging
from typing import Dict, Any, List, Optional
from fastapi import HTTPException, status

from app.prompt_engine.config import (
    SUPPORTED_PROVIDERS,
    PROVIDER_MODELS,
)
from app.prompt_engine.db import (
    get_all_templates_db,
    get_settings_db,
    update_template_db,
    update_settings_db,
    get_template_by_type_db,
)
from app.prompt_engine.schemas import (
    PromptTemplateBulkUpdate,
    UpdateAISettingsRequest,
)

logger = logging.getLogger("prompt_engine_services")


# --- Prompts Management Services ---

async def get_prompt_templates_service() -> List[Dict[str, Any]]:
    """
    Retrieve all configured prompt templates from the database.
    """
    try:
        return await get_all_templates_db()
    except Exception as e:
        logger.error(f"Failed to retrieve prompt templates: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while fetching prompt templates from the database."
        )


async def update_prompt_templates_service(payload: List[PromptTemplateBulkUpdate]) -> List[Dict[str, Any]]:
    """
    Validates and updates prompt templates in MongoDB in bulk.
    Raises HTTPException 400 or 404 if any validations fail.
    """
    try:
        # Load current state for validation
        current_templates = await get_all_templates_db()
        settings = await get_settings_db()

        templates_map = {t["type"]: t for t in current_templates}
        simulated_active_status = {t_type: t["is_active"] for t_type, t in templates_map.items()}

        active_system = settings.get("active_system_prompt_type", "system") if settings else "system"
        active_user = settings.get("active_user_prompt_type", "professional") if settings else "professional"

        # 1. Perform validation checks
        for t_update in payload:
            t_type = t_update.type.strip().lower()
            if t_type not in templates_map:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Prompt template type '{t_type}' does not exist."
                )

            # Validate placeholders if updating content and not system prompt
            if t_update.prompt_content is not None and t_type != "system":
                content = t_update.prompt_content
                if "{lead_text}" not in content or "{retrieved_context}" not in content:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=(
                            f"Invalid content for prompt type '{t_type}'. "
                            "Template must contain both '{lead_text}' and '{retrieved_context}' placeholder variables."
                        )
                    )

            if t_update.is_active is not None:
                simulated_active_status[t_type] = t_update.is_active

        # Prevent deactivating currently configured active templates
        if not simulated_active_status.get(active_system, True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot deactivate template '{active_system}' because it is set as the active system prompt."
            )
        if not simulated_active_status.get(active_user, True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot deactivate template '{active_user}' because it is set as the active user prompt."
            )

        # 2. Save updates
        for t_update in payload:
            t_type = t_update.type.strip().lower()
            fields_to_update = t_update.model_dump(exclude_unset=True)
            fields_to_update.pop("type", None)
            if fields_to_update:
                await update_template_db(t_type, fields_to_update)

        return await get_all_templates_db()

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to bulk update prompt templates: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update prompt templates due to a database error."
        )


# --- AI Config Management Services ---

def mask_settings_api_keys(settings: dict) -> dict:
    """Masks provider API keys in old settings serialization format for API safety."""
    import copy
    masked = copy.deepcopy(settings)
    providers = masked.get("providers", {})
    for provider, config in providers.items():
        key = config.get("api_key")
        if key:
            if len(key) <= 8:
                config["api_key"] = "********"
            else:
                config["api_key"] = f"{key[:4]}...{key[-4:]}"
    return masked


async def get_ai_settings_service() -> Dict[str, Any]:
    """
    Retrieve the current active AI provider configuration settings (for compatibility).
    """
    try:
        settings = await get_settings_db()
        if not settings:
            settings = {
                "active_system_prompt_type": "system",
                "active_user_prompt_type": "professional",
                "providers": {}
            }
        
        # Merge active config from ai_provider_configs
        from app.database.mongodb import db
        col = db["ai_provider_configs"]
        active = await col.find_one({"is_active": True})
        if not active:
            active = await col.find_one({})
            
        if active:
            settings["active_provider"] = active.get("provider_name", "Groq").lower()
            settings["active_model"] = active.get("model_id", "llama-3.3-70b-versatile")
        else:
            settings["active_provider"] = "groq"
            settings["active_model"] = "llama-3.3-70b-versatile"
            
        return mask_settings_api_keys(settings)
    except Exception as e:
        logger.error(f"Failed to fetch AI configuration settings: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while retrieving the AI settings from the database."
        )


async def update_ai_settings_service(payload: UpdateAISettingsRequest) -> Dict[str, Any]:
    """
    Validates and changes the active prompt types or parameters, updating active status in provider configs.
    """
    try:
        current_settings = await get_settings_db()
        current_templates = await get_all_templates_db()
        active_status = {t["type"]: t["is_active"] for t in current_templates}

        active_system = current_settings.get("active_system_prompt_type", "system") if current_settings else "system"
        active_user = current_settings.get("active_user_prompt_type", "professional") if current_settings else "professional"

        # 1. Sync provider / model changes with new ai_provider_configs collection if provided
        from app.database.mongodb import db
        col = db["ai_provider_configs"]
        
        if payload.active_provider is not None or payload.active_model is not None:
            # Resolve target active provider & model
            active_prov_name = payload.active_provider if payload.active_provider else "Groq"
            active_mod_id = payload.active_model
            
            # Find the configuration matching this provider and model, and activate it
            query = {"provider_name": {"$regex": f"^{active_prov_name}$", "$options": "i"}}
            if active_mod_id:
                query["model_id"] = active_mod_id
                
            match = await col.find_one(query)
            if match:
                await col.update_many({}, {"$set": {"is_active": False}})
                await col.update_one({"_id": match["_id"]}, {"$set": {"is_active": True}})
            else:
                # If no config is found but a model_id is given, we can create one dynamically
                if active_mod_id:
                    from datetime import datetime, timezone
                    now = datetime.now(timezone.utc)
                    await col.update_many({}, {"$set": {"is_active": False}})
                    await col.insert_one({
                        "provider_name": active_prov_name.capitalize(),
                        "model_name": active_mod_id,
                        "model_id": active_mod_id,
                        "api_key": "",
                        "is_active": True,
                        "is_custom": True,
                        "created_at": now,
                        "updated_at": now
                    })

        # 2. Validate active prompt template settings
        if payload.active_system_prompt_type is not None:
            active_system = payload.active_system_prompt_type.strip().lower()
            if active_system not in active_status or not active_status[active_system]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Active system prompt template '{active_system}' is missing or inactive."
                )

        if payload.active_user_prompt_type is not None:
            active_user = payload.active_user_prompt_type.strip().lower()
            if active_user not in active_status or not active_status[active_user]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Active user prompt template '{active_user}' is missing or inactive."
                )

        # 3. Save updates
        update_fields = {
            "active_system_prompt_type": active_system,
            "active_user_prompt_type": active_user,
        }
        if payload.providers:
            update_fields["providers"] = {
                p_name: p_conf.model_dump() for p_name, p_conf in payload.providers.items()
            }

        updated = await update_settings_db(update_fields)
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update AI settings in the database."
            )
            
        # Merge updated active fields for response
        active = await col.find_one({"is_active": True})
        if active:
            updated["active_provider"] = active.get("provider_name", "Groq").lower()
            updated["active_model"] = active.get("model_id", "llama-3.3-70b-versatile")
            
        return mask_settings_api_keys(updated)

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to update AI configuration: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while updating the AI settings."
        )

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to update AI configuration: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while updating the AI settings."
        )


# --- Supported Providers and Models Services ---

async def get_supported_providers_service() -> Dict[str, List[str]]:
    """
    Retrieve all supported AI provider names from the database dynamically.
    """
    try:
        from app.database.mongodb import db
        collection = db["ai_provider_configs"]
        cursor = collection.find()
        docs = await cursor.to_list(length=200)
        
        providers = set()
        for doc in docs:
            prov = doc.get("provider_name")
            if prov:
                providers.add(prov.lower())
        
        # Ensure default providers are present in the lowercase set
        default_providers = ["groq", "openai", "gemini", "deepseek", "anthropic"]
        for dp in default_providers:
            providers.add(dp)
            
        return {"providers": sorted(list(providers))}
    except Exception:
        return {"providers": SUPPORTED_PROVIDERS}


async def get_supported_models_service() -> Dict[str, Dict[str, List[str]]]:
    """
    Retrieve all supported models grouped by provider from the database.
    """
    try:
        from app.database.mongodb import db
        collection = db["ai_provider_configs"]
        cursor = collection.find()
        docs = await cursor.to_list(length=200)
        
        models_by_provider = {}
        for doc in docs:
            provider = doc.get("provider_name", "").lower()
            if not provider:
                continue
            model_id = doc.get("model_id")
            if provider not in models_by_provider:
                models_by_provider[provider] = []
            if model_id not in models_by_provider[provider]:
                models_by_provider[provider].append(model_id)
                
        # Ensure popular pre-populated entries are initialized if they aren't in DB yet
        for p, default_m in PROVIDER_MODELS.items():
            if p not in models_by_provider:
                models_by_provider[p] = default_m
            else:
                for dm in default_m:
                    if dm not in models_by_provider[p]:
                        models_by_provider[p].append(dm)
                        
        return {"models": models_by_provider}
    except Exception:
        return {"models": PROVIDER_MODELS}


# --- Generation hooks ---

async def get_active_prompts(custom_tone: Optional[str] = None) -> tuple[str, str]:
    """
    Returns active system and user prompts.
    """
    try:
        settings = await get_settings_db()
        system_type = "system"
        user_type = "professional"

        if settings:
            system_type = settings.get("active_system_prompt_type", "system")
            user_type = settings.get("active_user_prompt_type", "professional")

        if custom_tone:
            user_type = custom_tone.strip().lower()

        # Load system
        sys_template = await get_template_by_type_db(system_type)
        if not sys_template or not sys_template.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Active system prompt template '{system_type}' is deactivated or missing."
            )

        # Load user
        user_template = await get_template_by_type_db(user_type)
        if not user_template or not user_template.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Active user template '{user_type}' is deactivated or missing."
            )

        return sys_template["prompt_content"], user_template["prompt_content"]

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to get active prompts dynamically: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to load prompt templates dynamically from the database."
        )


# --- AI Provider Configuration Services ---

async def get_provider_configs_service() -> List[Dict[str, Any]]:
    """Retrieves all provider/model configurations from the database."""
    from app.prompt_engine.db import get_provider_configs_db
    try:
        return await get_provider_configs_db()
    except Exception as e:
        logger.error(f"Failed to retrieve provider configs: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while fetching provider configurations."
        )


async def create_provider_config_service(payload) -> Dict[str, Any]:
    """Validates and creates a new provider/model configuration."""
    from app.prompt_engine.db import create_provider_config_db
    try:
        data = payload.model_dump()
        # Encrypt the API key if provided
        if data.get("api_key"):
            from app.utils.encryption import encrypt_api_key
            data["api_key"] = encrypt_api_key(data["api_key"])
            
        return await create_provider_config_db(data)
    except Exception as e:
        logger.error(f"Failed to create provider config: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while creating the provider configuration."
        )


async def update_provider_config_service(config_id: str, payload) -> Dict[str, Any]:
    """Validates and updates an existing provider/model configuration."""
    from app.prompt_engine.db import get_provider_config_db, update_provider_config_db
    # Verify existence
    existing = await get_provider_config_db(config_id)
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Provider configuration with ID '{config_id}' not found."
        )
        
    try:
        data = payload.model_dump(exclude_unset=True)
        updated = await update_provider_config_db(config_id, data)
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update provider configuration."
            )
        return updated
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to update provider config: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while updating the provider configuration."
        )


async def delete_provider_config_service(config_id: str) -> bool:
    """Deletes an existing provider/model configuration."""
    from app.prompt_engine.db import get_provider_config_db, delete_provider_config_db
    existing = await get_provider_config_db(config_id)
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Provider configuration with ID '{config_id}' not found."
        )
    try:
        return await delete_provider_config_db(config_id)
    except Exception as e:
        logger.error(f"Failed to delete provider config: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while deleting the provider configuration."
        )


async def activate_provider_config_service(config_id: str) -> Dict[str, Any]:
    """Sets a specific configuration as active and deactivates all others."""
    from app.prompt_engine.db import get_provider_config_db, activate_provider_config_db
    existing = await get_provider_config_db(config_id)
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Provider configuration with ID '{config_id}' not found."
        )
    try:
        success = await activate_provider_config_db(config_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to activate provider configuration."
            )
        # Fetch the updated doc
        return await get_provider_config_db(config_id)
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to activate provider config: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while activating the provider configuration."
        )

