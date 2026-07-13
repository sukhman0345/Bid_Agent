import os
import httpx
import logging
from typing import Dict, Any, Optional
from fastapi import HTTPException, status

from app.prompt_engine.config import API_MODEL_MAPPING
from app.prompt_engine.db import get_settings_db
from app.database.mongodb import db
from app.utils.encryption import decrypt_api_key

logger = logging.getLogger("prompt_engine_ai_client")


async def generate_chat_completion_dynamic(system_prompt: str, user_prompt: str) -> str:
    """
    Dynamically routes chat completion requests to the currently active AI provider and model
    by reading configuration settings and encrypted API key from MongoDB at request time.
    """
    # 1. Retrieve the active AI provider/model configuration from MongoDB
    col = db["ai_provider_configs"]
    active_config = await col.find_one({"is_active": True})
    
    if not active_config:
        # Fallback to the first available config in the collection
        active_config = await col.find_one({})
        
    if not active_config:
        logger.error("No AI configurations found in the database.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The AI generation service is not configured (no active model/provider config in DB)."
        )

    provider_name = active_config.get("provider_name", "Groq")
    provider_key = provider_name.strip().lower()
    model_id = active_config.get("model_id", "llama-3.3-70b-versatile")
    
    # 2. Get provider configuration parameters
    temperature = active_config.get("temperature")
    if temperature is None:
        temperature = 0.7
    else:
        temperature = float(temperature)

    max_tokens = active_config.get("max_tokens")
    if max_tokens is None:
        max_tokens = 2048
    else:
        max_tokens = int(max_tokens)

    timeout_val = active_config.get("timeout")
    if timeout_val is None:
        timeout_val = 30.0
    else:
        timeout_val = float(timeout_val)

    base_url = active_config.get("base_url")

    # 3. Decrypt the API Key
    encrypted_api_key = active_config.get("api_key")
    api_key = ""
    if encrypted_api_key:
        try:
            api_key = decrypt_api_key(encrypted_api_key)
        except Exception as e:
            logger.error(f"Failed to decrypt API key for provider {provider_name}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Secure API key decryption failed for provider '{provider_name}'."
            )

    # Allow empty key only for local custom base_url endpoints that might not require auth
    if not api_key and not base_url:
        logger.error(f"API key for active provider '{provider_name}' is missing.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"The AI generation service is not configured (missing API key for '{provider_name}'). Please enter the API Key in the AI Provider Config panel."
        )

    # Configure httpx timeout
    timeout = httpx.Timeout(timeout_val, connect=5.0)

    # 4. Invoke API based on the active provider
    if provider_key == "groq":
        return await _call_groq_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    elif provider_key == "openai":
        return await _call_openai_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    elif provider_key == "gemini":
        return await _call_gemini_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    elif provider_key == "deepseek":
        return await _call_deepseek_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    elif provider_key == "anthropic":
        return await _call_anthropic_api(model_id, system_prompt, user_prompt, api_key, temperature, max_tokens, timeout)
    else:
        # For custom/OpenAI-compatible endpoints
        if base_url:
            return await _call_openai_compatible_api(
                base_url=base_url,
                model_id=model_id,
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                api_key=api_key,
                temperature=temperature,
                max_tokens=max_tokens,
                timeout=timeout,
                provider_name=provider_name
            )
        else:
            logger.error(f"Unsupported AI provider routing hit: {provider_name}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"AI Provider '{provider_name}' is not supported without a custom Base URL."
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


async def _call_deepseek_api(
    model_id: str,
    system_prompt: str,
    user_prompt: str,
    api_key: str,
    temperature: float,
    max_tokens: int,
    timeout: httpx.Timeout
) -> str:
    url = "https://api.deepseek.com/chat/completions"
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

    logger.info(f"Invoking DeepSeek API model={model_id}...")
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            return _parse_openai_compatible_response(response, "DeepSeek")
        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling DeepSeek: {e}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Request to DeepSeek service timed out."
            )
        except httpx.RequestError as e:
            logger.error(f"Network error calling DeepSeek: {e}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to communicate with DeepSeek service."
            )


async def _call_anthropic_api(
    model_id: str,
    system_prompt: str,
    user_prompt: str,
    api_key: str,
    temperature: float,
    max_tokens: int,
    timeout: httpx.Timeout
) -> str:
    url = "https://api.anthropic.com/v1/messages"
    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json"
    }
    payload = {
        "model": model_id,
        "messages": [
            {"role": "user", "content": user_prompt}
        ],
        "system": system_prompt,
        "temperature": temperature,
        "max_tokens": max_tokens
    }

    logger.info(f"Invoking Anthropic API model={model_id}...")
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            status_code = response.status_code
            if status_code == 200:
                data = response.json()
                try:
                    content = data["content"][0]["text"]
                    return content
                except (KeyError, IndexError, ValueError) as parse_err:
                    logger.error(f"Malformed Anthropic JSON response: {parse_err}. Raw response: {response.text}")
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail="Anthropic service returned a malformed response."
                    )
            elif status_code == 401:
                logger.error("Anthropic Authentication failed (401). Check API key.")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Anthropic authentication failed. Verify your API key."
                )
            elif status_code == 429:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Anthropic API rate limit exceeded. Please try again later."
                )
            else:
                logger.error(f"Unexpected Anthropic API response status {status_code}: {response.text}")
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Anthropic service failed with status code: {status_code}."
                )
        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling Anthropic: {e}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Request to Anthropic service timed out."
            )
        except httpx.RequestError as e:
            logger.error(f"Network error calling Anthropic: {e}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to communicate with Anthropic service."
            )


async def _call_openai_compatible_api(
    base_url: str,
    model_id: str,
    system_prompt: str,
    user_prompt: str,
    api_key: str,
    temperature: float,
    max_tokens: int,
    timeout: httpx.Timeout,
    provider_name: str
) -> str:
    # Append chat completions endpoint if not present in base_url
    url = base_url.strip()
    if not url.endswith("/chat/completions"):
        if url.endswith("/"):
            url = url + "chat/completions"
        else:
            url = url + "/chat/completions"
            
    headers = {
        "Content-Type": "application/json"
    }
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
        
    payload = {
        "model": model_id,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "temperature": temperature,
        "max_tokens": max_tokens
    }
    # Conditional injection for NVIDIA DeepSeek reasoning models
    is_nvidia_deepseek = (
        "deepseek" in model_id.lower() and 
        ("nvidia" in provider_name.lower() or "nvidia" in url.lower())
    )
    if is_nvidia_deepseek:
        logger.info("Applying chat_template_kwargs thinking=False parameter directly to JSON payload for NVIDIA DeepSeek model.")
        payload["chat_template_kwargs"] = {
            "thinking": False,
            "enable_thinking": False
        }

    logger.info(f"Invoking OpenAI-compatible API for {provider_name} at {url} (model={model_id})...")
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            return _parse_openai_compatible_response(response, provider_name)
        except httpx.TimeoutException as e:
            logger.error(f"Timeout calling custom provider {provider_name}: {e}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail=f"Request to {provider_name} service timed out."
            )
        except httpx.RequestError as e:
            logger.error(f"Network error calling custom provider {provider_name}: {e}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Failed to communicate with {provider_name} service."
            )
