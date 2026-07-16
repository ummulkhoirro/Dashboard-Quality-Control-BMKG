import pytest
from sqlmodel import SQLModel, Session, create_engine
from backend.models import WeatherData
from backend.services.analytics import QCService, WeatherClusteringService


# Setup in-memory DB
@pytest.fixture(name="session")
def session_fixture():
    engine = create_engine("sqlite:///:memory:")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


def test_temperature_qc(session: Session):
    # Data normal
    w = WeatherData(
        station="Juanda",
        temperature=30,
        humidity=70,
        pressure=1010,
        wind_speed=5,
        rainfall=0
    )

    session.add(w)
    session.commit()

    result = QCService.check_temperature(w)

    assert result["status"] == "Normal"
    assert result["value"] == 30


    # Data error (tidak masuk range BMKG)
    w.temperature = 80
    session.add(w)
    session.commit()

    result = QCService.check_temperature(w)

    assert result["status"] == "Error"
    assert result["value"] == 80


def test_humidity_qc(session: Session):
    w = WeatherData(
        station="Juanda",
        temperature=29,
        humidity=50,
        pressure=1008,
        wind_speed=4,
        rainfall=1
    )

    session.add(w)
    session.commit()

    result = QCService.check_humidity(w)

    assert result["status"] == "Normal"


    # outlier
    w.humidity = 150
    session.add(w)
    session.commit()

    result = QCService.check_humidity(w)

    assert result["status"] == "Error"


def test_pressure_qc(session: Session):
    w = WeatherData(
        station="Juanda",
        temperature=28,
        humidity=75,
        pressure=1012,
        wind_speed=6,
        rainfall=0
    )

    session.add(w)
    session.commit()

    result = QCService.check_pressure(w)

    assert result["status"] == "Normal"


    # tekanan tidak masuk range
    w.pressure = 800
    session.add(w)
    session.commit()

    result = QCService.check_pressure(w)

    assert result["status"] == "Error"


def test_weather_clustering(session: Session):

    data = []

    for i in range(10):
        w = WeatherData(
            station="Juanda",
            temperature=25 + i,
            humidity=60 + i,
            pressure=1008 + i,
            wind_speed=i,
            rainfall=i
        )

        data.append(w)

    service = WeatherClusteringService(n_clusters=2)

    labels = service.train_model(data)

    assert len(labels) == 10

    cluster = service.predict_cluster(data[0])

    assert isinstance(cluster, int)