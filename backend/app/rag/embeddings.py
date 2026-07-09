import logging
from typing import List
from sentence_transformers import SentenceTransformer
from app.rag.config import EMBEDDING_MODEL_NAME

# Setup logger for tracing model loads
logger = logging.getLogger("rag_embeddings")

# Global singleton reference for the embedding model
_embedding_model: SentenceTransformer = None


def get_embedding_model() -> SentenceTransformer:
    """
    Lazy-loads and returns the SentenceTransformer model singleton.
    """
    global _embedding_model
    if _embedding_model is None:
        logger.info(f"Loading SentenceTransformer model: {EMBEDDING_MODEL_NAME}...")
        _embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)
        logger.info("SentenceTransformer model loaded successfully.")
    return _embedding_model


def generate_embedding(text: str) -> List[float]:
    """
    Generates a dense vector embedding for a given text string.
    """
    model = get_embedding_model()
    # encode returns a numpy array, convert it to a standard python list of floats
    vector = model.encode(text)
    return vector.tolist()


def generate_embeddings(texts: List[str]) -> List[List[float]]:
    """
    Generates dense vector embeddings for a list of text strings in batch.
    """
    if not texts:
        return []
    model = get_embedding_model()
    vectors = model.encode(texts)
    return [v.tolist() for v in vectors]


def format_project_for_embedding(
    project_title: str,
    tech_stack: str,
    problem_statement: str,
    solution_summary: str,
    outcome: str,
    client_industry: str = None,
    project_url: str = None
) -> str:
    """
    Formats the project data fields into a structured text representation 
    suitable for generating rich semantic embeddings.
    """
    industry_str = f" Client Industry: {client_industry.strip()}." if client_industry else ""
    url_str = f" Project URL: {project_url.strip()}." if project_url else ""
    
    return (
        f"Project Title: {project_title.strip()}\n"
        f"Problem Statement: {problem_statement.strip()}\n"
        f"Solution Summary: {solution_summary.strip()}\n"
        f"Outcome: {outcome.strip()}\n"
        f"Technologies/Tech Stack: {tech_stack.strip()}\n"
        f"{industry_str}{url_str}"
    ).strip()
