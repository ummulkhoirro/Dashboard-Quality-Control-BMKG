# BMKG Juanda — Quality Control Dashboard AWS

**Sistem Pemantauan Kualitas Data Meteorologi Berbasis Web dengan Deteksi Anomali Multimetode**

Proyek Studi Independen — Program Studi Sains Data, Universitas Negeri Surabaya  
Mitra: BMKG Stasiun Meteorologi Kelas I Juanda Sidoarjo  
Periode: 03 Feb – 10 Jun 2026

---

## Ringkasan

Dashboard interaktif untuk monitoring dan validasi kualitas data **Automatic Weather Station (AWS)** menggunakan pendekatan **Quality Control multi-layer**:

| Layer | Metode | Fungsi |
|-------|--------|--------|
| 1 | Rule-Based Checks | Konsistensi logis (Tmax ≥ Tavg ≥ Tmin), range check, nilai negatif |
| 2 | Temporal Continuity | Step change check, persistence test, gap detection |
| 3 | Spatial Checks | Validasi konsistensi antar stasiun (threshold) |
| 4 | Statistical Analysis | Z-Score outlier detection (threshold 3σ) |
| 5 | Machine Learning | Isolation Forest — deteksi anomali multivariat |

### Hasil Implementasi

- **1.823** data observasi meteorologi AWS diproses
- **73,3%** valid · **26,7%** suspect · **0%** error (severe reject)

---

## Fitur Dashboard

1. **Overview** — Distribusi status QC (pie chart) dan trend temporal (bar chart)
2. **Parameter** — Visualisasi suhu, kelembapan, curah hujan, angin, tekanan, radiasi matahari
3. **Anomaly Log** — Log detail anomali: parameter, metode QC, nilai, dan keterangan penyebab
4. **Filter Tanggal** — Analisis berdasarkan rentang periode tertentu
5. **Export CSV** — Unduh log anomali untuk dokumentasi

---

## Parameter Meteorologi

| Parameter | Kolom DB | Satuan |
|-----------|----------|--------|
| Suhu Maksimum | `tmax` | °C |
| Suhu Rata-rata | `tavg` | °C |
| Suhu Minimum | `tmin` | °C |
| Kelembapan Rata-rata | `rhavg` | % |
| Tekanan Udara | `pressure` | hPa |
| Curah Hujan | `rainfall` | mm |
| Kecepatan Angin Rata-rata | `wind_avg` | knot |
| Kecepatan Angin Maksimum | `wind_max` | knot |
| Arah Angin | `wind_direction` | derajat/kode |
| Lama Penyinaran Matahari | `sunshine_duration` | jam |

---

## Stack Teknologi

| Komponen | Teknologi |
|----------|-----------|
| Backend API | Python 3.10, FastAPI, SQLModel |
| QC Engine | Pandas, NumPy, Scikit-learn (Isolation Forest) |
| Database | PostgreSQL 15 (production) / SQLite (lokal) |
| Frontend | React.js, Vite, Tailwind CSS, Recharts |
| Deployment | Docker, Docker Compose, Nginx |
| Local Dev | Vite dev server with `/api` proxy ke backend |

---

## Struktur Proyek

```
Quality Control Dashboard/
├── backend/          # FastAPI + QCEngine
├── frontend/         # React dashboard
├── data/             # CSV dataset + seed scripts
├── docs/specs.md     # Spesifikasi variabel data
├── docker-compose.yaml
├── README.md
├── TECHNICAL_ARCHITECTURE.md
└── TODO_DEPLOYMENT.md
```

---

## Menjalankan Aplikasi

Lihat **[TODO_DEPLOYMENT.md](./TODO_DEPLOYMENT.md)** untuk panduan deploy lengkap.

**Cepat (Docker):**
```bash
docker-compose up -d --build
# Buka http://localhost:3000
```

**Lokal (manual):**
```bash
# Backend
cd "Quality Control Dashboard"
set PYTHONPATH=.
python data/seed_from_csv.py
cd backend && uvicorn main:app --reload

# Frontend (terminal baru)
cd frontend && npm install && npm run dev
# Buka http://localhost:5173
```

---

## API Endpoints

| Endpoint | Deskripsi |
|----------|-----------|
| `GET /api/qc-summary` | Statistik total, valid, suspect, error |
| `GET /api/qc-overview` | Distribusi status + trend temporal |
| `GET /api/qc-chart-data` | Data grafik parameter meteorologi |
| `GET /api/qc-logs` | Log anomali detail |
| `GET /api/qc-logs/export` | Export log anomali CSV |

Semua endpoint mendukung query `start_date` dan `end_date` (format `YYYY-MM-DD`).
