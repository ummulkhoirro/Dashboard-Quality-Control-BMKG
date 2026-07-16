#!/bin/sh
set -e

echo "Waiting for database..."
sleep 3

echo "Creating tables..."
python -c "from backend.database import create_db_and_tables; create_db_and_tables()"

echo "Seeding data if empty..."
python -c "
from sqlmodel import Session, select
from backend.database import engine
from backend.models import Observation
import subprocess, sys

with Session(engine) as s:
    count = len(s.exec(select(Observation)).all())
    if count == 0:
        print('Database empty — running seed_from_csv.py')
        sys.exit(subprocess.call([sys.executable, '/app/data/seed_from_csv.py']))
    else:
        print(f'Database already has {count} observations — skipping seed.')
"

echo "Starting FastAPI server..."
exec uvicorn backend.main:app --host 0.0.0.0 --port 8000
