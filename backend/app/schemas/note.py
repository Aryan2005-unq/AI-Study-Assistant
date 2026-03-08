"""
Note request/response schemas.
"""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


# ── Request Schemas ──────────────────────────────────────

class NoteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: str = Field(..., min_length=1)
    subject: Optional[str] = Field(None, max_length=100)
    tags: Optional[str] = Field(None, max_length=500)


class NoteUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    content: Optional[str] = Field(None, min_length=1)
    subject: Optional[str] = Field(None, max_length=100)
    tags: Optional[str] = Field(None, max_length=500)


# ── Response Schemas ─────────────────────────────────────

class NoteResponse(BaseModel):
    id: str
    title: str
    content: str
    summary: Optional[str] = None
    subject: Optional[str] = None
    tags: Optional[str] = None
    user_id: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class NoteListResponse(BaseModel):
    notes: List[NoteResponse]
    total: int
    page: int
    page_size: int
