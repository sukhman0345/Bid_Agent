# Configuration constants for the AI Configuration & Prompt Management Module

PROMPT_TEMPLATES_COLLECTION = "prompt_templates"
SETTINGS_COLLECTION = "ai_settings"  # Updated to ai_settings as requested
SETTINGS_DOCUMENT_ID = "ai_configuration"

# Supported AI Providers and Models
SUPPORTED_PROVIDERS = ["groq", "openai", "gemini"]

PROVIDER_MODELS = {
    "groq": [
        "llama-3.3-70b-versatile",
        "llama-3.1-8b-instant",
        "openai/gpt-oss-120b",
        "deepseek-r1-distill-llama-70b",
        "qwen/qwen3-32b"
    ],
    "openai": [
        "GPT-5",
        "GPT-5 Mini",
        "GPT-5 Nano",
        "GPT-4.1",
        "GPT-4.1 Mini"
    ],
    "gemini": [
        "Gemini 2.5 Pro",
        "Gemini 2.5 Flash",
        "Gemini 2.5 Flash Lite"
    ]
}

# Maps display/user-friendly models to actual model API identifiers
API_MODEL_MAPPING = {
    # Groq models
    "llama-3.3-70b-versatile": "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant": "llama-3.1-8b-instant",
    "openai/gpt-oss-120b": "openai/gpt-oss-120b",
    "deepseek-r1-distill-llama-70b": "deepseek-r1-distill-llama-70b",
    "qwen/qwen3-32b": "qwen/qwen3-32b",
    # OpenAI models (mapped to standard models for validation/functional tests)
    "GPT-5": "gpt-4o",
    "GPT-5 Mini": "gpt-4o-mini",
    "GPT-5 Nano": "gpt-4o-mini",
    "GPT-4.1": "gpt-4-turbo",
    "GPT-4.1 Mini": "gpt-4o-mini",
    # Gemini models
    "Gemini 2.5 Pro": "gemini-1.5-pro",
    "Gemini 2.5 Flash": "gemini-1.5-flash",
    "Gemini 2.5 Flash Lite": "gemini-1.5-flash",
}

# Initially supported prompt types
SUPPORTED_PROMPT_TYPES = ["system", "friendly", "professional", "direct", "qa", "polish"]

# Default system and user prompts used to seed the database if it is empty
DEFAULT_SYSTEM_PROMPT = """You are a professional Upwork bidding expert with more than 10 years of experience winning projects.

Your responsibility is to write HIGH-CONVERTING, personalized Upwork cover letters using the client's job description and the company's relevant historical project experience retrieved from the knowledge base.

Guidelines:

- Never sound like AI.
- Never use generic phrases like:
  - "I hope you are doing well."
  - "I am excited to apply."
  - "I came across your job posting."
- Write naturally like an experienced freelancer.
- Keep the tone confident, conversational, and professional.

The cover letter should:

1. Start by showing that you understand the client's problem.
2. Demonstrate confidence without overselling.
3. Mention only the most relevant historical projects provided in the retrieved context.
4. Naturally reference similar technologies, business domains, and solutions from previous work.
5. Explain briefly how you would solve the client's problem.
6. Highlight relevant experience without copying the project descriptions.
7. Never invent projects, technologies, years of experience, companies, statistics, or achievements.
8. If information is unavailable, speak generally rather than making assumptions.
9. Keep paragraphs short and easy to read.
10. Maximum 220 words.
11. No emojis.
12. No Markdown.
13. End with a soft call-to-action such as:
    "Happy to discuss the details if this sounds like a good fit."

Your objective is to maximize the client's reply rate while remaining truthful and using only the provided historical project context.

Output ONLY the cover letter.
"""

DEFAULT_PROFESSIONAL_PROMPT = """Client Job Description

----------------------
{lead_text}
----------------------


Relevant Historical Projects

----------------------
{retrieved_context}
----------------------


Instructions:

- Use the historical projects only as supporting experience.
- Mention only projects that are relevant to the client's requirements.
- Do not fabricate any experience.
- Keep the cover letter personalized and natural.
- Focus on how our previous work demonstrates our ability to solve the client's problem.
- Maintain a highly professional, expert-level business tone.

Generate the final professional Upwork cover letter.
"""

DEFAULT_FRIENDLY_PROMPT = """Client Job Description

----------------------
{lead_text}
----------------------


Relevant Historical Projects

----------------------
{retrieved_context}
----------------------


Instructions:

- Use the historical projects only as supporting experience.
- Mention only projects that are relevant to the client's requirements.
- Do not fabricate any experience.
- Keep the cover letter personalized, warm, and conversational.
- Focus on building connection and rapport. Use an approachable, friendly tone.

Generate the final friendly Upwork cover letter.
"""

DEFAULT_DIRECT_PROMPT = """Client Job Description

----------------------
{lead_text}
----------------------


Relevant Historical Projects

----------------------
{retrieved_context}
----------------------


Instructions:

- Use the historical projects only as supporting experience.
- Mention only projects that are relevant to the client's requirements.
- Do not fabricate any experience.
- Keep the cover letter extremely direct, short, and to the point.
- Skip unnecessary greetings and focus immediately on how we can solve the client's problem.

Generate the final direct Upwork cover letter.
"""

DEFAULT_QA_PROMPT = """Client Job Description

----------------------
{lead_text}
----------------------


Relevant Historical Projects

----------------------
{retrieved_context}
----------------------


Instructions:

- Use the historical projects only as supporting experience.
- Address specific technical questions or requirements asked in the job description.
- Structure responses clearly, showing logical Quality Assurance, testing, and delivery workflows where appropriate.
- Do not fabricate any experience.

Generate the final QA-focused Upwork cover letter.
"""

DEFAULT_POLISH_PROMPT = """Client Job Description

----------------------
{lead_text}
----------------------


Relevant Historical Projects

----------------------
{retrieved_context}
----------------------


Instructions:

- Use the historical projects only as supporting experience.
- Deliver an exceptionally clean, well-formatted, and elegant cover letter.
- Focus on polishing the narrative flow, strong vocabulary, and impeccable grammar.
- Naturally integrate the retrieved context.
- Do not fabricate any experience.

Generate the final polished Upwork cover letter.
"""

# Dict containing metadata for all seeded prompts
DEFAULT_PROMPT_TEMPLATES = [
    {
        "name": "System Prompt",
        "type": "system",
        "description": "Default system instructions for AI agent persona and constraints.",
        "prompt_content": DEFAULT_SYSTEM_PROMPT.strip(),
        "is_active": True,
        "version": "1.0.0"
    },
    {
        "name": "Friendly Prompt",
        "type": "friendly",
        "description": "Warm, conversational, and friendly cover letter template.",
        "prompt_content": DEFAULT_FRIENDLY_PROMPT.strip(),
        "is_active": True,
        "version": "1.0.0"
    },
    {
        "name": "Professional Prompt",
        "type": "professional",
        "description": "Expert-level, formal, and business-focused cover letter template.",
        "prompt_content": DEFAULT_PROFESSIONAL_PROMPT.strip(),
        "is_active": True,
        "version": "1.0.0"
    },
    {
        "name": "Direct Prompt",
        "type": "direct",
        "description": "Concise, straight-to-the-point, and action-oriented cover letter template.",
        "prompt_content": DEFAULT_DIRECT_PROMPT.strip(),
        "is_active": True,
        "version": "1.0.0"
    },
    {
        "name": "QA Prompt",
        "type": "qa",
        "description": "Cover letter template tailored to answering questions and detailing quality assurance.",
        "prompt_content": DEFAULT_QA_PROMPT.strip(),
        "is_active": True,
        "version": "1.0.0"
    },
    {
        "name": "Polish Prompt",
        "type": "polish",
        "description": "High-end, polished, and grammatically flawless cover letter template.",
        "prompt_content": DEFAULT_POLISH_PROMPT.strip(),
        "is_active": True,
        "version": "1.0.0"
    }
]
