# Spesifikasi Data — BMKG Juanda QC Dashboard AWS

Dokumen spesifikasi variabel input, indikator QC, dan output dashboard sesuai Bab II Laporan Studi Independen.

---

## Sumber Data

| Item | Detail |
|------|--------|
| Sumber | Data AWS historis BMKG Juanda |
| Format | CSV (`data/Data training PKL.csv`) |
| Stasiun | BMKG_JUANDA — Stasiun Meteorologi Kelas I Juanda Sidoarjo |
| Koordinat | -7.3798, 112.7871 |
| Jumlah record | 1.823 observasi harian |
| Periode | 1981–1985 (data historis pelatihan) |

---

## Variabel Input

### Suhu Udara (°C)
| Kolom | Deskripsi |
|-------|-----------|
| `t07` | Suhu pukul 07.00 |
| `t13` | Suhu pukul 13.00 |
| `t18` | Suhu pukul 18.00 |
| `tmax` | Suhu maksimum harian |
| `tmin` | Suhu minimum harian |
| `tavg` | Suhu rata-rata harian |

### Kelembapan Udara (%)
| Kolom | Deskripsi |
|-------|-----------|
| `rh07` | Kelembapan pukul 07.00 |
| `rh13` | Kelembapan pukul 13.00 |
| `rh18` | Kelembapan pukul 18.00 |
| `rhavg` | Kelembapan rata-rata harian |

### Parameter Lainnya
| Kolom | Deskripsi | Satuan |
|-------|-----------|--------|
| `pressure` | Tekanan udara | hPa |
| `rainfall` | Curah hujan harian | mm |
| `wind_avg` | Kecepatan angin rata-rata | knot |
| `wind_max` | Kecepatan angin maksimum | knot |
| `wind_direction` | Arah angin dominan | kode/derajat |
| `sunshine_duration` | Lama penyinaran matahari | jam |

---

## Variabel Quality Control (Indikator)

| Indikator | Layer | Deskripsi |
|-----------|-------|-----------|
| Range check flag | 1 | Nilai di luar rentang fisik |
| Consistency flag | 1 | Inkonsistensi antar parameter (Tmax ≥ Tavg ≥ Tmin) |
| Step-change magnitude | 2 | Perubahan drastis antar periode |
| Persistence count | 2 | Nilai konstan berulang (sensor stuck) |
| Spatial deviation | 3 | Deviasi dari mean stasiun tetangga |
| Z-Score | 4 | Deviasi statistik dari mean historis |
| ML anomaly score | 5 | Skor Isolation Forest multivariat |

---

## Variabel Output

| Output | Nilai | Deskripsi |
|--------|-------|-----------|
| Status validasi | `valid` | Data lolos semua pemeriksaan QC |
| Status validasi | `suspect` | Terdeteksi anomali, perlu review |
| Status validasi | `error` | Pelanggaran fisik/rule-based |
| Label anomali | flag + keterangan | Parameter dan penyebab isu |
| Diagnostic hint | rule + nilai | Metode QC yang terpicu |
| Ringkasan metrik | valid/suspect/error % | Agregat monitoring dashboard |

---

## Alur Data

```
CSV Dataset
    ↓  seed_from_csv.py
PostgreSQL / SQLite (Observation)
    ↓  QCEngine.evaluate_all() [on-the-fly]
REST API (/api/qc-*)
    ↓  axios fetch
React Dashboard (Overview · Parameter · Anomaly Log)
```

---

## Mapping CSV → Database

| Kolom CSV | Kolom DB |
|-----------|----------|
| Tanggal | `date` (YYYY-MM-DD) |
| T07, T13, T18 | `t07`, `t13`, `t18` |
| Trata-rata | `tavg` |
| Tmax, Tmin | `tmax`, `tmin` |
| CH | `rainfall` |
| LPM | `sunshine_duration` |
| QFE | `pressure` |
| RH07, RH13, RH18, Rhrata-rata | `rh07`, `rh13`, `rh18`, `rhavg` |
| ffrata-rata | `wind_avg` |
| ffmax | `wind_max` |
| arah terbanyak / dd | `wind_direction` |

Nilai kosong atau `TTU` di-parse sebagai `NULL`.
