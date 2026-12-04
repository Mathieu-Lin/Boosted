# GEMINI.md — Technical Context & Project State (v4)

Reference documentation for **Boosted (Solo Flashcards, Quiz & Lesson Books)**.

## 1. Current Capabilities (Validated & Operational)
- **Full Foreign Language UTF-8 Support:** PostgreSQL initialized with `--encoding=UTF8 --locale=C.UTF-8`, SQLAlchemy `client_encoding=utf8`, `PYTHONUTF8=1`, `sa.Text` columns, and CJK-safe answer normalization (preserving Japanese dakuten/handakuten, Kanji, Chinese, Korean, Arabic, etc.).
- **Lesson Books (`/books` & `/books/[id]`):** Create structured books by language/category, each containing ordered lessons with **Lesson Notes** + **Interactive Exercise** (practice scratchpad + revealable solution + completion progress bar).
- **i18n (English default + French):** `frontend/src/lib/i18n.tsx` (`EN | FR` switcher in `TopBar.tsx`).
- **Export / Import JSON Backup:** `GET /api/v1/export` & `POST /api/v1/import` covering folders, decks, cards, FSRS states, books, and lessons.
- **Interactive Help Drawer (`?`):** `frontend/src/components/HelpModal.tsx`.
- **Premium CSS & Animations:** 3D card flip, gliding transitions, shake/pop feedback, glassmorphic header.
- **Flashcards & Quizlet Modes:** Study (FSRS + random practice), Match (timed pairs), Write (CJK/accent-safe), Quiz (4-choice MCQ), Folders & Categories.

## 2. Active API Endpoints (`/api/v1`)
- `GET /export`, `POST /import`
- `GET /folders?q=`, `POST /folders`, `GET /folders/{id}`, `PATCH /folders/{id}`, `DELETE /folders/{id}`
- `GET /categories`
- `GET /decks?folder_id=&unassigned=&category=&q=`, `POST /decks`, `GET /decks/{id}`, `PATCH /decks/{id}`, `DELETE /decks/{id}`
- `GET /decks/{id}/cards`, `POST /decks/{id}/cards`, `GET /decks/{id}/study`, `GET /decks/{id}/quiz?limit=10`
- `PATCH /cards/{id}`, `DELETE /cards/{id}`, `POST /cards/{id}/review`
- `GET /books?q=&language=`, `POST /books`, `GET /books/{id}`, `PATCH /books/{id}`, `DELETE /books/{id}`
- `GET /books/{id}/lessons`, `POST /books/{id}/lessons`, `PATCH /lessons/{id}`, `DELETE /lessons/{id}`

## 3. Migrations Chain
1. `3fdeaf529301_initial_schema.py` (`decks`, `cards`)
2. `9a4c2e1b7f02_add_folders_and_categories.py` (`folders`, `decks.folder_id`, `decks.category`)
3. `c7e3b9d1a405_add_books_and_lessons.py` (`books`, `lessons`)
