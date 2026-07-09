from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class BatchMetadata(BaseModel):
    """
    Model representing batch upload metadata stored in MongoDB.
    """
    id: Optional[str] = Field(None, alias="_id")
    filename: str
    uploaded_at: datetime
    uploaded_by: str
    is_active: bool = True
    total_records: int


class ProjectDocument(BaseModel):
    """
    Model representing a single historical project extracted from a CSV row.
    """
    project_title: str
    tech_stack: str
    problem_statement: str
    solution_summary: str
    outcome: str
    client_industry: Optional[str] = None
    project_url: Optional[str] = None
