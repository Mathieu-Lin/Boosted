from sqlmodel import create_engine, Session
from app.core.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    echo=False,
    connect_args={"options": "-c client_encoding=utf8"},
)


def get_session():
    with Session(engine) as session:
        yield session
