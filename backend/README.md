<<<<<<< HEAD
# Bid Agent Backend API

A secure, high-performance FastAPI backend serving as the foundation for the **Bid Agent** application. It implements comprehensive User Authentication, Role-Based Access Control (RBAC), Knowledge Base (KB) ingestion, and a Retrieval-Augmented Generation (RAG) pipeline for generating highly tailored cover letters using **Qdrant Vector Database**, **SentenceTransformers**, and the **Groq API**.

---

## 🚀 Key Features

### 1. User Authentication & Role-Based Access Control (RBAC)
- **Secure Registration & Login**: Hashed passwords with `bcrypt` and JWT-based access/refresh token workflows.
- **Password Recovery**: Integrated Forgot/Reset password flows.
- **Multi-Role Authorization**: Route protection with granular role-based checks (e.g., `admin`, `team` permissions).
- **Default Admin Account Seeding**: Automatic database seeding of a default admin user on startup if no admin is present.

### 2. Knowledge Base Ingestion Pipeline (Admin Only)
- **CSV Ingestion**: Upload custom CSV spreadsheets of historical projects (`/kb/upload`).
- **Validation**: Schema enforcement for required fields (Project Title, Tech Stack, Problem Statement, Solution Summary, Outcome).
- **Local Embedding Generation**: Automatically loads the SentenceTransformer model (`all-MiniLM-L6-v2`) locally to compute 384-dimensional dense vectors for project descriptions.
- **Hybrid Storage**: 
  - Upserts high-dimensional project vectors directly into **Qdrant**.
  - Tracks upload batch metadata (active/inactive state, filename, uploaded by, record counts) in **MongoDB**.

### 3. RAG & Tailored Generation Pipeline (Authenticated Users)
- **Active Context Filtering**: Search queries are matched only against vectors associated with active upload batches.
- **Dense Similarity Retrieval**: Cosine distance similarity search in Qdrant fetches the top `k` most relevant past projects matching a client's lead/job description.
- **Groq LLM Generation**: Dynamically formats prompt templates with retrieved project contexts and calls the Groq Chat Completions API (`llama-3.3-70b-versatile`) to write custom, targeted cover letters.

---

## 🛠️ Technology Stack

- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Asynchronous Python Web Framework)
- **Database**: [MongoDB](https://www.mongodb.com/) (using `motor` async MongoDB client)
- **Vector Database**: [Qdrant](https://qdrant.tech/)
- **Embeddings Model**: [SentenceTransformers](https://www.sbert.net/) (`all-MiniLM-L6-v2`)
- **LLM Provider**: [Groq API](https://groq.com/) (`llama-3.3-70b-versatile`)
- **Cryptography & Security**: `python-jose` (JWT), `passlib[bcrypt]` (Password Hashing)

---

## 📁 Directory Structure

```text
backend/
├── app/
│   ├── database/
│   │   ├── mongodb.py       # MongoDB client configuration & seeding logic
│   ├── models/
│   │   └── user_model.py    # Database schema model for Users
│   ├── rag/
│   │   ├── config.py        # Environment settings for Qdrant, Groq & Embeddings
│   │   ├── csv_processor.py # CSV parser and validation routines
│   │   ├── db.py            # MongoDB batch metadata CRUD operations
│   │   ├── embeddings.py    # SentenceTransformer model manager & formatting
│   │   ├── generation.py    # Orchestrates cover letter RAG prompt completion
│   │   ├── groq_client.py   # Groq Chat Completions API integration & error handling
│   │   ├── models.py        # RAG database schemas
│   │   ├── prompts.py       # System and User templates for LLM generation
│   │   ├── qdrant.py        # Qdrant client connection & vector management
│   │   ├── routes.py        # Knowledge Base and RAG API endpoints
│   │   ├── schemas.py       # Pydantic models for request/response serialization
│   │   ├── services.py      # Core orchestration services for ingestion/retrieval
│   │   └── utils.py         # Helper utilities
│   ├── routes/
│   │   ├── admin.py         # Admin User management routes (CRUD users)
│   │   └── auth.py          # Signup, Signin, Password reset & token routes
│   ├── schemas/
│   │   └── user_schema.py   # Pydantic schemas for auth payload serialization
│   ├── services/
│   │   ├── admin_service.py # Admin actions (activate/deactivate/delete users)
│   │   └── auth_service.py  # Auth operations (login, signup, token validation)
│   ├── utils/
│   │   ├── auth_helper.py   # FastAPI depends helpers for route authentication
│   │   └── security.py      # Password hashing and token generation helpers
│   └── main.py              # FastAPI app initialization, routes registration & startup lifespan hooks
├── .env.example             # Template env config file
├── .gitignore               # Configured gitignore excluding secret/key files
├── main.py                  # CLI entry point (Hello World)
├── pyproject.toml           # Project dependencies & packaging config
├── requirements.txt         # Pinned packages
└── uv.lock                  # UV package manager lockfile
```

---

## ⚙️ Setup & Installation

### 1. Prerequisites
- **Python**: Version 3.11 or higher.
- **MongoDB**: A running local or Atlas cloud instance.
- **Qdrant**: A running local instance (Docker) or a Qdrant Cloud cluster account.
- **Groq API Key**: An active API Key from Groq console.

### 2. Installation
Clone the repository and navigate to the project directory:
```bash
git clone <repository_url>
cd backend
```

Create and activate a virtual environment:
```bash
# Using python venv
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Or using uv package manager
uv venv
```

Install the dependencies:
```bash
pip install -r requirements.txt

# Or if using uv
uv pip install -r requirements.txt
```

### 3. Environment Variables
Copy the `.env.example` file to create a local `.env` configuration file:
```bash
cp .env.example .env
```
Open `.env` and fill in your connection details and API keys:
- `MONGODB_URL`: Connection string for MongoDB (default: `mongodb://localhost:27017/`).
- `QDRANT_URL` & `QDRANT_API_KEY`: Credentials for your Qdrant instance.
- `GROQ_API_KEY`: Your Groq API key.
- `SECRET_KEY` & `REFRESH_SECRET_KEY`: Long, random strings for JWT security.
- `ADMIN_EMAIL` & `ADMIN_PASSWORD`: Credentials for the automatically seeded default admin user.

---

## 🚀 Running the Server

Start the FastAPI application using `uvicorn`:

```bash
uvicorn app.main:app --reload --port 8000
```

Once running, the interactive Swagger documentation will be available at:
👉 **[http://localhost:8000/docs](http://localhost:8000/docs)**

---

## 🔑 Default Admin Access

On initial server startup, the application automatically seeds a default admin user if no admin exists in the MongoDB database. You can sign in immediately at the `/signin` endpoint using the credentials specified in your `.env` file (defaults to `admin@bidagent.com` / `admin123`).

---

## 📡 API Endpoints Summary

### Authentication & Authorization (`/`)
- `POST /signup` - Register a new user account.
- `POST /signin` - Authenticate credentials and receive JWT access & refresh tokens.
- `POST /refresh` - Request a new access token using a refresh token.
- `POST /forgot-password` - Request a password reset email/code.
- `POST /reset-password` - Update the password using a reset token.
- `GET /me` - Retrieve current user profile (Authenticated).
- `GET /admin-only` - Privilege check route (Admin role only).
- `GET /team-only` - Privilege check route (Admin/Team roles).

### Admin User Management (`/admin/users`) (Admin Only)
- `GET /admin/users` - Retrieve all registered users.
- `GET /admin/users/{user_id}` - Retrieve details of a specific user.
- `PATCH /admin/users/{user_id}` - Update profile information of a user.
- `PATCH /admin/users/{user_id}/activate` - Activate a user account.
- `PATCH /admin/users/{user_id}/deactivate` - Deactivate a user account.
- `DELETE /admin/users/{user_id}` - Permanently delete a user account.

### Knowledge Base Ingestion (`/kb`) (Admin Only)
- `POST /kb/upload` - Upload a historical projects CSV, generate embeddings, and save to Qdrant/MongoDB.
- `GET /kb/batches` - Retrieve metadata of all uploaded CSV batches.
- `PATCH /kb/batches/{id}/toggle` - Enable or disable an upload batch (inactive batches are excluded from search retrieval).
- `DELETE /kb/batches/{id}` - Permanently delete a batch, removing Qdrant vector points and MongoDB metadata.

### RAG Retrieval & Generation (`/rag`) (Authenticated)
- `POST /rag/retrieve` - Fetch the top `k` relevant historical projects for a lead description.
- `POST /rag/generate-cover-letter` - Query Qdrant for matching context and complete the generation using the Groq LLM API.
=======
# Bid_Agent
AI-powered Bid Proposal Generator using FastAPI, RAG, Qdrant, Sentence Transformers, Groq LLM, MongoDB, and JWT Authentication with Role-Based Access Control.
>>>>>>> 8a1c2659351125e7022c8551ab4d01299da123fa
