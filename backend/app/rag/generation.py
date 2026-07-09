import logging
from typing import Dict, Any, List, Optional
from fastapi import HTTPException, status
from app.rag.retrieval import retrieve_relevant_projects
from app.prompt_engine.ai_client import generate_chat_completion_dynamic
from app.rag.prompts import SYSTEM_PROMPT as FALLBACK_SYSTEM_PROMPT, USER_PROMPT_TEMPLATE as FALLBACK_USER_PROMPT
from app.prompt_engine.services import get_active_prompts

logger = logging.getLogger("rag_generation")


async def generate_cover_letter_service(
    lead_text: str,
    top_k: int = 5,
    tone: Optional[str] = None
) -> Dict[str, Any]:
    """
    Orchestrates the cover letter generation pipeline:
    1. Reuses the existing retrieval pipeline to fetch matching projects from Qdrant.
    2. Formats matching projects into a structured context block.
    3. Dynamically loads the system and user prompt templates from Prompt Engine.
    4. Fills prompt templates.
    5. Calls the dynamic AI completion client (which resolves provider and model).
    6. Returns the generated letter along with the retrieval source context.
    """
    logger.info("Executing cover letter generation pipeline...")
    
    # Validation check for empty inputs
    if not lead_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Lead/job description text cannot be empty."
        )

    # 1. Retrieve top relevant projects (reusing existing retrieval logic)
    try:
        retrieved_projects = await retrieve_relevant_projects(lead_text, top_k)
    except HTTPException as http_err:
        # Re-raise HTTPExceptions from retrieval (e.g. invalid query parameters)
        logger.error(f"HTTPException during retrieval: {http_err.detail}")
        raise http_err
    except Exception as e:
        logger.error(f"Failed to retrieve projects context: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve historical project context for generating the letter."
        )

    # 2. Format projects list into context string block
    if not retrieved_projects:
        logger.warning("No active projects retrieved. Proceeding with empty context.")
        retrieved_context = "No relevant historical projects found."
    else:
        context_blocks = []
        for i, project in enumerate(retrieved_projects):
            block = (
                f"--- Project {i+1} ---\n"
                f"Title: {project['project_title']}\n"
                f"Tech Stack: {project['tech_stack']}\n"
                f"Problem Statement: {project['problem_statement']}\n"
                f"Solution Summary: {project['solution_summary']}\n"
                f"Outcome: {project['outcome']}\n"
                f"Industry: {project.get('client_industry') or 'N/A'}\n"
                f"URL: {project.get('project_url') or 'N/A'}"
            )
            context_blocks.append(block)
        retrieved_context = "\n\n".join(context_blocks)

    # 3. Dynamically load active prompt templates from database
    try:
        system_prompt, user_prompt_template = await get_active_prompts(tone)
    except HTTPException as he:
        # Re-raise explicit API/validation HTTP exceptions
        logger.warning(f"Validation or lookup issue loading prompts: {he.detail}")
        raise he
    except Exception as e:
        logger.error(f"Unexpected database error loading prompts dynamically: {e}", exc_info=True)
        # Resilient fallback to local default prompts
        system_prompt = FALLBACK_SYSTEM_PROMPT
        user_prompt_template = FALLBACK_USER_PROMPT
        logger.info("Using hardcoded fallback prompt templates.")

    # 4. Format user prompt
    try:
        user_prompt = user_prompt_template.format(
            lead_text=lead_text,
            retrieved_context=retrieved_context
        )
    except KeyError as ke:
        logger.error(f"Template formatting failed. Template content: {user_prompt_template}. Error: {ke}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to format the prompt template. Please check the active prompt template variables."
        )

    # 5. Generate cover letter using dynamic chat completion API client
    try:
        cover_letter = await generate_chat_completion_dynamic(
            system_prompt=system_prompt,
            user_prompt=user_prompt
        )
    except HTTPException as http_err:
        # Re-raise known API HTTPExceptions (e.g. rate limit 429, gateway timeout 504)
        logger.error(f"HTTPException during generation: {http_err.detail}")
        raise http_err
    except Exception as e:
        logger.error(f"Unexpected error during cover letter generation: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while generating the cover letter."
        )

    # 6. Compile response structure
    return {
        "cover_letter": cover_letter,
        "retrieved_projects": retrieved_projects
    }


