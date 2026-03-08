"""
Chat/AI request/response schemas.
"""

from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel, Field


# ── Request Schemas ──────────────────────────────────────

class ChatMessageCreate(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000)
    note_id: Optional[str] = None
    session_id: Optional[str] = None


class SummarizeRequest(BaseModel):
    note_id: str


# ── Response Schemas ─────────────────────────────────────

class ChatMessageResponse(BaseModel):
    id: str
    role: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatSessionResponse(BaseModel):
    id: str
    title: str
    note_id: Optional[str] = None
    created_at: datetime
    messages: List[ChatMessageResponse] = []

    model_config = {"from_attributes": True}


class ChatSessionListItem(BaseModel):
    id: str
    title: str
    note_id: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AIResponse(BaseModel):
    message: str
    session_id: str


class SummarizeResponse(BaseModel):
    note_id: str
    summary: str
