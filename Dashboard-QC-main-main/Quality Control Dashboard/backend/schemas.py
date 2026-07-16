from typing import List, Optional, Dict, Any
from pydantic import BaseModel, ConfigDict
from decimal import Decimal


# ======================
# CORE METEOROLOGY DATA
# ======================

class Temperature(BaseModel):
    t07: Optional[float] = None
    t13: Optional[float] = None
    t18: Optional[float] = None
    tmax: Optional[float] = None
    tmin: Optional[float] = None
    tavg: Optional[float] = None


class Humidity(BaseModel):
    rh07: Optional[float] = None
    rh13: Optional[float] = None
    rh18: Optional[float] = None
    rhavg: Optional[float] = None


class Rainfall(BaseModel):
    rainfall: Optional[float] = None


class Wind(BaseModel):
    wind_avg: Optional[float] = None
    wind_max: Optional[float] = None
    wind_direction: Optional[str] = None


class SolarRadiation(BaseModel):
    lpm: Optional[float] = None


# ======================
# ANALYTICS OBJECTS
# ======================

class TemperatureStats(BaseModel):
    max: Optional[float]
    min: Optional[float]
    average: Optional[float]


class RainfallStats(BaseModel):
    total: float
    max_daily: float
    rainy_days: int


class WindStats(BaseModel):
    avg_speed: float
    max_speed: float


class ClimateIndex(BaseModel):
    score: float
    status: str
    details: Dict[str, float]


# ======================
# MACRO VIEW (DATASET LEVEL)
# ======================

class ClimateMacro(BaseModel):
    total_records: int
    start_date: Optional[str]
    end_date: Optional[str]

    temperature: TemperatureStats
    rainfall: RainfallStats
    wind: WindStats

    model_config = ConfigDict(from_attributes=True)


class MacroResponse(BaseModel):
    data: ClimateMacro


# ======================
# AI INSIGHTS
# ======================

class AIClimateInsights(BaseModel):
    anomaly_days: List[str]
    rainfall_alert: Optional[str]
    heatwave_alert: Optional[str]
    recommendations: List[str]


# ======================
# MICRO VIEW (PER DAY)
# ======================

class ClimateObservation(BaseModel):

    date: str

    temperature: Optional[Temperature] = None
    humidity: Optional[Humidity] = None
    rainfall: Optional[Rainfall] = None
    wind: Optional[Wind] = None
    solar: Optional[SolarRadiation] = None

    stats: Dict[str, Any]  # raw values for charts
    analytics: Dict[str, Any]  # derived metrics

    ai_insights: Optional[AIClimateInsights] = None


class MicroResponse(BaseModel):
    data: ClimateObservation