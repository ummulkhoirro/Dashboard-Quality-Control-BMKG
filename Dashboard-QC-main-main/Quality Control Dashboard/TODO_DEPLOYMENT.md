# Panduan Deploy — BMKG Juanda QC Dashboard AWS

Panduan step-by-step deployment sesuai Bab III Metode (Deployment & Monitoring) Laporan Studi Independen.

---

## Prasyarat

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/Mac) atau Docker Engine (Linux)
- [Node.js 18+](https://nodejs.org/) — hanya untuk mode lokal manual
- [Python 3.10+](https://www.python.org/) — hanya untuk mode lokal manual

---

## CARA 1: Deploy dengan Docker Compose (Rekomendasi)

Semua komponen (PostgreSQL, FastAPI, React+Nginx) diorkestrasi otomatis.

### Langkah 1 — Clone & masuk ke folder proyek

```bash
cd "D:\baru 1\Quality Control_BMKG Dashboard\Quality Control Dashboard"
```

### Langkah 2 — Build & jalankan semua service

```bash
docker-compose up -d --build
```

Tunggu hingga semua container healthy (~2–3 menit pertama kali).

### Langkah 3 — Verifikasi

| Service | URL | Keterangan |
|---------|-----|------------|
| **Dashboard** | http://localhost:3000 | Frontend React |
| **API Docs** | http://localhost:8000/docs | Swagger UI FastAPI |
| **Health Check** | http://localhost:8000/ | `{"status": "ok"}` |

Backend otomatis:
1. Menunggu PostgreSQL siap
2. Membuat tabel database via `backend/entrypoint.sh`
3. Men-seed 1.823 observasi dari `data/Data training PKL.csv` jika database kosong
4. Menjalankan FastAPI server di `http://localhost:8000`

---

## Catatan Local Development
- `frontend` menggunakan Vite dan memanfaatkan proxy `/api` ke backend lokal `http://localhost:8000`.
- Jika ingin menjalankan tanpa Docker, jalankan `npm install` di folder `frontend` lalu `npm run dev`.

### Langkah 4 — Cek log (jika ada masalah)

```bash
docker-compose logs backend
docker-compose logs frontend
docker-compose logs db
```

### Langkah 5 — Stop / restart

```bash
docker-compose down          # stop semua
docker-compose up -d         # start ulang
docker-compose down -v       # stop + hapus volume DB (reset data)
```

---

## CARA 2: Jalankan Lokal (Tanpa Docker)

### Langkah 1 — Seed database

```powershell
cd "D:\baru 1\Quality Control_BMKG Dashboard\Quality Control Dashboard"
$env:PYTHONPATH="."
python data/seed_from_csv.py
```

Database SQLite dibuat di `bmkg_qc.db` (folder proyek).

### Langkah 2 — Backend

```powershell
cd backend
$env:PYTHONPATH=".."
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API tersedia di http://localhost:8000

### Langkah 3 — Frontend (terminal baru)

```powershell
cd "D:\baru 1\Quality Control_BMKG Dashboard\Quality Control Dashboard\frontend"
npm install
npm run dev
```

Dashboard tersedia di http://localhost:5173  
(Vite proxy otomatis meneruskan `/api/*` ke backend)

---

## Checklist Sebelum Presentasi / Demo

- [ ] Backend merespons `GET /api/qc-summary` → total ≈ 1.823, valid ≈ 73,3%
- [ ] Tab **Overview** menampilkan pie chart + trend bar chart
- [ ] Tab **Parameter** menampilkan grafik suhu, kelembapan, hujan, angin
- [ ] Tab **Anomaly Log** menampilkan log dengan kolom Parameter, Metode QC, Keterangan
- [ ] Filter tanggal berfungsi (coba rentang 1981-01-01 s/d 1981-12-31)
- [ ] Export CSV pada Anomaly Log berhasil diunduh
- [ ] Landing page menampilkan info Studi Independen UNESA × BMKG Juanda

---

## Deploy ke VPS / Cloud (Opsional)

1. Copy proyek ke server Linux
2. Install Docker & Docker Compose
3. Set environment production di `docker-compose.yaml`:
   ```yaml
   environment:
     DATABASE_URL: postgresql://bmkg_user:STRONG_PASSWORD@db:5432/bmkg_qc_db
   ```
4. Expose port 80/443 via reverse proxy (Nginx/Caddy) dengan SSL
5. Jalankan: `docker-compose up -d --build`

---

## Troubleshooting

| Masalah | Solusi |
|---------|--------|
| Dashboard kosong / no data | Cek `docker-compose logs backend` — pastikan seed berhasil |
| CORS error | Pastikan frontend memanggil `/api/...` (bukan `localhost:8000` langsung di production) |
| Port 3000/8000 sudah dipakai | Ubah port mapping di `docker-compose.yaml` |
| Database schema lama | `docker-compose down -v` lalu `docker-compose up -d --build` |
| `no such column: pressure` | Hapus `bmkg_qc.db` lokal, jalankan ulang seed |

---

## Rencana Tindak Lanjut (Bab VI Laporan)

1. Integrasi notifikasi otomatis saat anomali terdeteksi
2. Koneksi langsung ke database operasional AWS BMKG
3. Modul predictive maintenance sensor (Autoencoder/LSTM)
4. Monitoring multi-stasiun secara bersamaan
5. Pelatihan transfer pengetahuan ke teknisi BMKG Juanda
