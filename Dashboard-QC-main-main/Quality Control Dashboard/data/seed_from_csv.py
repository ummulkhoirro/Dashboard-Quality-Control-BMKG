import os
import csv
from datetime import datetime
from sqlmodel import Session, select
from backend.database import engine, create_db_and_tables
from backend.models import Station, Observation

CSV_FILE = os.path.join(os.path.dirname(__file__), "Data training PKL.csv")

def parse_float(val):
    if not val or val.strip() in ['','TTU']:
        return None
    try:
        return float(val.strip())
    except ValueError:
        return None

def parse_date(date_str):
    # '1/4/1981' -> YYYY-MM-DD
    try:
        dt = datetime.strptime(date_str.strip(), "%m/%d/%Y")
        return dt.strftime("%Y-%m-%d")
    except ValueError:
        return None

def seed_database():
    print("Creating tables...")
    create_db_and_tables()

    print("Seeding database from CSV...")
    with Session(engine) as session:
        # Check if station exists
        station = session.get(Station, "BMKG_JUANDA")
        if not station:
            station = Station(
                id="BMKG_JUANDA",
                name="Stasiun Meteorologi Juanda",
                location="Sidoarjo",
                latitude=-7.3798,
                longitude=112.7871
            )
            session.add(station)
            session.commit()
            print("Station BMKG_JUANDA created.")

        
        # Clear existing observations for this station to avoid duplicate issues on re-runs
        existing_obs = session.exec(select(Observation)).all()
        if existing_obs:
            print(f"Deleting {len(existing_obs)} existing records...")
            for obs in existing_obs:
                session.delete(obs)
            session.commit()

        # Parse CSV
        observations_to_add = []
        with open(CSV_FILE, encoding="utf-8") as f:
            reader = csv.reader(f)
            header = next(reader) # Skip header
            
            for row in reader:
                if len(row) < 25:
                    continue
                
                # Tanggal,Tahun,Bulan,Tanggal,T07,T13,T18,Trata-rata,Tmax,Tmin,CH,LPM,Cuaca Khusus,Penguapan Air,QFE,RH07,RH13,RH18,Rhrata-rata,ffrata-rata,arah terbanyak,dd,ffmax,arah,ddmax
                date_str = row[0]
                formatted_date = parse_date(date_str)
                if not formatted_date:
                    continue
                
                obs = Observation(
                    station_id="BMKG_JUANDA",
                    date=formatted_date,
                    t07=parse_float(row[4]),
                    t13=parse_float(row[5]),
                    t18=parse_float(row[6]),
                    tavg=parse_float(row[7]),
                    tmax=parse_float(row[8]),
                    tmin=parse_float(row[9]),
                    rainfall=parse_float(row[10]),
                    sunshine_duration=parse_float(row[11]),
                    rh07=parse_float(row[15]),
                    rh13=parse_float(row[16]),
                    rh18=parse_float(row[17]),
                    rhavg=parse_float(row[18]),
                    pressure=parse_float(row[14]),
                    wind_avg=parse_float(row[19]),
                    wind_direction=row[20].strip() if row[20] else None,
                    wind_max=parse_float(row[22])
                )
                observations_to_add.append(obs)
                
        # Batch insert for performance
        batch_size = 500
        total = len(observations_to_add)
        for i in range(0, total, batch_size):
            batch = observations_to_add[i:i+batch_size]
            session.add_all(batch)
            session.commit()
            print(f"Inserted {min(i+batch_size, total)}/{total} records...")
            
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    seed_database()
