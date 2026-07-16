from typing import List, Dict, Any
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from datetime import datetime, timedelta

from backend.models import Observation


class WeatherAnalytics:

    @staticmethod
    def temperature_analysis(records: List[Observation]) -> Dict:

        temps = [r.tavg for r in records if r.tavg is not None]

        if not temps:
            return {"max": 0, "min": 0, "avg": 0}

        return {
            "max": float(np.max(temps)),
            "min": float(np.min(temps)),
            "avg": float(round(np.mean(temps), 2))
        }


    @staticmethod
    def rainfall_analysis(records: List[Observation]) -> Dict:

        rainfall = [r.rainfall for r in records if r.rainfall is not None]

        if not rainfall:
            return {"total": 0, "max_daily": 0, "rainy_days": 0}

        rainy_days = len([r for r in rainfall if r > 0])

        return {
            "total": float(sum(rainfall)),
            "max_daily": float(max(rainfall)),
            "rainy_days": rainy_days
        }


    @staticmethod
    def humidity_analysis(records: List[Observation]) -> Dict:

        rh = [r.rhavg for r in records if r.rhavg is not None]

        if not rh:
            return {"max": 0, "min": 0, "avg": 0}

        return {
            "max": float(np.max(rh)),
            "min": float(np.min(rh)),
            "avg": float(round(np.mean(rh), 2))
        }


    @staticmethod
    def wind_analysis(records: List[Observation]) -> Dict:

        wind_avg = [r.wind_avg for r in records if r.wind_avg is not None]
        wind_max = [r.wind_max for r in records if r.wind_max is not None]

        if not wind_avg:
            return {"avg_speed": 0, "max_speed": 0}

        return {
            "avg_speed": float(round(np.mean(wind_avg), 2)),
            "max_speed": float(np.max(wind_max))
        }


    @staticmethod
    def pressure_analysis(records: List[Observation]) -> Dict:

        pressures = [r.pressure for r in records if r.pressure is not None]
        if not pressures:
            return {"max": 0, "min": 0, "avg": 0}

        return {
            "max": float(np.max(pressures)),
            "min": float(np.min(pressures)),
            "avg": float(round(np.mean(pressures), 2))
        }


    @staticmethod
    def dew_point_analysis(records: List[Observation]) -> Dict:

        dew_points = []
        for r in records:
            if r.tavg is not None and r.rhavg is not None:
                dew_points.append(QCEngine.calculate_dew_point(r.tavg, r.rhavg))

        if not dew_points:
            return {"max": 0, "min": 0, "avg": 0}

        return {
            "max": float(np.max(dew_points)),
            "min": float(np.min(dew_points)),
            "avg": float(round(np.mean(dew_points), 2))
        }


class WeatherScoring:

    @staticmethod
    def climate_risk_index(record: Observation) -> Dict:
        """
        Simple risk scoring based on extreme weather
        """

        risk_score = 0

        if record.rainfall and record.rainfall > 100:
            risk_score += 2

        if record.wind_max and record.wind_max > 20:
            risk_score += 2

        if record.tmax and record.tmax > 35:
            risk_score += 1

        if record.rhavg and record.rhavg > 95:
            risk_score += 1

        if risk_score >= 4:
            status = "Extreme"
        elif risk_score >= 2:
            status = "Moderate"
        else:
            status = "Normal"

        return {
            "risk_score": risk_score,
            "status": status
        }


class WeatherClusteringService:

    def __init__(self, n_clusters=4):

        self.n_clusters = n_clusters
        self.model = KMeans(n_clusters=n_clusters, random_state=42)

        self.cluster_labels = {
            0: "Hot-Dry Climate",
            1: "Humid-Rainy Climate",
            2: "Windy Region",
            3: "Moderate Climate"
        }


    def prepare_data(self, records: List[Observation]) -> pd.DataFrame:

        data = []

        for r in records:

            data.append({
                "tavg": r.tavg or 0,
                "rhavg": r.rhavg or 0,
                "rainfall": r.rainfall or 0,
                "wind": r.wind_avg or 0,
                "solar": r.sunshine_duration or 0
            })

        return pd.DataFrame(data)


    def train_model(self, records: List[Observation]):

        df = self.prepare_data(records)

        X = df[["tavg", "rhavg", "rainfall", "wind", "solar"]]

        self.model.fit(X)

        return self.model.labels_


    def classify_day(self, record: Observation):

        df = pd.DataFrame([{
            "tavg": record.tavg or 0,
            "rhavg": record.rhavg or 0,
            "rainfall": record.rainfall or 0,
            "wind": record.wind_avg or 0,
            "solar": record.sunshine_duration or 0
        }])

        cluster = self.model.predict(df)[0]

        return self.cluster_labels.get(cluster, f"Cluster {cluster}")


from sklearn.ensemble import IsolationForest

class QCEngine:

    @staticmethod
    def calculate_dew_point(temp_c: float, rh_percent: float) -> float:
        """Approximate dew point from temperature and relative humidity."""

        if rh_percent <= 0 or rh_percent > 100:
            return temp_c

        a = 17.27
        b = 237.7
        alpha = ((a * temp_c) / (b + temp_c)) + np.log(rh_percent / 100.0)
        return (b * alpha) / (a - alpha)
    
    @staticmethod
    def evaluate_all(records: List[Observation]) -> Dict[int, List[Dict[str, Any]]]:
        if not records:
            return {}
            
        results = {r.id: [] for r in records}
        data = []

        # --- Preprocessing: group records per station and per date for temporal & spatial checks ---
        stations = {}
        dates_map = {}
        for r in records:
            stations.setdefault(r.station_id, []).append(r)
            dates_map.setdefault(r.date, []).append(r)

        # Step thresholds (per day) and spatial thresholds
        STEP_THRESHOLDS = {
            "tavg": 10.0,
            "tmax": 12.0,
            "tmin": 12.0,
            "rhavg": 30.0,
            "rainfall": 100.0,
            "wind_avg": 30.0,
            "pressure": 20.0
        }

        SPATIAL_THRESHOLDS = {
            "tavg": 8.0,
            "rhavg": 25.0,
            "pressure": 6.0,
            "wind_avg": 20.0
        }

        # 0.a Temporal continuity, Step change and Persistence checks per station
        for station_id, recs in stations.items():
            # sort by date (expecting YYYY-MM-DD)
            try:
                recs_sorted = sorted(recs, key=lambda x: datetime.fromisoformat(x.date))
            except Exception:
                recs_sorted = recs

            # Step-check & temporal gap
            for i in range(len(recs_sorted)):
                curr = recs_sorted[i]
                # temporal gap
                if i > 0:
                    prev = recs_sorted[i-1]
                    try:
                        d_curr = datetime.fromisoformat(curr.date)
                        d_prev = datetime.fromisoformat(prev.date)
                        gap = (d_curr - d_prev).days
                        if gap > 1:
                            results[curr.id].append({
                                "parameter": "Temporal Continuity",
                                "value": f"Gap of {gap} days",
                                "issue": "Missing observations between consecutive dates (Temporal Gap)"
                            })
                    except Exception:
                        pass

                    # step change for selected parameters
                    for param, thresh in STEP_THRESHOLDS.items():
                        p_prev = getattr(prev, param, None)
                        p_curr = getattr(curr, param, None)
                        if p_prev is not None and p_curr is not None:
                            try:
                                if abs(p_curr - p_prev) > thresh:
                                    results[curr.id].append({
                                        "parameter": f"Step Change {param}",
                                        "value": f"Prev: {p_prev}, Curr: {p_curr}",
                                        "issue": f"Large step change > {thresh} (Step Check)"
                                    })
                            except Exception:
                                pass

            # Persistence check: repeated identical values (stuck sensor)
            REPETITION_LIMIT = 3
            for param in ["tavg", "rhavg", "rainfall", "wind_avg", "pressure"]:
                run_val = None
                run_count = 0
                run_ids = []
                for rec in recs_sorted:
                    v = getattr(rec, param, None)
                    if v is None:
                        run_val = None
                        run_count = 0
                        run_ids = []
                        continue
                    if run_val is None or v != run_val:
                        run_val = v
                        run_count = 1
                        run_ids = [rec.id]
                    else:
                        run_count += 1
                        run_ids.append(rec.id)
                        if run_count >= REPETITION_LIMIT:
                            # mark all records in the repetition as suspect
                            for rid in run_ids:
                                results[rid].append({
                                    "parameter": f"Persistence {param}",
                                    "value": v,
                                    "issue": f"Value repeated {run_count} times (Persistence Check)"
                                })

        # 0.b Spatial consistency: compare each record to date-mean across stations
        for date, recs_on_date in dates_map.items():
            if len(recs_on_date) <= 1:
                continue
            # compute means
            means = {}
            for param in ["tavg", "rhavg", "pressure", "wind_avg", "rainfall"]:
                vals = [getattr(r, param) for r in recs_on_date if getattr(r, param) is not None]
                if vals:
                    means[param] = sum(vals) / len(vals)

            for r in recs_on_date:
                for param, m in means.items():
                    val = getattr(r, param, None)
                    if val is None:
                        continue
                    thresh = SPATIAL_THRESHOLDS.get(param, None)
                    if thresh is None:
                        continue
                    try:
                        if abs(val - m) > thresh:
                            results[r.id].append({
                                "parameter": f"Spatial {param}",
                                "value": f"Val: {val}, Mean: {round(m,2)}",
                                "issue": f"Deviation from nearby stations > {thresh} (Spatial Consistency)"
                            })
                    except Exception:
                        pass

        # 1. Rule-Based Check (Validasi Fisik)
        for r in records:
            logs = []
            
            # Range Checks dan No negative values
            if r.rainfall is not None and r.rainfall < 0:
                logs.append({"parameter": "Curah Hujan", "value": r.rainfall, "issue": "Nilai curah hujan tidak boleh negatif (Rule-Based Error)"})
            if r.rhavg is not None and not (0 <= r.rhavg <= 100):
                logs.append({"parameter": "Kelembaban Relatif", "value": r.rhavg, "issue": "RH harus berada di antara 0 dan 100% (Range Error)"})
            if r.pressure is not None and not (600 <= r.pressure <= 1100):
                logs.append({"parameter": "Tekanan Udara", "value": r.pressure, "issue": "Tekanan udara harus berada di antara 600 dan 1100 hPa (Range Error)"})
            if r.tmax is not None and not (-40 <= r.tmax <= 60):
                logs.append({"parameter": "Suhu Maksimum", "value": r.tmax, "issue": "Suhu maksimum harus berada di antara -40 dan 60°C (Range Error)"})
            if r.tavg is not None and not (-40 <= r.tavg <= 60):
                logs.append({"parameter": "Suhu Rata-rata", "value": r.tavg, "issue": "Suhu rata-rata harus berada di antara -40 dan 60°C (Range Error)"})
            if r.tmin is not None and not (-40 <= r.tmin <= 60):
                logs.append({"parameter": "Suhu Minimum", "value": r.tmin, "issue": "Suhu minimum harus berada di antara -40 dan 60°C (Range Error)"})
            if r.tavg is not None and r.rhavg is not None:
                dew_point = QCEngine.calculate_dew_point(r.tavg, r.rhavg)
                if not (10 <= dew_point <= 35):
                    logs.append({"parameter": "Titik Embun", "value": round(dew_point, 2), "issue": "Titik embun harus berada di antara 10 dan 35°C (Estimated Range Error)"})
            if r.wind_avg is not None and not (0 <= r.wind_avg <= 75):
                logs.append({"parameter": "Kecepatan Angin (Avg)", "value": r.wind_avg, "issue": "Kecepatan angin rata-rata harus berada di antara 0 dan 75 knot (Range Error)"})
            if r.wind_max is not None and not (0 <= r.wind_max <= 75):
                logs.append({"parameter": "Kecepatan Angin (Max)", "value": r.wind_max, "issue": "Kecepatan angin maksimum harus berada di antara 0 dan 75 knot (Range Error)"})
            if r.wind_direction is not None:
                try:
                    wd_value = float(r.wind_direction)
                    if not (0 <= wd_value <= 360):
                        logs.append({"parameter": "Arah Angin", "value": r.wind_direction, "issue": "Arah angin harus berada di antara 0 dan 360 derajat (Range Error)"})
                except ValueError:
                    pass
            if r.sunshine_duration is not None and r.sunshine_duration < 0:
                logs.append({"parameter": "Lama Penyinaran Matahari", "value": r.sunshine_duration, "issue": "Nilai radiasi/lama penyinaran tidak boleh negatif (Rule-Based Error)"})

            # Internal Consistency Checks
            if all(val is not None for val in [r.tmax, r.tavg, r.tmin]):
                if not (r.tmax >= r.tavg >= r.tmin):
                    logs.append({
                        "parameter": "Suhu (Tmax, Tavg, Tmin)", 
                        "value": f"Max: {r.tmax}, Avg: {r.tavg}, Min: {r.tmin}", 
                        "issue": "Inkonsistensi suhu: Tmax harus >= Tavg >= Tmin (Rule-Based Error)"
                    })
                elif not (r.tmax > r.tmin):
                    logs.append({
                        "parameter": "Suhu (Tmax, Tmin)", 
                        "value": f"Max: {r.tmax}, Min: {r.tmin}", 
                        "issue": "Inkonsistensi suhu: Tmax harus > Tmin (Rule-Based Error)"
                    })
            if all(val is not None for val in [r.wind_max, r.wind_avg]):
                if not (r.wind_max >= r.wind_avg):
                    logs.append({
                        "parameter": "Kecepatan Angin", 
                        "value": f"Max: {r.wind_max}, Avg: {r.wind_avg}", 
                        "issue": "Inkonsistensi kecepatan angin: Max harus >= Avg (Rule-Based Error)"
                    })

            results[r.id].extend(logs)
            
            # Persiapkan data untuk Statistik (Z-Score) & Machine Learning (Isolation Forest)
            data.append({
                "id": r.id,
                "tavg": r.tavg if r.tavg is not None else 0,
                "rhavg": r.rhavg if r.rhavg is not None else 0,
                "rainfall": r.rainfall if r.rainfall is not None else 0,
                "pressure": r.pressure if r.pressure is not None else 0,
                "wind_avg": r.wind_avg if r.wind_avg is not None else 0
            })

        # Konversi ke Pandas DataFrame untuk perhitungan ML dan matriks statistik
        df = pd.DataFrame(data)
        
        if df.empty:
            return results

        features = ["tavg", "rhavg", "rainfall", "wind_avg", "pressure"]
        
        # 2. Statistical Analysis (Z-Score & IQR Concept)
        for f in features:
            mean_val = df[f].mean()
            std_val = df[f].std()
            
            # Jika dataset memiliki variansi (standar deviasi > 0)
            if std_val > 0:
                z_scores = (df[f] - mean_val) / std_val
                # Z-Score > 3 diklasifikasikan sebagai outlier (Suspect)
                outlier_indices = df.index[z_scores.abs() > 3].tolist()
                
                for idx in outlier_indices:
                    record_id = df.at[idx, "id"]
                    val = df.at[idx, f]
                    z_val = round(z_scores[idx], 2)
                    
                    # Cegah spam log yang repetitif
                    results[record_id].append({
                        "parameter": f.upper(),
                        "value": f"Nilai: {val} (Z-Score: {z_val})",
                        "issue": "Outlier Statistik: Nilai melampaui batas 3 Standar Deviasi (Z-Score Suspect)"
                    })

        # 3. Machine Learning - Isolation Forest (Multivariate Anomaly Detection)
        # Isolation Forest bekerja lebih akurat apabila sampel historis cukup (> 30 data)
        if len(df) > 30:
            X = df[features]
            # Contamination = estimasi persentase anomali di dalam dataset (default 3% asumsi meteorologi)
            ml_model = IsolationForest(contamination=0.03, random_state=42)
            preds = ml_model.fit_predict(X)
            scores = ml_model.decision_function(X) # Anomaly scores negatif adalah anomali
            
            anomaly_indices = df.index[preds == -1].tolist()
            
            for idx in anomaly_indices:
                record_id = df.at[idx, "id"]
                score = round(scores[idx], 3)
                
                # Masukkan ke dalam log jika belum ada error bawaan supaya tidak duplikat dengan rule-based terlalu ekstrem
                results[record_id].append({
                    "parameter": "Multivariate ML",
                    "value": f"Anomaly Score: {score}",
                    "issue": "Anomali Multivariabel: Kombinasi cuaca tidak wajar terdeteksi oleh ML Isolation Forest (ML Suspect)",
                    "ml_score": score
                })

        return results