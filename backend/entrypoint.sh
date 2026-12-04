#!/bin/sh
set -e

echo "Vérification des migrations Alembic..."
if [ -z "$(ls -A /app/alembic/versions 2>/dev/null)" ]; then
  echo "Première initialisation : génération de la migration initiale..."
  alembic revision --autogenerate -m "initial_schema"
fi

echo "Application des migrations en base de données..."
alembic upgrade head

echo "Exécution du seed initial (idempotent)..."
python -m app.seed

echo "Démarrage de FastAPI..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload