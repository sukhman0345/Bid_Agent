import logging
import sys

# Setup a clean logger for the RAG module
logger = logging.getLogger("rag_pipeline")
logger.setLevel(logging.INFO)

# Avoid adding handlers repeatedly if they exist
if not logger.handlers:
    handler = logging.StreamHandler(sys.stdout)
    formatter = logging.Formatter("[%(asctime)s] [%(name)s] [%(levelname)s] %(message)s")
    handler.setFormatter(formatter)
    logger.addHandler(handler)


def clean_text_field(val: str) -> str:
    """
    Utility helper to clean, strip and normalize text fields.
    """
    if val is None:
        return ""
    return val.strip()
