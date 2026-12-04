from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import Column, Text
from sqlmodel import SQLModel, Field, Relationship


# --- Modèles Dossiers (Folders) ---
class FolderBase(SQLModel):
    name: str = Field(index=True)
    description: Optional[str] = None
    color: str = Field(default="indigo")


class FolderCreate(FolderBase):
    pass


class FolderUpdate(SQLModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None


class FolderRead(FolderBase):
    id: int
    created_at: datetime
    deck_count: int = 0


# --- Modèles Paquets (Decks) ---
class DeckBase(SQLModel):
    title: str = Field(index=True)
    description: Optional[str] = None
    category: Optional[str] = Field(default=None, index=True)
    folder_id: Optional[int] = Field(default=None, foreign_key="folders.id", index=True)


class DeckCreate(DeckBase):
    pass


class DeckUpdate(SQLModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    folder_id: Optional[int] = None


class DeckRead(DeckBase):
    id: int
    created_at: datetime
    folder_name: Optional[str] = None
    total_cards: int = 0
    due_cards: int = 0


# --- Modèles Cartes (Cards) ---
class CardBase(SQLModel):
    front: str
    back: str
    extra_options: Optional[str] = None  # JSON string pour distracteurs QCM manuels


class CardCreate(CardBase):
    deck_id: int


class CardRead(CardBase):
    id: int
    deck_id: int
    due_date: datetime


class CardUpdate(SQLModel):
    front: Optional[str] = None
    back: Optional[str] = None
    extra_options: Optional[str] = None


# --- Modèles Livres de Leçons (Books & Lessons) ---
class BookBase(SQLModel):
    title: str = Field(index=True)
    description: Optional[str] = None
    language: Optional[str] = Field(default=None, index=True)
    category: Optional[str] = Field(default=None, index=True)
    cover_color: str = Field(default="indigo")


class BookCreate(BookBase):
    pass


class BookUpdate(SQLModel):
    title: Optional[str] = None
    description: Optional[str] = None
    language: Optional[str] = None
    category: Optional[str] = None
    cover_color: Optional[str] = None


class BookRead(BookBase):
    id: int
    created_at: datetime
    lesson_count: int = 0
    completed_lessons: int = 0


class LessonBase(SQLModel):
    title: str = Field(index=True)
    content: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    exercise_prompt: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    exercise_solution: str = Field(default="", sa_column=Column(Text, nullable=False, default=""))
    order_index: int = Field(default=0)
    completed: bool = Field(default=False)


class LessonCreate(SQLModel):
    title: str
    content: str = ""
    exercise_prompt: str = ""
    exercise_solution: str = ""
    order_index: Optional[int] = None
    completed: bool = False


class LessonUpdate(SQLModel):
    title: Optional[str] = None
    content: Optional[str] = None
    exercise_prompt: Optional[str] = None
    exercise_solution: Optional[str] = None
    order_index: Optional[int] = None
    completed: Optional[bool] = None


class LessonRead(SQLModel):
    id: int
    book_id: int
    title: str
    content: str
    exercise_prompt: str
    exercise_solution: str
    order_index: int
    completed: bool
    created_at: datetime


# --- Tables PostgreSQL ---
class Folder(FolderBase, table=True):
    __tablename__ = "folders"
    id: Optional[int] = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    decks: list["Deck"] = Relationship(back_populates="folder")


class Deck(DeckBase, table=True):
    __tablename__ = "decks"
    id: Optional[int] = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    folder: Optional[Folder] = Relationship(back_populates="decks")
    cards: list["Card"] = Relationship(back_populates="deck", cascade_delete=True)


class Card(CardBase, table=True):
    __tablename__ = "cards"
    id: Optional[int] = Field(default=None, primary_key=True)
    deck_id: int = Field(foreign_key="decks.id", index=True)
    due_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc), index=True)
    fsrs_state: str = Field(default="{}")

    deck: Optional[Deck] = Relationship(back_populates="cards")


class Book(BookBase, table=True):
    __tablename__ = "books"
    id: Optional[int] = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    lessons: list["Lesson"] = Relationship(back_populates="book", cascade_delete=True)


class Lesson(LessonBase, table=True):
    __tablename__ = "lessons"
    id: Optional[int] = Field(default=None, primary_key=True)
    book_id: int = Field(foreign_key="books.id", index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    book: Optional[Book] = Relationship(back_populates="lessons")
