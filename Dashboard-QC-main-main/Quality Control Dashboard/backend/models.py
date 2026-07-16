from typing import Optional
from sqlmodel import SQLModel, Field
from decimal import Decimal


# =============================
# Station / Lokasi Observasi
# =============================
class StationBase(SQLModel):
    id: str = Field(primary_key=True, max_length=50)
    name: str = Field(index=True)
    location: Optional[str] = None
    latitude: Decimal = Field(default=0.0, max_digits=10, decimal_places=7)
    longitude: Decimal = Field(default=0.0, max_digits=10, decimal_places=7)


class Station(StationBase, table=True):
    pass


# =============================
# Meteorological Observation
# =============================
class ObservationBase(SQLModel):

    id: Optional[int] = Field(default=None, primary_key=True)

    station_id: str = Field(foreign_key="station.id", index=True)

    date: str = Field(index=True)

    # Temperature
    t07: Optional[float] = None
    t13: Optional[float] = None
    t18: Optional[float] = None
    tmax: Optional[float] = None
    tmin: Optional[float] = None
    tavg: Optional[float] = None

    # Humidity
    rh07: Optional[float] = None
    rh13: Optional[float] = None
    rh18: Optional[float] = None
    rhavg: Optional[float] = None

    # Rainfall
    rainfall: Optional[float] = None

    # Atmospheric pressure
    pressure: Optional[float] = None

    # Solar radiation
    sunshine_duration: Optional[float] = None

    # Wind
    wind_avg: Optional[float] = None
    wind_max: Optional[float] = None
    wind_direction: Optional[str] = None


class Observation(ObservationBase, table=True):
    pass


# =============================
# Quality Control Result
# =============================
class QualityControlBase(SQLModel):

    id: Optional[int] = Field(default=None, primary_key=True)

    observation_id: int = Field(foreign_key="observation.id")

    status: str = Field(default="valid")

    issue: Optional[str] = None

    ml_score: Optional[float] = None


class QualityControl(QualityControlBase, table=True):
    pass