import logging
import httpx
from fastapi import HTTPException, status
from app.rag.config import GROQ_API_KEY, GROQ_MODEL

logger = logging.getLogger("rag_groq")


async def generate_chat_completion(system_prompt: str, user_prompt: str) -> str:
    """
    Directly calls the Groq Chat Completions API using httpx.
    Implements comprehensive exception handling for auth errors, rate limits, timeouts, and network issues.
    """
    # 1. Check if the GROQ_API_KEY is configured
    if not GROQ_API_KEY or GROQ_API_KEY == "gsk_dev_key_placeholder_1234567890abcdef":
        logger.error("Groq API Key is missing or set to placeholder.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The AI generation service is not configured (missing API key)."
        )
    
    # 2. Build headers and payload
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "temperature": 0.7,
        "max_tokens": 2048
    }
    
    # 3. Invoke Groq endpoint with timeout and exception mapping
    url = "https://api.groq.com/openai/v1/chat/completions"
    logger.info(f"Sending chat completion request to Groq API using model: {GROQ_MODEL}...")
    
    # We configure a 30-second timeout for the request to handle network delays
    timeout = httpx.Timeout(30.0, connect=5.0)
    
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
        except httpx.ConnectTimeout as e:
            logger.error(f"Timeout connecting to Groq API: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Connection to the AI generation service timed out."
            )
        except httpx.ReadTimeout as e:
            logger.error(f"Timeout reading from Groq API: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Request to the AI generation service timed out during response generation."
            )
        except httpx.RequestError as e:
            logger.error(f"Network error communicating with Groq API: {e}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Network connection to the AI generation service failed."
            )
            
        # 4. Handle status codes
        status_code = response.status_code
        if status_code == 200:
            try:
                data = response.json()
                content = data["choices"][0]["message"]["content"]
                logger.info("Successfully received cover letter response from Groq.")
                return content
            except (KeyError, IndexError, ValueError) as e:
                logger.error(f"Malformed JSON response from Groq: {e}. Raw response: {response.text}", exc_info=True)
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="AI generation service returned a malformed response."
                )
        
        elif status_code == 401:
            logger.error(f"Groq Authentication failed (401). Verify GROQ_API_KEY. Response: {response.text}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="AI generation service authentication failed. Please contact support/admin."
            )
        elif status_code == 429:
            logger.error(f"Groq Rate limited (429). Response: {response.text}")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="AI generation rate limit exceeded. Please wait a moment and try again."
            )
        elif status_code in (500, 502, 503, 504):
            logger.error(f"Groq service error ({status_code}). Response: {response.text}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="The AI generation service is temporarily overloaded or unavailable. Please try again later."
            )
        else:
            logger.error(f"Unexpected Groq response status ({status_code}). Response: {response.text}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"AI generation service encountered an unexpected error (code: {status_code})."
            )
