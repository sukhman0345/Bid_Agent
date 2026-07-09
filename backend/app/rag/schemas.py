from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class ProjectResult(BaseModel):
    project_title: str = Field(..., description="Title of the retrieved historical project")
    tech_stack: str = Field(..., description="Technologies used in the project")
    problem_statement: str = Field(..., description="Problem description of the project")
    solution_summary: str = Field(..., description="Solution implemented for the project")
    outcome: str = Field(..., description="Project results and outcome details")
    client_industry: Optional[str] = Field(None, description="Industry or domain of the project")
    project_url: Optional[str] = Field(None, description="Web link or repository URL of the project")
    score: float = Field(..., description="Cosine similarity score from Qdrant search")
    batch_id: str = Field(..., description="Batch ID this project was uploaded in")

    class Config:
        from_attributes = True


class RetrieveRequest(BaseModel):
    lead_text: str = Field(..., min_length=5, description="Text description of the submitted lead to match against")
    top_k: int = Field(5, ge=1, le=50, description="Number of top relevant projects to retrieve")


class RetrieveResponse(BaseModel):
    retrieved_projects: List[ProjectResult] = Field(..., description="List of top matched projects and their details")


class BatchResponse(BaseModel):
    id: str = Field(..., description="Unique Batch identifier")
    filename: str = Field(..., description="Original name of the uploaded CSV file")
    uploaded_at: datetime = Field(..., description="Timestamp of file upload")
    uploaded_by: str = Field(..., description="User ID or identifier of the admin who performed the upload")
    is_active: bool = Field(..., description="Status flag showing if this batch is active for retrievals")
    total_records: int = Field(..., description="Total count of successfully imported project rows in this batch")

    class Config:
        from_attributes = True


class UploadResponse(BaseModel):
    message: str = Field(..., description="Success message describing the outcome")
    batch_id: str = Field(..., description="Unique batch ID generated for this upload")
    total_records: int = Field(..., description="Total count of project documents stored")


class GenerateCoverLetterRequest(BaseModel):
    lead_text: str = Field(..., min_length=5, description="Text description of the lead or job post")
    top_k: int = Field(5, ge=1, le=50, description="Number of top relevant projects to retrieve for context")
    tone: Optional[str] = Field(None, description="Optional prompt/tone template type (e.g. friendly, professional, direct, qa, polish)")


class GenerateCoverLetterResponse(BaseModel):
    cover_letter: str = Field(..., description="The generated professional cover letter")
    retrieved_projects: List[ProjectResult] = Field(..., description="The context project sources utilized")


