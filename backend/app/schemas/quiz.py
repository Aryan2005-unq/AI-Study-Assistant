"""
Quiz request/response schemas.
"""

from datetime import datetime
from typing import Optional, List, Dict

from pydantic import BaseModel, Field


# ── Request Schemas ──────────────────────────────────────

class QuizGenerateRequest(BaseModel):
    note_id: str
    num_questions: int = Field(default=5, ge=1, le=20)


class QuizSubmitAnswer(BaseModel):
    question_id: str
    selected_answer: str


class QuizSubmitRequest(BaseModel):
    answers: List[QuizSubmitAnswer]


# ── Response Schemas ─────────────────────────────────────

class QuizQuestionResponse(BaseModel):
    id: str
    question_text: str
    options: Dict[str, str]
    order: int

    model_config = {"from_attributes": True}


class QuizQuestionWithAnswer(QuizQuestionResponse):
    correct_answer: str
    explanation: Optional[str] = None


class QuizResponse(BaseModel):
    id: str
    title: str
    note_id: str
    total_questions: int
    score: Optional[int] = None
    created_at: datetime
    questions: List[QuizQuestionResponse] = []

    model_config = {"from_attributes": True}


class QuizResultResponse(BaseModel):
    quiz_id: str
    score: int
    total_questions: int
    percentage: float
    results: List[dict]
