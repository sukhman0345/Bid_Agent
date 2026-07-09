# Utility functions for Prompt Engine module

def validate_placeholders(prompt_content: str, required_placeholders: list[str]) -> bool:
    """
    Checks if all required placeholders are present in the prompt string.
    """
    for placeholder in required_placeholders:
        if f"{{{placeholder}}}" not in prompt_content:
            return False
    return True
