# Arsitektur Teknis — BMKG Juanda QC Dashboard AWS

Dokumen ini menjelaskan arsitektur sistem dari layer data hingga antarmuka pengguna, sesuai Bab III Metode Laporan Studi Independen.

---

## 1. Domain Modeling & Database Schema

Sistem menggunakan **PostgreSQL** (Docker/production) atau **SQLite** (pengembangan lokal) dengan **SQLModel**.

### Entitas (`backend/models.py`)

| Model | Deskripsi |
|-------|-----------|
| `Station` | Master data stasiun — id, name, location, latitude, longitude |
| `Observation` | Data cuaca harian AWS — suhu, kelembapan, tekanan, hujan, angin, radiasi |
| `QualityControl` | (Opsional) Hasil QC tersimpan — status, issue, ml_score |

### Parameter Observation

```
t07, t13, t18, tmax, tmin, tavg          → Suhu
rh07, rh13, rh18, rhavg                  → Kelembapan
pressure                                  → Tekanan udara
rainfall                                  → Curah hujan
wind_avg, wind_max, wind_direction        → Angin
sunshine_duration                         → Radiasi matahari
```

> **Desain QC On-The-Fly**: Hasil QC dihitung real-time saat request API via `QCEngine.evaluate_all()`. Perubahan algoritma QC tidak memerlukan re-seeding database.

---

## 2. Pipeline ETL & Seeding

```
CSV (Data training PKL.csv) → seed_from_csv.py → PostgreSQL/SQLite
```

**`data/seed_from_csv.py`**:
1. Membuat tabel via `create_db_and_tables()`
2. Menyisipkan stasiun `BMKG_JUANDA` (Juanda, Sidoarjo: -7.3798, 112.7871)
3. Parsing CSV dengan cleaning (handle `TTU`, duplikat, format tanggal)
4. Batch insert 500 record per commit → **1.823 observasi**

---

## 3. Backend — QC Engine Multi-Layer

**FastAPI** (`backend/main.py`) + **QCEngine** (`backend/services/analytics.py`)

### Layer 1 — Rule-Based Checks
- Range check: suhu (-40–60°C), RH (0–100%), tekanan (600–1100 hPa), angin (0–75 knot)
- Nilai negatif: curah hujan, angin, radiasi matahari → **Error**
- Konsistensi internal: `Tmax ≥ Tavg ≥ Tmin`, `Wind Max ≥ Wind Avg`

### Layer 2 — Temporal Continuity
- **Step Change**: perubahan drastis antar hari (threshold per parameter)
- **Persistence**: nilai identik ≥ 3 hari berturut-turut (indikasi sensor stuck)
- **Temporal Gap**: missing observations > 1 hari

### Layer 3 — Spatial Consistency
- Perbandingan nilai stasiun dengan mean stasiun tetangga pada tanggal sama
- Threshold: tavg ±8°C, rhavg ±25%, pressure ±6 hPa, wind ±20 knot

### Layer 4 — Statistical Analysis
- **Z-Score** per fitur (tavg, rhavg, rainfall, wind_avg, pressure)
- Outlier jika |Z| > 3 → **Suspect**

### Layer 5 — Machine Learning
- **Isolation Forest** (`sklearn`, contamination=0.03)
- Fitur multivariat: tavg, rhavg, rainfall, wind_avg, pressure
- Anomaly score negatif → **Suspect (ML)**

### Klasifikasi Output

| Status | Kriteria |
|--------|----------|
| **valid** | Tidak ada issue QC |
| **suspect** | Issue temporal, spatial, Z-Score, atau ML |
| **error** | Pelanggaran fisik/rule-based (Layer 1) |

---

## 4. REST API

| Endpoint | Method | Output |
|----------|--------|--------|
| `/api/qc-summary` | GET | `{total, valid, validPct, suspect, suspectPct, error, errorPct}` |
| `/api/qc-overview` | GET | `{distribution: [{name, value}], trends: [{date, QC_Status}]}` |
| `/api/qc-chart-data` | GET | Array observasi untuk grafik parameter |
| `/api/qc-logs` | GET | Array log anomali dengan issues detail |
| `/api/qc-logs/export` | GET | CSV download |

Query params: `start_date`, `end_date`, `status`, `issue_parameter`

---

## 5. Frontend Architecture

**React.js + Vite + Tailwind CSS + Recharts**

### Halaman

| Halaman | Komponen | Fungsi |
|---------|----------|--------|
| Landing | `LandingPage.jsx` | Intro studi independen, metodologi 5-layer |
| Dashboard | `Dashboard.jsx` | Header stat cards + filter tanggal + tabs |
| Overview | `OverviewTab.jsx` | Pie chart distribusi + bar chart trend |
| Parameter | `ParameterTab.jsx` | Line/bar chart parameter meteorologi |
| Anomaly Log | `AnomalyTab.jsx` | Tabel log anomali + export CSV |

### Konfigurasi API
- Dev: Vite proxy `/api` → `localhost:8000`
- Production (Docker): Nginx proxy `/api` → `backend:8000`
- Config: `frontend/src/config/api.js` (`VITE_API_URL`)

---

## 6. Deployment (Docker Compose)

```
┌─────────────┐     /api/*      ┌──────────────┐     SQL      ┌────────────┐
│  Frontend   │ ──────────────► │   Backend    │ ───────────► │ PostgreSQL │
│  Nginx :80  │                 │  FastAPI     │              │    :5432   │
│  :3000      │                 │  :8000       │              └────────────┘
└─────────────┘                 └──────────────┘
                                       ▲
                                       │ seed_from_csv.py (auto on first run)
                                  ┌────┴────┐
                                  │  data/  │
                                  └─────────┘
```

**Services**: `db`, `backend`, `frontend`  
**Auto-seed**: `backend/entrypoint.sh` menjalankan seed jika database kosong

---

## 7. Hasil Evaluasi (Bab IV)

| Metrik | Nilai |
|--------|-------|
| Total observasi | 1.823 |
| Valid | 73,3% (1.336) |
| Suspect | 26,5% (483) |
| Error | 0,2% (4) |

Sistem mampu membantu monitoring kualitas data meteorologi lebih cepat dibanding pemeriksaan manual.
