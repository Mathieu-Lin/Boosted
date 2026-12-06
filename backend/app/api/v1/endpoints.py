import random
from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import case, func, or_
from sqlmodel import Session, select

from app.core.database import get_session
from app.models.flashcard import (
    Folder,
    FolderCreate,
    FolderRead,
    FolderUpdate,
    Deck,
    DeckCreate,
    DeckRead,
    DeckUpdate,
    Card,
    CardBase,
    CardRead,
    CardUpdate,
    Book,
    BookCreate,
    BookRead,
    BookUpdate,
    Lesson,
    LessonCreate,
    LessonRead,
    LessonUpdate,
)
from app.services.scheduler import compute_next_review

router = APIRouter()


class ReviewPayload(BaseModel):
    rating: int = Field(ge=1, le=4)  # 1=Again, 2=Hard, 3=Good, 4=Easy


class ExportCardItem(BaseModel):
    front: str
    back: str
    extra_options: Optional[str] = None
    due_date: Optional[datetime] = None
    fsrs_state: str = "{}"


class ExportDeckItem(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    folder_name: Optional[str] = None
    cards: list[ExportCardItem] = Field(default_factory=list)


class ExportFolderItem(BaseModel):
    name: str
    description: Optional[str] = None
    color: str = "indigo"


class ExportLessonItem(BaseModel):
    title: str
    content: str = ""
    exercise_prompt: str = ""
    exercise_solution: str = ""
    order_index: int = 0
    completed: bool = False


class ExportBookItem(BaseModel):
    title: str
    description: Optional[str] = None
    language: Optional[str] = None
    category: Optional[str] = None
    cover_color: str = "indigo"
    lessons: list[ExportLessonItem] = Field(default_factory=list)


class DataBackupPayload(BaseModel):
    version: int = 6
    scope: Optional[str] = None
    exported_at: Optional[datetime] = None
    mode: Literal["merge", "replace"] = "merge"
    target_folder_id: Optional[int] = None
    target_category: Optional[str] = None
    target_deck_id: Optional[int] = None
    target_book_id: Optional[int] = None
    folders: list[ExportFolderItem] = Field(default_factory=list)
    decks: list[ExportDeckItem] = Field(default_factory=list)
    cards: list[ExportCardItem] = Field(default_factory=list)
    books: list[ExportBookItem] = Field(default_factory=list)
    lessons: list[ExportLessonItem] = Field(default_factory=list)


def _clean_optional_str(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped if stripped else None


def _deck_to_read(deck: Deck, session: Session) -> DeckRead:
    now = datetime.now(timezone.utc)
    row = session.exec(
        select(
            func.count(Card.id),
            func.coalesce(func.sum(case((Card.due_date <= now, 1), else_=0)), 0),
        ).where(Card.deck_id == deck.id)
    ).one()

    folder_name = None
    if deck.folder_id is not None:
        folder = session.get(Folder, deck.folder_id)
        folder_name = folder.name if folder else None

    return DeckRead(
        id=deck.id,
        title=deck.title,
        description=deck.description,
        category=deck.category,
        folder_id=deck.folder_id,
        folder_name=folder_name,
        created_at=deck.created_at,
        total_cards=int(row[0] or 0),
        due_cards=int(row[1] or 0),
    )


def _book_to_read(book: Book, session: Session) -> BookRead:
    row = session.exec(
        select(
            func.count(Lesson.id),
            func.coalesce(func.sum(case((Lesson.completed == True, 1), else_=0)), 0),  # noqa: E712
        ).where(Lesson.book_id == book.id)
    ).one()
    return BookRead(
        id=book.id,
        title=book.title,
        description=book.description,
        language=book.language,
        category=book.category,
        cover_color=book.cover_color,
        created_at=book.created_at,
        lesson_count=int(row[0] or 0),
        completed_lessons=int(row[1] or 0),
    )


# ==============================================================================
# EXPORT & IMPORT (Global + Granular: Folder, Category, Deck, Book, Language)
# ==============================================================================
@router.get("/export")
def export_data(
    folder_id: Optional[int] = Query(default=None),
    deck_id: Optional[int] = Query(default=None),
    category: Optional[str] = Query(default=None),
    book_id: Optional[int] = Query(default=None),
    books_only: bool = Query(default=False),
    language: Optional[str] = Query(default=None),
    session: Session = Depends(get_session),
):
    folders: list[Folder] = []
    decks: list[Deck] = []
    cards: list[Card] = []
    books: list[Book] = []
    lessons: list[Lesson] = []
    scope = "all"

    if deck_id is not None:
        scope = "deck"
        deck = session.get(Deck, deck_id)
        if not deck:
            raise HTTPException(status_code=404, detail="Deck not found")
        decks = [deck]
        cards = list(session.exec(select(Card).where(Card.deck_id == deck_id).order_by(Card.id.asc())).all())
        if deck.folder_id is not None:
            parent_folder = session.get(Folder, deck.folder_id)
            if parent_folder:
                folders = [parent_folder]
    elif folder_id is not None:
        scope = "folder"
        folder = session.get(Folder, folder_id)
        if not folder:
            raise HTTPException(status_code=404, detail="Folder not found")
        folders = [folder]
        deck_stmt = select(Deck).where(Deck.folder_id == folder_id).order_by(Deck.id.asc())
        if category and category.strip():
            deck_stmt = deck_stmt.where(Deck.category.ilike(category.strip()))
        decks = list(session.exec(deck_stmt).all())
        deck_ids = [d.id for d in decks if d.id is not None]
        if deck_ids:
            cards = list(session.exec(select(Card).where(Card.deck_id.in_(deck_ids)).order_by(Card.id.asc())).all())
    elif category and category.strip():
        scope = "category"
        decks = list(
            session.exec(
                select(Deck).where(Deck.category.ilike(category.strip())).order_by(Deck.id.asc())
            ).all()
        )
        deck_ids = [d.id for d in decks if d.id is not None]
        if deck_ids:
            cards = list(session.exec(select(Card).where(Card.deck_id.in_(deck_ids)).order_by(Card.id.asc())).all())
        folder_ids = list({d.folder_id for d in decks if d.folder_id is not None})
        if folder_ids:
            folders = list(
                session.exec(select(Folder).where(Folder.id.in_(folder_ids)).order_by(Folder.name.asc())).all()
            )
    elif book_id is not None:
        scope = "book"
        book = session.get(Book, book_id)
        if not book:
            raise HTTPException(status_code=404, detail="Book not found")
        books = [book]
        lessons = list(
            session.exec(
                select(Lesson)
                .where(Lesson.book_id == book_id)
                .order_by(Lesson.order_index.asc(), Lesson.id.asc())
            ).all()
        )
    elif books_only or (language and language.strip()):
        scope = "books"
        book_stmt = select(Book).order_by(Book.id.asc())
        if language and language.strip():
            book_stmt = book_stmt.where(Book.language.ilike(language.strip()))
        books = list(session.exec(book_stmt).all())
        book_ids = [b.id for b in books if b.id is not None]
        if book_ids:
            lessons = list(
                session.exec(
                    select(Lesson)
                    .where(Lesson.book_id.in_(book_ids))
                    .order_by(Lesson.order_index.asc(), Lesson.id.asc())
                ).all()
            )
    else:
        folders = list(session.exec(select(Folder).order_by(Folder.name.asc())).all())
        decks = list(session.exec(select(Deck).order_by(Deck.id.asc())).all())
        cards = list(session.exec(select(Card).order_by(Card.id.asc())).all())
        books = list(session.exec(select(Book).order_by(Book.id.asc())).all())
        lessons = list(
            session.exec(select(Lesson).order_by(Lesson.order_index.asc(), Lesson.id.asc())).all()
        )

    folder_id_to_name = {f.id: f.name for f in folders}

    cards_by_deck: dict[int, list[dict]] = {}
    for card in cards:
        cards_by_deck.setdefault(card.deck_id, []).append({
            "front": card.front,
            "back": card.back,
            "extra_options": card.extra_options,
            "due_date": card.due_date.isoformat() if card.due_date else None,
            "fsrs_state": card.fsrs_state or "{}",
        })

    lessons_by_book: dict[int, list[dict]] = {}
    for lesson in lessons:
        lessons_by_book.setdefault(lesson.book_id, []).append({
            "title": lesson.title,
            "content": lesson.content,
            "exercise_prompt": lesson.exercise_prompt,
            "exercise_solution": lesson.exercise_solution,
            "order_index": lesson.order_index,
            "completed": lesson.completed,
        })

    return {
        "version": 6,
        "scope": scope,
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "folders": [
            {"name": f.name, "description": f.description, "color": f.color}
            for f in folders
        ],
        "decks": [
            {
                "title": d.title,
                "description": d.description,
                "category": d.category,
                "folder_name": folder_id_to_name.get(d.folder_id) if d.folder_id else None,
                "cards": cards_by_deck.get(d.id, []),
            }
            for d in decks
        ],
        "books": [
            {
                "title": b.title,
                "description": b.description,
                "language": b.language,
                "category": b.category,
                "cover_color": b.cover_color,
                "lessons": lessons_by_book.get(b.id, []),
            }
            for b in books
        ],
    }


@router.post("/import")
def import_data(payload: DataBackupPayload, session: Session = Depends(get_session)):
    now = datetime.now(timezone.utc)

    # --- Case 1: Import cards directly into an existing Deck ---
    if payload.target_deck_id is not None:
        target_deck = session.get(Deck, payload.target_deck_id)
        if not target_deck:
            raise HTTPException(status_code=404, detail="Target deck not found")

        incoming_cards: list[ExportCardItem] = list(payload.cards)
        for d_item in payload.decks:
            incoming_cards.extend(d_item.cards)

        cards_imported = 0
        for c_item in incoming_cards:
            if not c_item.front.strip() or not c_item.back.strip():
                continue
            due_dt = c_item.due_date or now
            if due_dt.tzinfo is None:
                due_dt = due_dt.replace(tzinfo=timezone.utc)
            session.add(
                Card(
                    deck_id=target_deck.id,
                    front=c_item.front,
                    back=c_item.back,
                    extra_options=c_item.extra_options,
                    due_date=due_dt,
                    fsrs_state=c_item.fsrs_state or "{}",
                )
            )
            cards_imported += 1

        session.commit()
        return {
            "folders_imported": 0,
            "decks_imported": 0,
            "cards_imported": cards_imported,
            "books_imported": 0,
            "lessons_imported": 0,
        }

    # --- Case 2: Import lessons directly into an existing Book ---
    if payload.target_book_id is not None:
        target_book = session.get(Book, payload.target_book_id)
        if not target_book:
            raise HTTPException(status_code=404, detail="Target book not found")

        incoming_lessons: list[ExportLessonItem] = list(payload.lessons)
        for b_item in payload.books:
            incoming_lessons.extend(b_item.lessons)

        current_count = int(
            session.exec(select(func.count(Lesson.id)).where(Lesson.book_id == target_book.id)).one() or 0
        )

        lessons_imported = 0
        for l_item in incoming_lessons:
            if not l_item.title.strip():
                continue
            current_count += 1
            session.add(
                Lesson(
                    book_id=target_book.id,
                    title=l_item.title.strip(),
                    content=l_item.content or "",
                    exercise_prompt=l_item.exercise_prompt or "",
                    exercise_solution=l_item.exercise_solution or "",
                    order_index=current_count,
                    completed=bool(l_item.completed),
                )
            )
            lessons_imported += 1

        session.commit()
        return {
            "folders_imported": 0,
            "decks_imported": 0,
            "cards_imported": 0,
            "books_imported": 0,
            "lessons_imported": lessons_imported,
        }

    # --- Case 3: Standard or Folder/Category-scoped Import ---
    forced_folder_id: Optional[int] = None
    if payload.target_folder_id is not None:
        if not session.get(Folder, payload.target_folder_id):
            raise HTTPException(status_code=404, detail="Target folder not found")
        forced_folder_id = payload.target_folder_id

    forced_category = _clean_optional_str(payload.target_category)

    if payload.mode == "replace" and forced_folder_id is None and forced_category is None:
        for lesson in session.exec(select(Lesson)).all():
            session.delete(lesson)
        for book in session.exec(select(Book)).all():
            session.delete(book)
        for card in session.exec(select(Card)).all():
            session.delete(card)
        for deck in session.exec(select(Deck)).all():
            session.delete(deck)
        for folder in session.exec(select(Folder)).all():
            session.delete(folder)
        session.commit()

    existing_folders = session.exec(select(Folder)).all()
    folder_map: dict[str, int] = {f.name.strip().lower(): f.id for f in existing_folders}

    folders_imported = 0
    if forced_folder_id is None:
        for f_item in payload.folders:
            clean_name = f_item.name.strip()
            if not clean_name:
                continue
            key = clean_name.lower()
            if key not in folder_map:
                new_folder = Folder(
                    name=clean_name,
                    description=_clean_optional_str(f_item.description),
                    color=f_item.color or "indigo",
                )
                session.add(new_folder)
                session.flush()
                folder_map[key] = new_folder.id
                folders_imported += 1

    decks_imported = 0
    cards_imported = 0

    for d_item in payload.decks:
        clean_title = d_item.title.strip()
        if not clean_title:
            continue

        target_folder_id = forced_folder_id
        if target_folder_id is None and d_item.folder_name and d_item.folder_name.strip():
            f_key = d_item.folder_name.strip().lower()
            if f_key not in folder_map:
                auto_folder = Folder(name=d_item.folder_name.strip(), color="indigo")
                session.add(auto_folder)
                session.flush()
                folder_map[f_key] = auto_folder.id
                folders_imported += 1
            target_folder_id = folder_map[f_key]

        new_deck = Deck(
            title=clean_title,
            description=_clean_optional_str(d_item.description),
            category=forced_category if forced_category is not None else _clean_optional_str(d_item.category),
            folder_id=target_folder_id,
        )
        session.add(new_deck)
        session.flush()
        decks_imported += 1

        for c_item in d_item.cards:
            if not c_item.front.strip() or not c_item.back.strip():
                continue
            due_dt = c_item.due_date or now
            if due_dt.tzinfo is None:
                due_dt = due_dt.replace(tzinfo=timezone.utc)
            new_card = Card(
                deck_id=new_deck.id,
                front=c_item.front,
                back=c_item.back,
                extra_options=c_item.extra_options,
                due_date=due_dt,
                fsrs_state=c_item.fsrs_state or "{}",
            )
            session.add(new_card)
            cards_imported += 1

    books_imported = 0
    lessons_imported = 0
    for b_item in payload.books:
        clean_title = b_item.title.strip()
        if not clean_title:
            continue
        new_book = Book(
            title=clean_title,
            description=_clean_optional_str(b_item.description),
            language=_clean_optional_str(b_item.language),
            category=_clean_optional_str(b_item.category),
            cover_color=b_item.cover_color or "indigo",
        )
        session.add(new_book)
        session.flush()
        books_imported += 1

        for idx, l_item in enumerate(b_item.lessons):
            if not l_item.title.strip():
                continue
            new_lesson = Lesson(
                book_id=new_book.id,
                title=l_item.title.strip(),
                content=l_item.content or "",
                exercise_prompt=l_item.exercise_prompt or "",
                exercise_solution=l_item.exercise_solution or "",
                order_index=l_item.order_index if l_item.order_index is not None else idx + 1,
                completed=bool(l_item.completed),
            )
            session.add(new_lesson)
            lessons_imported += 1

    session.commit()
    return {
        "folders_imported": folders_imported,
        "decks_imported": decks_imported,
        "cards_imported": cards_imported,
        "books_imported": books_imported,
        "lessons_imported": lessons_imported,
    }


# ==============================================================================
# FOLDERS
# ==============================================================================
@router.get("/folders", response_model=list[FolderRead])
def list_folders(
    q: Optional[str] = Query(default=None),
    session: Session = Depends(get_session),
):
    stmt = (
        select(Folder, func.count(Deck.id).label("deck_count"))
        .outerjoin(Deck, Deck.folder_id == Folder.id)
        .group_by(Folder.id)
        .order_by(Folder.name.asc())
    )
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Folder.name.ilike(pattern),
                Folder.description.ilike(pattern),
            )
        )

    rows = session.exec(stmt).all()
    return [
        FolderRead(
            id=folder.id,
            name=folder.name,
            description=folder.description,
            color=folder.color,
            created_at=folder.created_at,
            deck_count=int(deck_count or 0),
        )
        for folder, deck_count in rows
    ]


@router.post("/folders", response_model=FolderRead, status_code=201)
def create_folder(payload: FolderCreate, session: Session = Depends(get_session)):
    folder = Folder(
        name=payload.name.strip(),
        description=_clean_optional_str(payload.description),
        color=payload.color or "indigo",
    )
    session.add(folder)
    session.commit()
    session.refresh(folder)
    return FolderRead(
        id=folder.id,
        name=folder.name,
        description=folder.description,
        color=folder.color,
        created_at=folder.created_at,
        deck_count=0,
    )


@router.get("/folders/{folder_id}", response_model=FolderRead)
def get_folder(folder_id: int, session: Session = Depends(get_session)):
    folder = session.get(Folder, folder_id)
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    count = session.exec(
        select(func.count(Deck.id)).where(Deck.folder_id == folder_id)
    ).one()
    return FolderRead(
        id=folder.id,
        name=folder.name,
        description=folder.description,
        color=folder.color,
        created_at=folder.created_at,
        deck_count=int(count or 0),
    )


@router.patch("/folders/{folder_id}", response_model=FolderRead)
def update_folder(folder_id: int, payload: FolderUpdate, session: Session = Depends(get_session)):
    folder = session.get(Folder, folder_id)
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")

    update_data = payload.model_dump(exclude_unset=True)
    if "name" in update_data and update_data["name"] is not None:
        folder.name = update_data["name"].strip()
    if "description" in update_data:
        folder.description = _clean_optional_str(update_data["description"])
    if "color" in update_data and update_data["color"]:
        folder.color = update_data["color"]

    session.add(folder)
    session.commit()
    session.refresh(folder)
    count = session.exec(
        select(func.count(Deck.id)).where(Deck.folder_id == folder_id)
    ).one()
    return FolderRead(
        id=folder.id,
        name=folder.name,
        description=folder.description,
        color=folder.color,
        created_at=folder.created_at,
        deck_count=int(count or 0),
    )


@router.delete("/folders/{folder_id}", status_code=204)
def delete_folder(folder_id: int, session: Session = Depends(get_session)):
    folder = session.get(Folder, folder_id)
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")

    child_decks = session.exec(select(Deck).where(Deck.folder_id == folder_id)).all()
    for deck in child_decks:
        deck.folder_id = None
        session.add(deck)

    session.delete(folder)
    session.commit()
    return None


# ==============================================================================
# CATEGORIES
# ==============================================================================
@router.get("/categories", response_model=list[str])
def list_categories(session: Session = Depends(get_session)):
    stmt = (
        select(Deck.category)
        .where(Deck.category.is_not(None), Deck.category != "")
        .distinct()
        .order_by(Deck.category.asc())
    )
    return [cat for cat in session.exec(stmt).all() if cat]


# ==============================================================================
# DECKS
# ==============================================================================
@router.get("/decks", response_model=list[DeckRead])
def list_decks(
    folder_id: Optional[int] = Query(default=None),
    unassigned: bool = Query(default=False),
    category: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    session: Session = Depends(get_session),
):
    now = datetime.now(timezone.utc)
    stmt = (
        select(
            Deck,
            Folder.name.label("folder_name"),
            func.count(Card.id).label("total_cards"),
            func.coalesce(func.sum(case((Card.due_date <= now, 1), else_=0)), 0).label("due_cards"),
        )
        .outerjoin(Folder, Folder.id == Deck.folder_id)
        .outerjoin(Card, Card.deck_id == Deck.id)
        .group_by(Deck.id, Folder.name)
        .order_by(Deck.id.desc())
    )

    if unassigned:
        stmt = stmt.where(Deck.folder_id.is_(None))
    elif folder_id is not None:
        stmt = stmt.where(Deck.folder_id == folder_id)

    if category and category.strip():
        stmt = stmt.where(Deck.category.ilike(category.strip()))

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Deck.title.ilike(pattern),
                Deck.description.ilike(pattern),
                Deck.category.ilike(pattern),
            )
        )

    rows = session.exec(stmt).all()
    return [
        DeckRead(
            id=deck.id,
            title=deck.title,
            description=deck.description,
            category=deck.category,
            folder_id=deck.folder_id,
            folder_name=folder_name,
            created_at=deck.created_at,
            total_cards=int(total_cards or 0),
            due_cards=int(due_cards or 0),
        )
        for deck, folder_name, total_cards, due_cards in rows
    ]


@router.post("/decks", response_model=DeckRead, status_code=201)
def create_deck(payload: DeckCreate, session: Session = Depends(get_session)):
    folder_name = None
    if payload.folder_id is not None:
        folder = session.get(Folder, payload.folder_id)
        if not folder:
            raise HTTPException(status_code=404, detail="Folder not found")
        folder_name = folder.name

    deck = Deck(
        title=payload.title.strip(),
        description=_clean_optional_str(payload.description),
        category=_clean_optional_str(payload.category),
        folder_id=payload.folder_id,
    )
    session.add(deck)
    session.commit()
    session.refresh(deck)
    return DeckRead(
        id=deck.id,
        title=deck.title,
        description=deck.description,
        category=deck.category,
        folder_id=deck.folder_id,
        folder_name=folder_name,
        created_at=deck.created_at,
        total_cards=0,
        due_cards=0,
    )


@router.get("/decks/{deck_id}", response_model=DeckRead)
def get_deck(deck_id: int, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    return _deck_to_read(deck, session)


@router.patch("/decks/{deck_id}", response_model=DeckRead)
def update_deck(deck_id: int, payload: DeckUpdate, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    update_data = payload.model_dump(exclude_unset=True)
    if "title" in update_data and update_data["title"] is not None:
        deck.title = update_data["title"].strip()
    if "description" in update_data:
        deck.description = _clean_optional_str(update_data["description"])
    if "category" in update_data:
        deck.category = _clean_optional_str(update_data["category"])
    if "folder_id" in update_data:
        new_folder_id = update_data["folder_id"]
        if new_folder_id is not None and not session.get(Folder, new_folder_id):
            raise HTTPException(status_code=404, detail="Folder not found")
        deck.folder_id = new_folder_id

    session.add(deck)
    session.commit()
    session.refresh(deck)
    return _deck_to_read(deck, session)


@router.delete("/decks/{deck_id}", status_code=204)
def delete_deck(deck_id: int, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    session.delete(deck)
    session.commit()
    return None


# ==============================================================================
# STUDY, QUIZ & CARDS
# ==============================================================================
@router.get("/decks/{deck_id}/study", response_model=list[CardRead])
def get_due_cards(deck_id: int, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    now = datetime.now(timezone.utc)
    stmt = select(Card).where(Card.deck_id == deck_id, Card.due_date <= now)
    return session.exec(stmt).all()


@router.get("/decks/{deck_id}/quiz")
def generate_quiz(
    deck_id: int,
    limit: Optional[int] = Query(default=None, ge=1),
    session: Session = Depends(get_session),
):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    cards = session.exec(select(Card).where(Card.deck_id == deck_id)).all()
    if len(cards) < 2:
        raise HTTPException(status_code=400, detail="Minimum 2 cards required to start a quiz.")

    unique_answers = list({c.back for c in cards})
    sample_size = len(cards) if limit is None else min(limit, len(cards))
    sample = random.sample(cards, sample_size)

    quiz_items = []
    for card in sample:
        distractors = [ans for ans in unique_answers if ans != card.back]
        choices = random.sample(distractors, min(3, len(distractors))) + [card.back]
        random.shuffle(choices)
        quiz_items.append({
            "card_id": card.id,
            "question": card.front,
            "choices": choices,
            "correct_answer": card.back,
        })
    return quiz_items


@router.post("/cards/{card_id}/review", response_model=CardRead)
def review_card(card_id: int, payload: ReviewPayload, session: Session = Depends(get_session)):
    card = session.get(Card, card_id)
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    due_date, new_state = compute_next_review(card.fsrs_state, payload.rating)
    card.due_date = due_date
    card.fsrs_state = new_state
    session.add(card)
    session.commit()
    session.refresh(card)
    return card


@router.get("/decks/{deck_id}/cards", response_model=list[CardRead])
def list_deck_cards(deck_id: int, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    stmt = select(Card).where(Card.deck_id == deck_id).order_by(Card.id.desc())
    return session.exec(stmt).all()


@router.post("/decks/{deck_id}/cards", response_model=CardRead, status_code=201)
def create_card_in_deck(deck_id: int, payload: CardBase, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    card = Card(deck_id=deck_id, **payload.model_dump())
    session.add(card)
    session.commit()
    session.refresh(card)
    return card


@router.patch("/cards/{card_id}", response_model=CardRead)
def update_card(card_id: int, payload: CardUpdate, session: Session = Depends(get_session)):
    card = session.get(Card, card_id)
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(card, key, value)

    session.add(card)
    session.commit()
    session.refresh(card)
    return card


@router.delete("/cards/{card_id}", status_code=204)
def delete_card(card_id: int, session: Session = Depends(get_session)):
    card = session.get(Card, card_id)
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    session.delete(card)
    session.commit()
    return None


# ==============================================================================
# BOOKS & LESSONS (Livres de leçons + Exercices)
# ==============================================================================
@router.get("/books", response_model=list[BookRead])
def list_books(
    q: Optional[str] = Query(default=None),
    language: Optional[str] = Query(default=None),
    session: Session = Depends(get_session),
):
    stmt = (
        select(
            Book,
            func.count(Lesson.id).label("lesson_count"),
            func.coalesce(
                func.sum(case((Lesson.completed == True, 1), else_=0)), 0  # noqa: E712
            ).label("completed_lessons"),
        )
        .outerjoin(Lesson, Lesson.book_id == Book.id)
        .group_by(Book.id)
        .order_by(Book.id.desc())
    )

    if language and language.strip():
        stmt = stmt.where(Book.language.ilike(language.strip()))

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Book.title.ilike(pattern),
                Book.description.ilike(pattern),
                Book.language.ilike(pattern),
                Book.category.ilike(pattern),
            )
        )

    rows = session.exec(stmt).all()
    return [
        BookRead(
            id=book.id,
            title=book.title,
            description=book.description,
            language=book.language,
            category=book.category,
            cover_color=book.cover_color,
            created_at=book.created_at,
            lesson_count=int(lesson_count or 0),
            completed_lessons=int(completed_lessons or 0),
        )
        for book, lesson_count, completed_lessons in rows
    ]


@router.post("/books", response_model=BookRead, status_code=201)
def create_book(payload: BookCreate, session: Session = Depends(get_session)):
    book = Book(
        title=payload.title.strip(),
        description=_clean_optional_str(payload.description),
        language=_clean_optional_str(payload.language),
        category=_clean_optional_str(payload.category),
        cover_color=payload.cover_color or "indigo",
    )
    session.add(book)
    session.commit()
    session.refresh(book)
    return BookRead(
        id=book.id,
        title=book.title,
        description=book.description,
        language=book.language,
        category=book.category,
        cover_color=book.cover_color,
        created_at=book.created_at,
        lesson_count=0,
        completed_lessons=0,
    )


@router.get("/books/{book_id}", response_model=BookRead)
def get_book(book_id: int, session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return _book_to_read(book, session)


@router.patch("/books/{book_id}", response_model=BookRead)
def update_book(book_id: int, payload: BookUpdate, session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    update_data = payload.model_dump(exclude_unset=True)
    if "title" in update_data and update_data["title"] is not None:
        book.title = update_data["title"].strip()
    if "description" in update_data:
        book.description = _clean_optional_str(update_data["description"])
    if "language" in update_data:
        book.language = _clean_optional_str(update_data["language"])
    if "category" in update_data:
        book.category = _clean_optional_str(update_data["category"])
    if "cover_color" in update_data and update_data["cover_color"]:
        book.cover_color = update_data["cover_color"]

    session.add(book)
    session.commit()
    session.refresh(book)
    return _book_to_read(book, session)


@router.delete("/books/{book_id}", status_code=204)
def delete_book(book_id: int, session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    session.delete(book)
    session.commit()
    return None


@router.get("/books/{book_id}/lessons", response_model=list[LessonRead])
def list_book_lessons(book_id: int, session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    stmt = (
        select(Lesson)
        .where(Lesson.book_id == book_id)
        .order_by(Lesson.order_index.asc(), Lesson.id.asc())
    )
    return session.exec(stmt).all()


@router.post("/books/{book_id}/lessons", response_model=LessonRead, status_code=201)
def create_lesson_in_book(book_id: int, payload: LessonCreate, session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")

    if payload.order_index is None:
        current_count = session.exec(
            select(func.count(Lesson.id)).where(Lesson.book_id == book_id)
        ).one()
        next_index = int(current_count or 0) + 1
    else:
        next_index = payload.order_index

    lesson = Lesson(
        book_id=book_id,
        title=payload.title.strip(),
        content=payload.content or "",
        exercise_prompt=payload.exercise_prompt or "",
        exercise_solution=payload.exercise_solution or "",
        order_index=next_index,
        completed=payload.completed,
    )
    session.add(lesson)
    session.commit()
    session.refresh(lesson)
    return lesson


@router.patch("/lessons/{lesson_id}", response_model=LessonRead)
def update_lesson(lesson_id: int, payload: LessonUpdate, session: Session = Depends(get_session)):
    lesson = session.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    update_data = payload.model_dump(exclude_unset=True)
    if "title" in update_data and update_data["title"] is not None:
        lesson.title = update_data["title"].strip()
    for field in ("content", "exercise_prompt", "exercise_solution", "order_index", "completed"):
        if field in update_data and update_data[field] is not None:
            setattr(lesson, field, update_data[field])

    session.add(lesson)
    session.commit()
    session.refresh(lesson)
    return lesson


@router.delete("/lessons/{lesson_id}", status_code=204)
def delete_lesson(lesson_id: int, session: Session = Depends(get_session)):
    lesson = session.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    session.delete(lesson)
    session.commit()
    return None
