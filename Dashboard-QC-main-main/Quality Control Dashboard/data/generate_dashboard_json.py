import csv
import json
import os
from statistics import mean

CSV_FILE = "Data training PKL.csv"
OUTPUT_JSON = "dashboard_QC.json"


def parse_float(value):
    try:
        return float(value)
    except:
        return None


def process_csv():

    records = []

    with open(CSV_FILE, encoding="utf-8") as f:
        reader = csv.DictReader(f)

        for row in reader:

            record = {
                "date": row.get("Tanggal"),
                "Tmax": parse_float(row.get("Tmax")),
                "Tmin": parse_float(row.get("Tmin")),
                "Tavg": parse_float(row.get("Trata-rata")),
                "RHavg": parse_float(row.get("RHavg")),
                "CH": parse_float(row.get("CH")),
                "wind_avg": parse_float(row.get("ffrata-rata")),
                "wind_max": parse_float(row.get("ffmax")),
                "solar": parse_float(row.get("LPM"))
            }

            records.append(record)

    return records


def generate_dashboard(records):

    temps = [r["Tavg"] for r in records if r["Tavg"] is not None]
    humidity = [r["RHavg"] for r in records if r["RHavg"] is not None]
    rainfall = [r["CH"] for r in records if r["CH"] is not None]
    wind = [r["wind_avg"] for r in records if r["wind_avg"] is not None]

    rainy_days = len([r for r in rainfall if r > 0])

    data = {
        "metadata": {
            "total_records": len(records),
            "start_date": records[0]["date"] if records else None,
            "end_date": records[-1]["date"] if records else None
        },

        "temperature": {
            "max": max(temps) if temps else None,
            "min": min(temps) if temps else None,
            "average": mean(temps) if temps else None
        },

        "humidity": {
            "max": max(humidity) if humidity else None,
            "min": min(humidity) if humidity else None,
            "average": mean(humidity) if humidity else None
        },

        "rainfall": {
            "total": sum(rainfall),
            "max_daily": max(rainfall) if rainfall else 0,
            "rainy_days": rainy_days
        },

        "wind": {
            "avg_speed": mean(wind) if wind else 0,
            "max_speed": max([r["wind_max"] for r in records if r["wind_max"]]) if any(r["wind_max"] for r in records) else 0
        },

        "timeseries": records
    }

    with open(OUTPUT_JSON, "w") as f:
        json.dump(data, f, indent=2)


if __name__ == "__main__":

    records = process_csv()
    generate_dashboard(records)

    print("Dashboard JSON updated")