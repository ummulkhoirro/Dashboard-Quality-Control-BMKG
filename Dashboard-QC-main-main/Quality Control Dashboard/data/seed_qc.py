import os
import csv
from datetime import datetime
from sqlmodel import Session, create_engine, SQLModel
from backend.models import Station, Observation
from backend.database import engine, create_db_and_tables

def parse_float(val):
    try:
        return float(val)
    except:
        return None

def seed_database():
    print("Creating tables...")
    create_db_and_tables()

    print("Inserting data...")
    with Session(engine) as session:
        # Create station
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

        # Insert some correct data
        session.add(Observation(
            station_id="BMKG_JUANDA",
            date="2023-01-01",
            tmax=32.0,
            tavg=28.0,
            tmin=25.0,
            rhavg=80.0,
            ch=12.5,
            wind_avg=5.0,
            wind_max=10.0,
            sunshine_duration=8.5
        ))

        # Insert bad data to test QC
        # 1. Negative Rainfall & Negative Wind
        session.add(Observation(
            station_id="BMKG_JUANDA",
            date="2023-01-02",
            tmax=31.0,
            tavg=27.5,
            tmin=24.0,
            rhavg=85.0,
            ch=-5.0,  # invalid
            wind_avg=-2.0, # invalid
            wind_max=12.0,
            sunshine_duration=7.5
        ))
        
        # 2. Inconsistent Temp Data
        session.add(Observation(
            station_id="BMKG_JUANDA",
            date="2023-01-03",
            tmax=30.0,
            tavg=31.0, # invalid (tavg > tmax)
            tmin=25.0,
            rhavg=75.0,
            ch=0.0,
            wind_avg=4.0,
            wind_max=8.0,
            sunshine_duration=9.0
        ))
        
        # 3. Inconsistent Wind Data
        session.add(Observation(
            station_id="BMKG_JUANDA",
            date="2023-01-04",
            tmax=33.0,
            tavg=29.0,
            tmin=26.0,
            rhavg=70.0,
            ch=0.0,
            wind_avg=15.0,
            wind_max=10.0, # invalid (wind_max < wind_avg)
            sunshine_duration=10.0
        ))

        session.commit()
    print("Database seeding completed.")

if __name__ == "__main__":
    seed_database()
