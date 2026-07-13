import os
from dotenv import load_dotenv

# Ensure environment variables are loaded
load_dotenv()

# Qdrant configuration
QDRANT_URL = os.getenv("QDRANT_URL")
QDRANT_API_KEY = os.getenv("QDRANT_API_KEY")
QDRANT_TIMEOUT = int(os.getenv("QDRANT_TIMEOUT", "60"))

# Check that Qdrant credentials are provided
if not QDRANT_URL:
    raise ValueError("QDRANT_URL must be specified in the environment variables.")

# Embedding model settings
# Using 'all-MiniLM-L6-v2' which is standard, lightweight, fast, and generates 384-dimensional embeddings.
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "all-MiniLM-L6-v2")
EMBEDDING_DIMENSION = int(os.getenv("EMBEDDING_DIMENSION", "384"))

# Vector database collection configuration
QDRANT_COLLECTION_NAME = os.getenv("QDRANT_COLLECTION_NAME", "historical_projects")

# Database collections names
MONGODB_BATCHES_COLLECTION = "batches"

# Groq API configuration removed (now dynamically managed from DB)

