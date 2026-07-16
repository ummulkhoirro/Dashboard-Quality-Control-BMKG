from sqlmodel import Session, select
from backend.database import engine
from backend.models import MeteorologyRecord, MeteorologyAnalysis


def populate_all_pkl_analysis():

    with Session(engine) as session:

        records = session.exec(select(MeteorologyRecord)).all()

        count = 0

        for r in records:

            analysis = session.exec(
                select(MeteorologyAnalysis).where(
                    MeteorologyAnalysis.record_id == r.id
                )
            ).first()

            # =========================
            # TEMPERATURE ANALYSIS
            # =========================

            temp_status = "Normal"

            if r.Tmax and r.Tmax > 35:
                temp_status = "High Temperature"

            if r.Tmin and r.Tmin < 20:
                temp_status = "Low Temperature"

            # =========================
            # RAIN ANALYSIS
            # =========================

            rain_status = "No Rain"

            if r.CH and r.CH > 0:
                rain_status = "Rain"

            if r.CH and r.CH >= 50:
                rain_status = "Heavy Rain"

            # =========================
            # HUMIDITY ANALYSIS
            # =========================

            humidity_status = "Normal"

            if r.RHavg and r.RHavg > 90:
                humidity_status = "Very Humid"

            if r.RHavg and r.RHavg < 60:
                humidity_status = "Dry"

            # =========================
            # WIND ANALYSIS
            # =========================

            wind_status = "Normal"

            if r.ffmax and r.ffmax > 15:
                wind_status = "Strong Wind"

            # =========================
            # SOLAR ANALYSIS
            # =========================

            solar_status = "Normal"

            if r.LPM and r.LPM < 3:
                solar_status = "Low Solar Radiation"

            if r.LPM and r.LPM > 8:
                solar_status = "High Solar Radiation"

            # =========================
            # CREATE / UPDATE ANALYSIS
            # =========================

            if not analysis:

                analysis = MeteorologyAnalysis(

                    record_id=r.id,

                    temperature_status=temp_status,
                    rainfall_status=rain_status,
                    humidity_status=humidity_status,
                    wind_status=wind_status,
                    solar_status=solar_status,

                    summary=f"Weather analysis for {r.Tanggal}"

                )

                session.add(analysis)
                count += 1

            else:

                analysis.temperature_status = temp_status
                analysis.rainfall_status = rain_status
                analysis.humidity_status = humidity_status
                analysis.wind_status = wind_status
                analysis.solar_status = solar_status

                session.add(analysis)
                count += 1

        session.commit()

        print(f"Successfully populated PKL meteorology analysis for {count} records.")


if __name__ == "__main__":
    populate_all_pkl_analysis()