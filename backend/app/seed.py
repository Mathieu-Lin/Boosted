from sqlmodel import Session, select
from app.core.database import engine
from app.models.flashcard import Folder, Deck, Card, Book, Lesson


def seed_db():
    with Session(engine) as session:
        existing_deck = session.exec(select(Deck)).first()
        if not existing_deck:
            demo_folder = Folder(
                name="Computer Science",
                description="Software architecture, Python & DevOps",
                color="indigo",
            )
            session.add(demo_folder)
            session.commit()
            session.refresh(demo_folder)

            demo_deck = Deck(
                title="Architecture & Python",
                description="Starter deck generated automatically",
                category="Backend",
                folder_id=demo_folder.id,
            )
            session.add(demo_deck)
            session.commit()
            session.refresh(demo_deck)

            cards = [
                Card(deck_id=demo_deck.id, front="Which tool manages SQLAlchemy/SQLModel migrations?", back="Alembic"),
                Card(deck_id=demo_deck.id, front="What does FSRS stand for?", back="Free Spaced Repetition Scheduler"),
                Card(deck_id=demo_deck.id, front="Which HTTP status code means a resource was created?", back="201 Created"),
                Card(deck_id=demo_deck.id, front="Which Docker Compose key waits for a healthy service?", back="depends_on with condition: service_healthy"),
                Card(deck_id=demo_deck.id, front="Which PostgreSQL v3 driver is used with SQLAlchemy?", back="psycopg"),
                Card(deck_id=demo_deck.id, front="Which command applies Alembic migrations?", back="alembic upgrade head"),
            ]
            session.add_all(cards)
            session.commit()
            print("Demo folder & deck inserted.")

        existing_book = session.exec(select(Book)).first()
        if not existing_book:
            jp_book = Book(
                title="Japanese Essentials — 日本語入門",
                description="Starter lesson book validating full UTF-8 support (日本語, 中文, 한국어, العربية).",
                language="Japanese (日本語)",
                category="Languages",
                cover_color="rose",
            )
            session.add(jp_book)
            session.commit()
            session.refresh(jp_book)

            lessons = [
                Lesson(
                    book_id=jp_book.id,
                    order_index=1,
                    title="Lesson 1 — Greetings (あいさつ)",
                    content=(
                        "Key daily expressions in Japanese:\n"
                        "• おはようございます (Ohayou gozaimasu) — Good morning (polite)\n"
                        "• こんにちは (Konnichiwa) — Hello / Good afternoon\n"
                        "• こんばんは (Konbanwa) — Good evening\n"
                        "• ありがとうございます (Arigatou gozaimasu) — Thank you very much\n\n"
                        "Note: The database uses UTF-8 / C.UTF-8, so Kanji (漢字), Hiragana (ひらがな), "
                        "Katakana (カタカナ), and Chinese (你好, 谢谢) are stored natively."
                    ),
                    exercise_prompt=(
                        "Translate into Japanese (Hiragana or Romaji):\n"
                        "1. Good morning (polite)\n"
                        "2. Thank you very much"
                    ),
                    exercise_solution=(
                        "1. おはようございます (Ohayou gozaimasu)\n"
                        "2. ありがとうございます (Arigatou gozaimasu)"
                    ),
                ),
                Lesson(
                    book_id=jp_book.id,
                    order_index=2,
                    title="Lesson 2 — Self-Introduction (自己紹介)",
                    content=(
                        "Basic structure: [Name] です (desu).\n"
                        "• はじめまして (Hajimemashite) — Nice to meet you\n"
                        "• わたしは アレックス です — I am Alex\n"
                        "• よろしくおねがいします — Please treat me well"
                    ),
                    exercise_prompt="Write a 2-sentence self-introduction in Japanese using はじめまして and です.",
                    exercise_solution="はじめまして。わたしは [Votre nom] です。よろしくおねがいします。",
                ),
            ]
            session.add_all(lessons)
            session.commit()
            print("Demo lesson book inserted.")


if __name__ == "__main__":
    seed_db()
