"""
Quiz API routes.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.quiz import (
    QuizGenerateRequest,
    QuizSubmitRequest,
    QuizResponse,
    QuizResultResponse,
    QuizQuestionWithAnswer,
)
from app.services import quiz_service

router = APIRouter(prefix="/api/quizzes", tags=["Quizzes"])


@router.post("/generate", response_model=QuizResponse, status_code=status.HTTP_201_CREATED)
async def generate_quiz(
    request: QuizGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a new quiz from a study note using AI."""
    try:
        quiz = await quiz_service.generate_quiz(
            db, request.note_id, current_user.id, request.num_questions
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))

    # Re-fetch with questions loaded
    quiz_full = await quiz_service.get_quiz_by_id(db, quiz.id, current_user.id)
    return QuizResponse.model_validate(quiz_full)


@router.get("/", response_model=list[QuizResponse])
async def list_quizzes(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all quizzes for the current user."""
    quizzes = await quiz_service.get_quizzes_for_user(db, current_user.id)
    return [QuizResponse.model_validate(q) for q in quizzes]


@router.get("/{quiz_id}", response_model=QuizResponse)
async def get_quiz(
    quiz_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific quiz with questions (answers hidden)."""
    quiz = await quiz_service.get_quiz_by_id(db, quiz_id, current_user.id)
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    return QuizResponse.model_validate(quiz)


@router.post("/{quiz_id}/submit", response_model=QuizResultResponse)
async def submit_quiz(
    quiz_id: str,
    submission: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit quiz answers and get graded results."""
    try:
        result = await quiz_service.submit_quiz(
            db,
            quiz_id,
            current_user.id,
            [a.model_dump() for a in submission.answers],
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    return QuizResultResponse(**result)
