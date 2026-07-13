from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.routes.auth import router as auth_router
from app.routes.admin import router as admin_router
from app.database.mongodb import seed_admin
from app.rag import kb_router, rag_router
from app.prompt_engine import prompts_router, seed_prompt_engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Run admin user seeding on startup
    try:
        await seed_admin()
    except Exception as e:
        print(f"[*] WARNING: Could not seed admin user on startup: {e}")
        print("[*] Please ensure MongoDB is running and available.")
    
    # Run prompt templates seeding on startup
    try:
        await seed_prompt_engine()
    except Exception as e:
        print(f"[*] WARNING: Could not seed prompt templates on startup: {e}")
        print("[*] Please ensure MongoDB is running and available.")
        
    # Run AI provider configurations seeding on startup
    try:
        from app.database.mongodb import seed_ai_provider_configs
        await seed_ai_provider_configs()
    except Exception as e:
        print(f"[*] WARNING: Could not seed AI provider configurations on startup: {e}")
        print("[*] Please ensure MongoDB is running and available.")
    
    # Initialize Qdrant collection on startup
    try:
        from app.rag.qdrant import ensure_collection
        await ensure_collection()
    except Exception as e:
        print(f"[*] WARNING: Could not initialize Qdrant collection on startup: {e}")
        print("[*] Please ensure Qdrant service is online.")
        
    yield


app = FastAPI(
    title="Bid Agent Backend",
    description="Authentication and Role-Based Access Control API for Bid Agent",
    version="1.0.0",
    lifespan=lifespan
)

app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(kb_router)
app.include_router(rag_router)
app.include_router(prompts_router)


@app.get("/")
def read_root():
    return {
        "message": "Welcome to Bid Agent Backend API",
        "docs_url": "/docs"
    }

