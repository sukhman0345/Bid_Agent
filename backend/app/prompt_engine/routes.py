from fastapi import APIRouter, Depends, status
from typing import List

from app.utils.auth_helper import require_role
from app.prompt_engine.schemas import (
    PromptTemplateResponse,
    PromptTemplateBulkUpdate,
    AISettingsResponse,
    UpdateAISettingsRequest,
    SupportedProvidersResponse,
    SupportedModelsResponse,
    AIProviderConfigResponse,
    CreateAIProviderConfigRequest,
    UpdateAIProviderConfigRequest,
)
from app.prompt_engine.services import (
    get_prompt_templates_service,
    update_prompt_templates_service,
    get_ai_settings_service,
    update_ai_settings_service,
    get_supported_providers_service,
    get_supported_models_service,
    get_provider_configs_service,
    create_provider_config_service,
    update_provider_config_service,
    delete_provider_config_service,
    activate_provider_config_service,
)

router = APIRouter(
    prefix="/settings",
    tags=["AI and Prompt Configuration Settings"],
    dependencies=[Depends(require_role(["admin"]))]
)


# --- Prompt Management Routes ---

@router.get("/prompts", response_model=List[PromptTemplateResponse], status_code=status.HTTP_200_OK)
async def get_all_prompt_templates():
    """
    Retrieve all configured prompt templates.
    Access restricted to Admin role.
    """
    return await get_prompt_templates_service()


@router.put("/prompts", response_model=List[PromptTemplateResponse], status_code=status.HTTP_200_OK)
async def update_prompt_templates(payload: List[PromptTemplateBulkUpdate]):
    """
    Bulk update details of existing prompt templates.
    Access restricted to Admin role.
    """
    return await update_prompt_templates_service(payload)


# --- AI Configuration Routes ---

@router.get("/ai", response_model=AISettingsResponse, status_code=status.HTTP_200_OK)
async def get_current_ai_configuration():
    """
    Retrieve the currently active AI provider, model, and parameter configuration values.
    Access restricted to Admin role.
    """
    return await get_ai_settings_service()


@router.put("/ai", response_model=AISettingsResponse, status_code=status.HTTP_200_OK)
async def change_active_ai_provider_and_model(payload: UpdateAISettingsRequest):
    """
    Modify the active AI provider, selected model, or configuration settings.
    Access restricted to Admin role.
    """
    return await update_ai_settings_service(payload)


@router.get("/ai/providers", response_model=SupportedProvidersResponse, status_code=status.HTTP_200_OK)
async def get_supported_ai_providers():
    """
    Retrieve all initially supported AI providers in the system.
    Access restricted to Admin role.
    """
    return await get_supported_providers_service()


@router.get("/ai/models", response_model=SupportedModelsResponse, status_code=status.HTTP_200_OK)
async def get_supported_ai_models():
    """
    Retrieve all supported models grouped under their respective providers.
    Access restricted to Admin role.
    """
    return await get_supported_models_service()


# --- AI Provider Configuration API Endpoints ---

@router.get("/ai-providers", response_model=List[AIProviderConfigResponse], status_code=status.HTTP_200_OK)
async def list_ai_provider_configs():
    """
    Retrieve all configured AI provider-model entries.
    Access restricted to Admin role.
    """
    return await get_provider_configs_service()


@router.post("/ai-providers", response_model=AIProviderConfigResponse, status_code=status.HTTP_201_CREATED)
async def create_ai_provider_config(payload: CreateAIProviderConfigRequest):
    """
    Register a new AI provider-model entry.
    Access restricted to Admin role.
    """
    return await create_provider_config_service(payload)


@router.put("/ai-providers/{id}", response_model=AIProviderConfigResponse, status_code=status.HTTP_200_OK)
async def update_ai_provider_config(id: str, payload: UpdateAIProviderConfigRequest):
    """
    Update an existing AI provider-model configuration (including API key or active status).
    Access restricted to Admin role.
    """
    return await update_provider_config_service(id, payload)


@router.delete("/ai-providers/{id}", status_code=status.HTTP_200_OK)
async def delete_ai_provider_config(id: str):
    """
    Remove an existing AI provider-model configuration.
    Access restricted to Admin role.
    """
    success = await delete_provider_config_service(id)
    if not success:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=400,
            detail="Failed to delete configuration."
        )
    return {"message": "AI Provider configuration deleted successfully."}


@router.patch("/ai-providers/{id}/activate", response_model=AIProviderConfigResponse, status_code=status.HTTP_200_OK)
async def activate_ai_provider_config(id: str):
    """
    Mark a specific provider-model entry as the active generation model configuration.
    Access restricted to Admin role.
    """
    return await activate_provider_config_service(id)
