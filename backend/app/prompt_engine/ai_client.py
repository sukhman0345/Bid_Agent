import os
import httpx
import logging
from typing import Dict, Any
from fastapi import HTTPException, status

from app.prompt_engine.config import API_MODEL_MAPPING
from app.prompt_engine.db import get_settings_db

logger = logging.getLogger("prompt_engine_ai_client")


async def generate_chat_completion_dynamic(system_prompt: str, user_prompt: str) -> str:
    """
    Dynamically routes chat completion requests to the active AI provider (Groq, OpenAI, or Gemini)
    and selected model based on configuration settings stored in the database.
    API keys are loaded securely from environment variables.
    """
    # 1. Retrieve current AI Settings from database
    settings = await get_settings_db()
    if not settings:
        logger.warning("No AI settings found in database. Falling back to default Groq.")
        settings = {
            "active_provider": "groq",
            "active_model": "llama-3.3-70b-versatile",
            "providers": {
                "groq": {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0}
            }
        }

    provider = settings.get("active_provider", "groq").lower().strip()
    display_model = settings.get("active_model", "llama-3.3-70b-versatile")
    
    # Map display name to the technical API model name
    model_id = API_MODEL_MAPPING.get(display_model, display_model)

    # 2. Get provider configuration settings
    provider_configs = settings.get("providers", {})
    config = provider_configs.get(provider, {"temperature": 0.7, "max_tokens": 2048, "timeout": 30.0})
    
    temperature = config.get("temperature", 0.7)
    max_tokens = config.get("max_tokens", 2048)
    timeout_val = config.get("timeout", 30.0)

    # 3. Securely resolve API Keys from environment variables
    api_key = None
    if provider == "groq":
        api_key = os.getenv("GROQ_API_KEY")
    elif provider == "openai":
        api_key = os.getenv("OPENAI_API_KEY")
    elif provider == "gemini":
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

    if not api_key or api_key.strip() == "" or "placeholder" in api_key.lower():
        logger.error(f"API key for active provider '{provider}' is missing or unconfigured in .env.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"The AI generation service is not configured (missing API key for '{provider}')."
        )

    # Configure httpx timeout
    timeout = httpx.Timeout(timeout_val, connect=5.0)

    # 4. Invoke API based on the active provider
    if provider == "groq":
        return await _call_groq_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    elif provider == "openai":
        return await _call_openai_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    elif provider == "gemini":
        return await _call_gemini_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    else:
        logger.error(f"Unsupported AI provider routing hit: {provider}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI Provider '{provider}' is not supported by the client implementation."
        )


# --- HTTP Client Calls to Providers ---

async def _call_groq_api(
    model_id: str,
    system_prompt: str,
    user_prompt: str,
    api_key: str,
    temperature: float,
    max_tokens: int,
    timeout: httpx.Timeout
) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": model_id,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "temperature": temperature,
        "max_tokens": max_tokens
    }

    logger.info(f"Invoking Groq API model={model_id}...")
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            return _parse_openai_compatible_response(response, "Groq")
        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling Groq: {e}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Request to Groq AI service timed out."
            )
        except httpx.RequestError as e:
            logger.error(f"Network error calling Groq: {e}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to communicate with Groq AI service."
            )


async def _call_openai_api(
    model_id: str,
    system_prompt: str,
    user_prompt: str,
    api_key: str,
    temperature: float,
    max_tokens: int,
    timeout: httpx.Timeout
) -> str:
    url = "https://api.openai.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": model_id,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "temperature": temperature,
        "max_tokens": max_tokens
    }

    logger.info(f"Invoking OpenAI API model={model_id}...")
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            return _parse_openai_compatible_response(response, "OpenAI")
        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling OpenAI: {e}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Request to OpenAI service timed out."
            )
        except httpx.RequestError as e:
            logger.error(f"Network error calling OpenAI: {e}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to communicate with OpenAI service."
            )


async def _call_gemini_api(
    model_id: str,
    system_prompt: str,
    user_prompt: str,
    api_key: str,
    temperature: float,
    max_tokens: int,
    timeout: httpx.Timeout
) -> str:
    # Use standard Google Gemini API generateContent endpoint
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent?key={api_key}"
    headers = {
        "Content-Type": "application/json"
    }
    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [{"text": user_prompt}]
            }
        ],
        "systemInstruction": {
            "parts": [{"text": system_prompt}]
        },
        "generationConfig": {
            "temperature": temperature,
            "maxOutputTokens": max_tokens
        }
    }

    logger.info(f"Invoking Google Gemini API model={model_id}...")
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            status_code = response.status_code
            if status_code == 200:
                data = response.json()
                try:
                    content = data["candidates"][0]["content"]["parts"][0]["text"]
                    return content
                except (KeyError, IndexError, ValueError) as parse_err:
                    logger.error(f"Malformed Gemini JSON response: {parse_err}. Raw response: {response.text}")
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail="Google Gemini service returned a malformed response."
                    )
            elif status_code == 400:
                logger.error(f"Gemini Bad Request (400). Response: {response.text}")
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Google Gemini request failed: {response.json().get('error', {}).get('message', 'Invalid request')}"
                )
            elif status_code == 401:
                logger.error("Gemini Authentication failed (401). Check API key.")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Google Gemini authentication failed. Verify your API key."
                )
            elif status_code == 429:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Google Gemini API rate limit exceeded. Please try again later."
                )
            else:
                logger.error(f"Unexpected Gemini API response status {status_code}: {response.text}")
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Google Gemini service failed with status code: {status_code}."
                )
        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling Gemini: {e}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Request to Google Gemini service timed out."
            )
        except httpx.RequestError as e:
            logger.error(f"Network error calling Gemini: {e}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to communicate with Google Gemini service."
            )


# --- Parser Helper ---

def _parse_openai_compatible_response(response: httpx.Response, provider_name: str) -> str:
    """Helper to parse chat completion response from OpenAI-compatible API schemas."""
    status_code = response.status_code
    if status_code == 200:
        try:
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            return content
        except (KeyError, IndexError, ValueError) as parse_err:
            logger.error(f"Malformed OpenAI-compatible JSON from {provider_name}: {parse_err}. Response: {response.text}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"{provider_name} service returned a malformed response."
            )
    elif status_code == 401:
        logger.error(f"{provider_name} Authentication failed (401). Response: {response.text}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"{provider_name} authentication failed. Verify API key."
        )
    elif status_code == 429:
        logger.error(f"{provider_name} Rate limited (429). Response: {response.text}")
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"{provider_name} API rate limit exceeded. Try again shortly."
        )
    elif status_code in (500, 502, 503, 504):
        logger.error(f"{provider_name} Server Error ({status_code}). Response: {response.text}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"{provider_name} service is temporarily offline or overloaded."
        )
    else:
        logger.error(f"Unexpected response code {status_code} from {provider_name}: {response.text}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"{provider_name} service failed with status code {status_code}."
        )
