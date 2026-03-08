"""
Notes CRUD service.
"""

from typing import Optional, Tuple, List

from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.note import Note
from app.schemas.note import NoteCreate, NoteUpdate


async def create_note(db: AsyncSession, note_data: NoteCreate, user_id: str) -> Note:
    """Create a new study note."""
    note = Note(
        title=note_data.title,
        content=note_data.content,
        subject=note_data.subject,
        tags=note_data.tags,
        user_id=user_id,
    )
    db.add(note)
    await db.flush()
    await db.refresh(note)
    return note


async def get_note_by_id(db: AsyncSession, note_id: str, user_id: str) -> Optional[Note]:
    """Retrieve a single note owned by the given user."""
    result = await db.execute(
        select(Note).where(Note.id == note_id, Note.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def get_notes(
    db: AsyncSession,
    user_id: str,
    page: int = 1,
    page_size: int = 20,
    subject: Optional[str] = None,
    search: Optional[str] = None,
) -> Tuple[List[Note], int]:
    """Retrieve paginated notes for a user with optional filters."""
    query = select(Note).where(Note.user_id == user_id)

    if subject:
        query = query.where(Note.subject == subject)

    if search:
        search_term = f"%{search}%"
        query = query.where(
            or_(
                Note.title.ilike(search_term),
                Note.content.ilike(search_term),
                Note.tags.ilike(search_term),
            )
        )

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()

    # Apply pagination
    query = query.order_by(Note.updated_at.desc())
    query = query.offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(query)
    notes = list(result.scalars().all())

    return notes, total


async def update_note(
    db: AsyncSession, note: Note, note_data: NoteUpdate
) -> Note:
    """Update fields on an existing note."""
    update_data = note_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(note, field, value)
    await db.flush()
    await db.refresh(note)
    return note


async def delete_note(db: AsyncSession, note: Note) -> None:
    """Delete a note."""
    await db.delete(note)
    await db.flush()
