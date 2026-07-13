from pydantic import BaseModel, Field
from typing import Optional, Dict
from datetime import datetime


class PromptTemplateModel(BaseModel):
    """
    Pydantic model representing a prompt template document in the prompt_templates collection.
    """
    id: Optional[str] = Field(None, description="The hex string representation of MongoDB ObjectId")
    name: str = Field(..., description="Human-readable name of the prompt template")
    type: str = Field(..., description="Unique machine identifier for the prompt type (e.g. system, friendly)")
    description: str = Field(..., description="Brief summary of when to use this template")
    prompt_content: str = Field(..., description="The actual prompt text with any placeholders")
    is_active: bool = Field(True, description="Whether this prompt template can be used in generation")
    version: str = Field("1.0.0", description="Semantic version of this template")
    creator: Optional[str] = Field("admin", description="Creator identity or role information")
    created_at: datetime = Field(..., description="Datetime when template was created")
    updated_at: datetime = Field(..., description="Datetime when template was last updated")

    class Config:
        json_encoders = {
            datetime: lambda dt: dt.isoformat()
        }


class ProviderSettings(BaseModel):
    """
    Model representing configuration settings specific to an AI provider.
    """
    temperature: float = Field(0.7, ge=0.0, le=2.0, description="Sampling temperature for output variation")
    max_tokens: int = Field(2048, ge=1, le=16384, description="Maximum tokens permitted in completion")
    timeout: float = Field(30.0, ge=1.0, le=120.0, description="API client timeout limit in seconds")
    api_key: Optional[str] = Field(None, description="API Key for the provider")
    models: Optional[list[str]] = Field(None, description="Available models for the provider")


class AISettingsModel(BaseModel):
    """
    Pydantic model representing the overall AI settings & configuration document in ai_settings.
    """
    id: str = Field("ai_configuration", description="Fixed document identifier for configurations")
    active_provider: str = Field("groq", description="The currently selected/active AI provider")
    active_model: str = Field("llama-3.3-70b-versatile", description="The active model of the active provider")
    active_system_prompt_type: str = Field("system", description="The type identifier for the active system prompt")
    active_user_prompt_type: str = Field("professional", description="The type identifier for the default active user prompt")
    
    # Provider-specific configurations
    providers: Dict[str, ProviderSettings] = Field(
        default={
            "groq": ProviderSettings(),
            "openai": ProviderSettings(),
            "gemini": ProviderSettings(),
            "deepseek": ProviderSettings()
        },
        description="Configuration parameter mappings for individual supported providers"
    )
    
    updated_at: datetime = Field(..., description="Datetime when AI configuration was last modified")

    class Config:
        json_encoders = {
            datetime: lambda dt: dt.isoformat()
        }
