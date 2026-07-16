from sqlmodel import Session, select
from backend.database import get_session, engine
from backend.models import AIAnalysis, WeatherRecord


def inject_demo_data():

    with Session(engine) as session:

        # contoh target data observasi
        record_id = "2024-01-01"

        record = session.get(WeatherRecord, record_id)

        if not record:
            print(f"Weather record {record_id} not found.")
            return

        # Analisis berbasis data meteorologi PKL
        mock_data = {
            "persona": "Analisis Kondisi Cuaca Harian",

            "social_capital_narrative": (
                "Berdasarkan data observasi meteorologi, kondisi cuaca menunjukkan "
                "variabilitas yang dipengaruhi oleh curah hujan, suhu udara, "
                "kelembapan relatif, serta kecepatan angin. Data ini digunakan "
                "untuk memahami pola cuaca harian dan mendukung kegiatan "
                "monitoring serta mitigasi risiko hidrometeorologi."
            ),

            "swot_analysis": {

                "strengths": [
                    "Data observasi meteorologi tersedia secara harian dan konsisten.",
                    "Parameter cuaca lengkap meliputi suhu, kelembapan, curah hujan, dan angin.",
                    "Dapat digunakan untuk analisis tren dan monitoring kondisi atmosfer."
                ],

                "weaknesses": [
                    "Beberapa data observasi dapat mengalami missing value.",
                    "Keterbatasan resolusi temporal jika hanya menggunakan data harian.",
                    "Potensi kesalahan pencatatan manual pada beberapa parameter."
                ],

                "opportunities": [
                    "Pengembangan dashboard monitoring cuaca berbasis web.",
                    "Integrasi analisis statistik untuk mendeteksi anomali cuaca.",
                    "Pemanfaatan data historis untuk analisis tren iklim lokal."
                ],

                "threats": [
                    "Perubahan iklim dapat meningkatkan variabilitas cuaca.",
                    "Curah hujan ekstrem dapat meningkatkan risiko banjir.",
                    "Suhu ekstrem dapat mempengaruhi kenyamanan lingkungan."
                ]
            },

            "recommendations": {

                "recommendations": [
                    "Mengembangkan dashboard visualisasi data meteorologi.",
                    "Melakukan quality control data untuk mendeteksi nilai anomali.",
                    "Mengintegrasikan sistem monitoring cuaca real-time.",
                    "Melakukan analisis tren suhu dan curah hujan jangka panjang."
                ]
            }
        }

        # cek apakah analisis sudah ada
        ai_analysis = session.exec(
            select(AIAnalysis).where(AIAnalysis.record_id == record_id)
        ).first()

        if not ai_analysis:
            ai_analysis = AIAnalysis(record_id=record_id)

        # update data analisis
        ai_analysis.persona = mock_data["persona"]
        ai_analysis.social_capital_narrative = mock_data["social_capital_narrative"]
        ai_analysis.swot_analysis = mock_data["swot_analysis"]
        ai_analysis.recommendations = mock_data["recommendations"]

        session.add(ai_analysis)
        session.commit()

        print(f"Successfully injected demo AI data for Weather Record {record_id}")


if __name__ == "__main__":
    inject_demo_data()