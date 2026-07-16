from sqlmodel import Session, select
from backend.database import engine
from backend.models import AIAnalysis, Observation


def generate_weather_analysis(obs: Observation) -> dict:

    rainfall = obs.CH or 0
    tmax = obs.Tmax or 0
    tmin = obs.Tmin or 0
    humidity = obs.RHavg or 0
    wind = obs.ffrata_rata or 0

    # 1 menentukan kategori kondisi cuaca

    condition = "Cuaca Normal"

    if rainfall >= 50:
        condition = "Hujan Lebat"
    elif rainfall > 0:
        condition = "Hujan Ringan"
    elif tmax >= 34:
        condition = "Panas Ekstrem"
    elif humidity >= 90:
        condition = "Udara Sangat Lembap"

    # 2 narasi kondisi meteorologi

    narrative = (
        f"Observasi meteorologi pada tanggal {obs.tanggal} menunjukkan kondisi {condition}. "
        f"Suhu maksimum tercatat {tmax}°C dan suhu minimum {tmin}°C. "
        f"Kelembapan rata-rata mencapai {humidity}%. "
        f"Curah hujan harian tercatat {rainfall} mm dengan "
        f"kecepatan angin rata-rata {wind} m/s."
    )

    # 3 analisis sederhana

    analysis = {
        "temperature": {
            "max": tmax,
            "min": tmin
        },
        "humidity": humidity,
        "rainfall": rainfall,
        "wind": wind
    }

    # 4 rekomendasi

    recommendations = []

    if rainfall >= 50:
        recommendations.append("Perlu kewaspadaan terhadap potensi genangan air")
    if tmax >= 34:
        recommendations.append("Disarankan menghindari aktivitas luar ruangan siang hari")
    if humidity >= 90:
        recommendations.append("Kondisi udara lembap berpotensi meningkatkan pertumbuhan jamur")
    if wind >= 10:
        recommendations.append("Perlu perhatian terhadap potensi angin kencang")

    if not recommendations:
        recommendations.append("Kondisi meteorologi relatif stabil")

    return {
        "condition": condition,
        "narrative": narrative,
        "analysis": analysis,
        "recommendations": recommendations
    }


def apply_weather_analysis():

    with Session(engine) as session:

        observations = session.exec(select(Observation)).all()
        count = 0

        print(f"Analyzing {len(observations)} weather records...")

        for obs in observations:

            insights = generate_weather_analysis(obs)

            if not obs.ai_analysis:

                analysis = AIAnalysis(
                    observation_id=obs.id,
                    condition=insights["condition"],
                    narrative=insights["narrative"],
                    analysis=insights["analysis"],
                    recommendations=insights["recommendations"]
                )

                session.add(analysis)

            else:

                obs.ai_analysis.condition = insights["condition"]
                obs.ai_analysis.narrative = insights["narrative"]
                obs.ai_analysis.analysis = insights["analysis"]
                obs.ai_analysis.recommendations = insights["recommendations"]

                session.add(obs.ai_analysis)

            count += 1

        session.commit()

        print(f"Successfully analyzed {count} weather observations.")


if __name__ == "__main__":
    apply_weather_analysis()