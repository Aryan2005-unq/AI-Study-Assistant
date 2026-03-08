"""
AI / Chat API routes.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.chat import (
    ChatMessageCreate,
    SummarizeRequest,
    SummarizeResponse,
    AIResponse,
    ChatSessionResponse,
    ChatSessionListItem,
)
from app.services import ai_service, note_service, chat_service

router = APIRouter(prefix="/api/ai", tags=["AI"])


@router.post("/summarize", response_model=SummarizeResponse)
async def summarize_note(
    request: SummarizeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate an AI summary for a note."""
    note = await note_service.get_note_by_id(db, request.note_id, current_user.id)
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")

    try:
        summary = await ai_service.summarize_text(note.content)
    except RuntimeError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))

    # Save summary to note
    note.summary = summary
    await db.flush()

    return SummarizeResponse(note_id=note.id, summary=summary)


@router.post("/chat", response_model=AIResponse)
async def chat(
    request: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a message to the AI assistant."""
    try:
        session, response = await chat_service.send_message(
            db,
            user_id=current_user.id,
            message=request.message,
            session_id=request.session_id,
            note_id=request.note_id,
        )
    except RuntimeError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))

    return AIResponse(message=response, session_id=session.id)


@router.get("/sessions", response_model=list[ChatSessionListItem])
async def list_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all chat sessions for the current user."""
    sessions = await chat_service.get_user_sessions(db, current_user.id)
    return [ChatSessionListItem.model_validate(s) for s in sessions]


@router.get("/sessions/{session_id}", response_model=ChatSessionResponse)
async def get_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a chat session with all messages."""
    session = await chat_service.get_session_with_messages(
        db, session_id, current_user.id
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
    return ChatSessionResponse.model_validate(session)


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a chat session."""
    deleted = await chat_service.delete_session(db, session_id, current_user.id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Session not found"
        )
