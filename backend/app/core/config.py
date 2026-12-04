from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+psycopg://flashuser:flashpass@db:5432/flashcards"
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

settings = Settings()