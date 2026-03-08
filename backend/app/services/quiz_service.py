"""
Quiz business logic service.
"""

from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.quiz import Quiz, QuizQuestion
from app.models.note import Note
from app.services import ai_service


async def generate_quiz(
    db: AsyncSession, note_id: str, user_id: str, num_questions: int = 5
) -> Quiz:
    """Generate a quiz from a note using AI."""
    # Fetch the note
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.user_id == user_id)
    )
    note = result.scalar_one_or_none()
    if not note:
        raise ValueError("Note not found")

    # Generate questions via AI service
    questions_data = await ai_service.generate_quiz_questions(
        note.content, num_questions
    )

    # Create quiz record
    quiz = Quiz(
        title=f"Quiz: {note.title}",
        note_id=note_id,
        user_id=user_id,
        total_questions=len(questions_data),
    )
    db.add(quiz)
    await db.flush()

    # Create question records
    for idx, q_data in enumerate(questions_data):
        question = QuizQuestion(
            quiz_id=quiz.id,
            question_text=q_data["question_text"],
            options=q_data["options"],
            correct_answer=q_data["correct_answer"],
            explanation=q_data.get("explanation", ""),
            order=idx + 1,
        )
        db.add(question)

    await db.flush()
    await db.refresh(quiz)
    return quiz


async def get_quiz_by_id(
    db: AsyncSession, quiz_id: str, user_id: str
) -> Optional[Quiz]:
    """Retrieve a quiz with its questions."""
    result = await db.execute(
        select(Quiz)
        .options(selectinload(Quiz.questions))
        .where(Quiz.id == quiz_id, Quiz.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def get_quizzes_for_user(
    db: AsyncSession, user_id: str
) -> List[Quiz]:
    """Retrieve all quizzes for a user."""
    result = await db.execute(
        select(Quiz)
        .options(selectinload(Quiz.questions))
        .where(Quiz.user_id == user_id)
        .order_by(Quiz.created_at.desc())
    )
    return list(result.scalars().all())


async def submit_quiz(
    db: AsyncSession,
    quiz_id: str,
    user_id: str,
    answers: List[dict],
) -> dict:
    """Grade a submitted quiz and return results."""
    quiz = await get_quiz_by_id(db, quiz_id, user_id)
    if not quiz:
        raise ValueError("Quiz not found")

    # Build answer lookup
    answer_map = {a["question_id"]: a["selected_answer"] for a in answers}

    score = 0
    results = []
    for question in sorted(quiz.questions, key=lambda q: q.order):
        selected = answer_map.get(question.id)
        is_correct = selected == question.correct_answer
        if is_correct:
            score += 1
        results.append(
            {
                "question_id": question.id,
                "question_text": question.question_text,
                "selected_answer": selected,
                "correct_answer": question.correct_answer,
                "is_correct": is_correct,
                "explanation": question.explanation,
            }
        )

    # Save score
    quiz.score = score
    await db.flush()

    return {
        "quiz_id": quiz.id,
        "score": score,
        "total_questions": quiz.total_questions,
        "percentage": round((score / quiz.total_questions) * 100, 1) if quiz.total_questions > 0 else 0,
        "results": results,
    }
