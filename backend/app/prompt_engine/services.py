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

async def get_ai_settings_service() -> Dict[str, Any]:
    """
    Retrieve the current active AI provider configuration settings.
    """
    try:
        settings = await get_settings_db()
        if not settings:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="AI Settings configuration document not found."
            )
        return settings
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Failed to fetch AI configuration settings: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while retrieving the AI settings from the database."
        )


async def update_ai_settings_service(payload: UpdateAISettingsRequest) -> Dict[str, Any]:
    """
    Validates and changes the active AI provider, active model, and config parameters.
    """
    try:
        # Load current state for validation
        current_settings = await get_settings_db()
        current_templates = await get_all_templates_db()
        active_status = {t["type"]: t["is_active"] for t in current_templates}

        active_provider = current_settings.get("active_provider", "groq") if current_settings else "groq"
        active_model = current_settings.get("active_model", "llama-3.3-70b-versatile") if current_settings else "llama-3.3-70b-versatile"
        active_system = current_settings.get("active_system_prompt_type", "system") if current_settings else "system"
        active_user = current_settings.get("active_user_prompt_type", "professional") if current_settings else "professional"

        # 1. Validate active provider
        if payload.active_provider is not None:
            proposed_provider = payload.active_provider.strip().lower()
            if proposed_provider not in SUPPORTED_PROVIDERS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"AI Provider '{proposed_provider}' is not supported. Supported: {SUPPORTED_PROVIDERS}"
                )
            active_provider = proposed_provider

        # 2. Validate model
        if payload.active_model is not None:
            proposed_model = payload.active_model.strip()
            valid_models = PROVIDER_MODELS.get(active_provider, [])
            if proposed_model not in valid_models:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Model '{proposed_model}' is not valid for provider '{active_provider}'. "
                        f"Supported models: {valid_models}"
                    )
                )
            active_model = proposed_model
        else:
            # If changing provider without changing model, verify the current model is compatible
            # with the new active provider. If not, auto-fallback to first compatible model!
            valid_models = PROVIDER_MODELS.get(active_provider, [])
            if active_model not in valid_models and valid_models:
                active_model = valid_models[0]

        # 3. Validate active prompt template settings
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

        # 4. Save updates
        update_fields = {
            "active_provider": active_provider,
            "active_model": active_model,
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
        return updated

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
    Retrieve all supported AI provider names.
    """
    return {"providers": SUPPORTED_PROVIDERS}


async def get_supported_models_service() -> Dict[str, Dict[str, List[str]]]:
    """
    Retrieve all supported models grouped by provider.
    """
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
