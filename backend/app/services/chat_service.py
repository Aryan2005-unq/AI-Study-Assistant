"""
Chat session management service.
"""

from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.chat import ChatSession, ChatMessage
from app.models.note import Note
from app.services import ai_service


async def get_or_create_session(
    db: AsyncSession,
    user_id: str,
    session_id: Optional[str] = None,
    note_id: Optional[str] = None,
) -> ChatSession:
    """Get an existing chat session or create a new one."""
    if session_id:
        result = await db.execute(
            select(ChatSession)
            .options(selectinload(ChatSession.messages))
            .where(ChatSession.id == session_id, ChatSession.user_id == user_id)
        )
        session = result.scalar_one_or_none()
        if session:
            return session

    # Create new session
    session = ChatSession(user_id=user_id, note_id=note_id)
    db.add(session)
    await db.flush()
    await db.refresh(session)
    return session


async def send_message(
    db: AsyncSession,
    user_id: str,
    message: str,
    session_id: Optional[str] = None,
    note_id: Optional[str] = None,
) -> tuple:
    """Process a user message and get an AI response."""
    session = await get_or_create_session(db, user_id, session_id, note_id)

    # Save user message
    user_msg = ChatMessage(
        session_id=session.id,
        role="user",
        content=message,
    )
    db.add(user_msg)
    await db.flush()

    # Build context from note if available
    context = None
    effective_note_id = note_id or session.note_id
    if effective_note_id:
        result = await db.execute(
            select(Note).where(Note.id == effective_note_id, Note.user_id == user_id)
        )
        note = result.scalar_one_or_none()
        if note:
            context = note.content
            # Update session title on first message
            if not session.note_id:
                session.note_id = note.id

    # Build conversation history
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session.id)
        .order_by(ChatMessage.created_at)
    )
    history_msgs = list(result.scalars().all())

    history = [
        {"role": m.role, "content": m.content}
        for m in history_msgs[:-1]  # exclude the message we just added
    ]

    # Get AI response
    if context:
        ai_response = await ai_service.ask_question(message, context, history)
    else:
        ai_response = await ai_service.chat_with_ai(message)

    # Save assistant message
    assistant_msg = ChatMessage(
        session_id=session.id,
        role="assistant",
        content=ai_response,
    )
    db.add(assistant_msg)
    await db.flush()

    # Update session title from first message
    if len(history_msgs) <= 1:
        session.title = message[:50] + ("..." if len(message) > 50 else "")
        await db.flush()

    return session, ai_response


async def get_user_sessions(
    db: AsyncSession, user_id: str
) -> List[ChatSession]:
    """Get all chat sessions for a user."""
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == user_id)
        .order_by(ChatSession.created_at.desc())
    )
    return list(result.scalars().all())


async def get_session_with_messages(
    db: AsyncSession, session_id: str, user_id: str
) -> Optional[ChatSession]:
    """Get a session with all its messages."""
    result = await db.execute(
        select(ChatSession)
        .options(selectinload(ChatSession.messages))
        .where(ChatSession.id == session_id, ChatSession.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def delete_session(
    db: AsyncSession, session_id: str, user_id: str
) -> bool:
    """Delete a chat session."""
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id, ChatSession.user_id == user_id
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        return False
    await db.delete(session)
    await db.flush()
    return True
