from sqlmodel import Session, select
from app.core.database import engine
from app.models.flashcard import Deck, Card

def seed_db():
    with Session(engine) as session:
        existing_deck = session.exec(select(Deck)).first()
        if existing_deck:
            print("Base déjà initialisée, seed ignoré.")
            return

        demo_deck = Deck(
            title="Architecture & Python",
            description="Paquet de démarrage généré automatiquement"
        )
        session.add(demo_deck)
        session.commit()
        session.refresh(demo_deck)

        cards = [
            Card(deck_id=demo_deck.id, front="Quel outil gère les migrations SQLAlchemy/SQLModel ?", back="Alembic"),
            Card(deck_id=demo_deck.id, front="Que signifie FSRS ?", back="Free Spaced Repetition Scheduler"),
            Card(deck_id=demo_deck.id, front="Quel code HTTP indique une ressource créée ?", back="201 Created"),
            Card(deck_id=demo_deck.id, front="Quelle directive Docker Compose attend un service prêt ?", back="depends_on avec condition: service_healthy"),
        ]
        session.add_all(cards)
        session.commit()
        print("Paquet de démonstration inséré avec succès.")

if __name__ == "__main__":
    seed_db()