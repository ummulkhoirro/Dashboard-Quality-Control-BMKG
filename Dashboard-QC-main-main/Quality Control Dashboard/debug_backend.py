from backend.models import WeatherObservation
from backend.schemas import ObservationMicro
from sqlmodel import create_engine, Session, SQLModel
import json

# Minimal reproduction of serialization
def test_serialization():
    try:
        # Mock observation data (sesuai data PKL BMKG)
        obs_id = "OBS001"

        observation = WeatherObservation(
            id=obs_id,
            station="BMKG Juanda",
            temperature=30.5,
            humidity=75,
            wind_speed=10.2,
            rainfall=2.5
        )

        print("Import successful. Trying schema validation...")

        # Create schema instance
        obs_micro = ObservationMicro(
            id=obs_id,
            station="BMKG Juanda",
            temperature=30.5,
            humidity=75,
            wind_speed=10.2,
            rainfall=2.5
        )

        print("Instance created successfully.")
        print(obs_micro.model_dump_json())

    except Exception as e:
        print(f"Caught error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    test_serialization()