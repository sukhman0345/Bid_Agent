from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from datetime import datetime


class PromptTemplateResponse(BaseModel):
    """
    Schema for serialized prompt template responses.
    """
    id: str = Field(..., description="Unique prompt template identifier (from MongoDB ObjectId)")
    name: str = Field(..., description="Display name of the prompt template")
    type: str = Field(..., description="Prompt type identifier (e.g., system, friendly, professional)")
    description: str = Field(..., description="Purpose and description of the template")
    prompt_content: str = Field(..., description="The template content used for generation")
    is_active: bool = Field(..., description="Is the template active")
    version: str = Field(..., description="Prompt template version string")
    creator: Optional[str] = Field("admin", description="Creator signature or role")
    created_at: datetime = Field(..., description="Seeded or created timestamp")
    updated_at: datetime = Field(..., description="Last modified timestamp")

    class Config:
        from_attributes = True


class PromptTemplateBulkUpdate(BaseModel):
    """
    Schema representing updates for prompt templates in a bulk update request.
    """
    type: str = Field(..., description="Identifies the prompt template type to update")
    name: Optional[str] = Field(None, min_length=2, description="Update display name")
    description: Optional[str] = Field(None, min_length=5, description="Update description")
    prompt_content: Optional[str] = Field(None, min_length=10, description="Update prompt content template")
    is_active: Optional[bool] = Field(None, description="Update active status")
    version: Optional[str] = Field(None, min_length=1, description="Update version string")


class ProviderSettingsSchema(BaseModel):
    """
    Schema for validating individual provider settings.
    """
    temperature: float = Field(0.7, ge=0.0, le=2.0, description="Temperature parameter")
    max_tokens: int = Field(2048, ge=1, le=32768, description="Max tokens parameter")
    timeout: float = Field(30.0, ge=1.0, le=120.0, description="Timeout parameter in seconds")
    api_key: Optional[str] = Field(None, description="API Key for the provider (read masked, write raw)")
    models: Optional[List[str]] = Field(None, description="List of models available for the provider")

    class Config:
        from_attributes = True


class AISettingsResponse(BaseModel):
    """
    Schema for serialized AI settings response.
    """
    active_provider: str = Field(..., description="Currently selected active provider")
    active_model: str = Field(..., description="Selected model of the active provider")
    active_system_prompt_type: str = Field(..., description="Currently active system prompt type")
    active_user_prompt_type: str = Field(..., description="Currently active user prompt type")
    providers: Dict[str, ProviderSettingsSchema] = Field(..., description="Mapping of provider configurations")
    updated_at: datetime = Field(..., description="Last modified timestamp of settings")

    class Config:
        from_attributes = True


class UpdateAISettingsRequest(BaseModel):
    """
    Request schema to update the active AI provider, active model, and configurations.
    """
    active_provider: Optional[str] = Field(None, description="Active AI Provider ('groq', 'openai', 'gemini', 'deepseek')")
    active_model: Optional[str] = Field(None, description="Active Model for the selected provider")
    active_system_prompt_type: Optional[str] = Field(None, description="Set active system prompt type")
    active_user_prompt_type: Optional[str] = Field(None, description="Set active user prompt type")
    providers: Optional[Dict[str, ProviderSettingsSchema]] = Field(None, description="Update configurations for one or more providers")


class SupportedProvidersResponse(BaseModel):
    """
    Response schema returning supported AI providers.
    """
    providers: List[str] = Field(..., description="Supported AI provider codes")


class SupportedModelsResponse(BaseModel):
    """
    Response schema returning supported models grouped by provider.
    """
    models: Dict[str, List[str]] = Field(..., description="Supported models list mapped under provider keys")


class AIProviderConfigResponse(BaseModel):
    id: str = Field(..., description="Unique document ID")
    provider_name: str = Field(..., description="Name of the AI provider")
    model_name: str = Field(..., description="Human-readable name of the model")
    model_id: str = Field(..., description="Exact identifier used in API calls")
    api_key: str = Field("", description="Masked API Key value")
    base_url: Optional[str] = Field(None, description="Custom base URL for custom providers")
    temperature: float = Field(0.7, description="Hyperparameter temperature")
    max_tokens: int = Field(2048, description="Hyperparameter max tokens")
    timeout: float = Field(30.0, description="Hyperparameter timeout in seconds")
    is_active: bool = Field(False, description="True if active generation model")
    is_custom: bool = Field(False, description="True if custom created by user")
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CreateAIProviderConfigRequest(BaseModel):
    provider_name: str = Field(..., min_length=2)
    model_name: str = Field(..., min_length=2)
    model_id: str = Field(..., min_length=2)
    api_key: Optional[str] = Field("")
    base_url: Optional[str] = Field(None)
    temperature: Optional[float] = Field(0.7, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(2048, ge=1, le=32768)
    timeout: Optional[float] = Field(30.0, ge=1.0, le=120.0)
    is_active: Optional[bool] = Field(False)


class UpdateAIProviderConfigRequest(BaseModel):
    provider_name: Optional[str] = Field(None, min_length=2)
    model_name: Optional[str] = Field(None, min_length=2)
    model_id: Optional[str] = Field(None, min_length=2)
    api_key: Optional[str] = Field(None)
    base_url: Optional[str] = Field(None)
    temperature: Optional[float] = Field(None, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(None, ge=1, le=32768)
    timeout: Optional[float] = Field(None, ge=1.0, le=120.0)
    is_active: Optional[bool] = Field(None)
