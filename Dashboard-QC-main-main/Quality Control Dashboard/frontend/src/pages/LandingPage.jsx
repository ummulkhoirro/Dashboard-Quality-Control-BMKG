import React from 'react';

const LandingPage = ({ onGoDashboard }) => {
  const layers = [
    { title: 'Rule-Based Checks', desc: 'Verifikasi konsistensi logis Tmax ≥ Tavg ≥ Tmin dan pengecekan nilai negatif.', color: 'bg-[#46B5FF]' },
    { title: 'Temporal Continuity', desc: 'Step change check dan persistence test antar periode pengamatan.', color: 'bg-[#F59E0B]' },
    { title: 'Spatial Checks', desc: 'Validasi konsistensi data antar stasiun dengan threshold yang ditentukan.', color: 'bg-[#B96CFF]' },
    { title: 'Statistical Analysis', desc: 'Deteksi outlier menggunakan Z-Score dengan threshold historikal.', color: 'bg-[#24D164]' },
    { title: 'ML Detection', desc: 'Isolation Forest untuk deteksi anomali multivariat pada parameter cuaca.', color: 'bg-[#EF4444]' },
  ];

  const features = [
    { title: 'Summary Statistik QC', desc: 'Total records, valid, suspect, dan error ditampilkan secara real-time.' },
    { title: 'Distribusi & Trend Temporal', desc: 'Pie chart distribusi status QC dan grafik tren kualitas data harian.' },
    { title: 'Visualisasi Parameter', desc: 'Grafik interaktif suhu, kelembapan, curah hujan, angin, tekanan, dan radiasi.' },
    { title: 'Anomaly Log', desc: 'Log detail anomali beserta parameter, metode QC, dan keterangan isu.' },
    { title: 'Filter Rentang Tanggal', desc: 'Analisis kualitas data berdasarkan periode pengamatan tertentu.' },
    { title: 'Export Data', desc: 'Unduh log anomali dalam format CSV untuk dokumentasi dan review.' },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F8] dark:bg-gray-900 flex flex-col font-sans transition-colors duration-200">
      <header className="px-8 py-5 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 flex flex-col items-center">
        <div className="text-center bg-white dark:bg-gray-800 p-10 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 w-full mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            Sistem Pemantauan Kualitas Data Meteorologi Berbasis Web
          </h1>
          <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-8 leading-relaxed">
            Deteksi anomali multimetode pada data Automatic Weather Station (AWS) di Stasiun BMKG Juanda.
            Platform ini membantu proses quality control data meteorologi secara terstruktur dan efisien.
          </p>
          <button
            onClick={onGoDashboard}
            className="bg-[#2462EA] text-white px-8 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            Buka Dashboard
          </button>
        </div>

        <div className="w-full bg-[#E5F0FF] dark:bg-gray-800/50 rounded-2xl p-10 mb-8 border border-blue-100 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-8">Fitur Dashboard</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">{f.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full mb-12">
          <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2">
            Metodologi Quality Control Multi-Layer
          </h2>
          <p className="text-center text-gray-600 dark:text-gray-400 mb-8">
            Lima lapis pengujian kualitas data AWS
          </p>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {layers.map((m, idx) => (
              <div
                key={idx}
                className={`${m.color} text-white p-5 rounded-xl relative overflow-hidden flex flex-col items-center justify-center text-center shadow-sm min-h-[140px]`}
              >
                <div className="text-5xl font-black absolute opacity-20">{idx + 1}</div>
                <h3 className="text-sm font-bold mb-1 relative z-10">{m.title}</h3>
                <p className="text-xs text-white/90 relative z-10">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default LandingPage;
