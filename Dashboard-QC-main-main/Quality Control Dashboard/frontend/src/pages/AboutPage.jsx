import React from 'react';
import { Activity } from 'lucide-react';

const AboutPage = () => {
    return (
        <div className="p-6 h-full flex items-center justify-center bg-brand-light dark:bg-slate-900 overflow-y-auto">
            <div className="max-w-3xl bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                        <Activity className="text-blue-600 dark:text-blue-400" size={32} />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Tentang Dashboard</h1>
                </div>

                <div className="space-y-6 text-gray-600 dark:text-gray-300 leading-relaxed text-justify">
                    <p>
                        <strong className="text-blue-600 dark:text-blue-400">Dashboard Data Meteorologi</strong> 
                        dikembangkan sebagai media visualisasi data observasi cuaca yang digunakan 
                        dalam kegiatan Praktik Kerja Lapangan (PKL). Website ini bertujuan untuk 
                        menampilkan data meteorologi harian dalam bentuk yang lebih informatif, 
                        interaktif, dan mudah dipahami.
                    </p>

                    <p>
                        Data yang ditampilkan pada dashboard ini bersumber dari dataset observasi 
                        meteorologi yang mencakup beberapa parameter utama seperti suhu udara, 
                        kelembapan relatif, curah hujan, kecepatan angin, serta lama penyinaran 
                        matahari. Informasi tersebut diolah dan divisualisasikan dalam bentuk grafik 
                        dan indikator statistik sehingga memudahkan proses analisis dan interpretasi data.
                    </p>

                    <p>
                        Pengembangan dashboard ini merupakan bagian dari kegiatan PKL mahasiswa 
                        sebagai upaya untuk meningkatkan pemanfaatan teknologi dalam pengolahan 
                        dan penyajian data meteorologi. Dengan adanya dashboard ini diharapkan 
                        pengguna dapat memahami pola dan kondisi cuaca secara lebih cepat, 
                        sistematis, dan berbasis data.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AboutPage;