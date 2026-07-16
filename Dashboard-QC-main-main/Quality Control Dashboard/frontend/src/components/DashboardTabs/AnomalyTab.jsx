import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { apiUrl } from '../../config/api';

const RULE_LABELS = {
  'Step Change': 'Temporal — Step Change',
  Persistence: 'Temporal — Persistence',
  'Spatial Consistency': 'Spatial Check',
  'Statistical Outlier': 'Statistical — Z-Score',
  IsolationForest: 'ML — Isolation Forest',
  'Internal Consistency': 'Rule-Based — Consistency',
  'Range Check': 'Rule-Based — Range',
  'Dew Point Consistency': 'Rule-Based — Dew Point',
  'Rule-Based': 'Rule-Based Check',
};

const AnomalyTab = ({ startDate, endDate }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        const qs = params.toString();
        const url = apiUrl(`/api/qc-logs${qs ? `?${qs}` : ''}`);
        const res = await axios.get(url);
        setLogs(res.data);
        setPage(1);
      } catch (err) {
        console.error('Failed fetching QC logs', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [startDate, endDate]);

  const pagedLogs = logs.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const totalPages = Math.max(1, Math.ceil(logs.length / itemsPerPage));

  const exportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      const qs = params.toString();
      const url = apiUrl(`/api/qc-logs/export${qs ? `?${qs}` : ''}`);
      const response = await axios.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `qc_logs_${startDate || 'all'}_${endDate || 'all'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (err) {
      console.error('Failed to export logs', err);
      alert('Gagal mengekspor log QC.');
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-gray-500">Memuat anomaly log...</div>;
  }

  if (logs.length === 0) {
    return (
      <div className="p-10 text-center text-gray-500">
        Tidak ada anomali terdeteksi pada periode ini. Data bersih.
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-gray-800 dark:text-white font-semibold mb-1">Halaman Anomaly Log</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {logs.length} entri anomali — detail parameter dan penyebab deteksi QC
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center justify-center rounded-xl bg-[#2462EA] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Export CSV
        </button>
      </div>

      <div className="space-y-4">
        {pagedLogs.map((log, index) => {
          const isError = log.status === 'error';
          return (
            <div
              key={index}
              className="border border-gray-200 dark:border-gray-700 rounded-xl p-5 bg-white dark:bg-gray-800 shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start mb-3">
                <div>
                  <h4 className="font-bold text-gray-800 dark:text-white">{log.date}</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Stasiun: {log.station_id || 'BMKG_JUANDA'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span>Tmax: {log.tmax ?? '-'}</span>
                    <span>Tavg: {log.tavg ?? '-'}</span>
                    <span>Tmin: {log.tmin ?? '-'}</span>
                    <span>RHavg: {log.rhavg ?? '-'}</span>
                    <span>Pressure: {log.pressure ?? '-'}</span>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                    isError
                      ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                      : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {log.status}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left text-gray-700 dark:text-gray-300">
                  <thead className="text-xs uppercase text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/50">
                    <tr>
                      <th className="px-3 py-2">Parameter</th>
                      <th className="px-3 py-2">Metode QC</th>
                      <th className="px-3 py-2">Nilai</th>
                      <th className="px-3 py-2">Keterangan / Penyebab</th>
                    </tr>
                  </thead>
                  <tbody>
                    {log.issues.map((issue, iIdx) => (
                      <tr key={iIdx} className="border-t border-gray-200 dark:border-gray-700">
                        <td className="px-3 py-2 font-medium">{issue.parameter}</td>
                        <td className="px-3 py-2 text-xs">
                          {RULE_LABELS[issue.rule] || issue.rule}
                        </td>
                        <td className="px-3 py-2 text-xs">{issue.nilai}</td>
                        <td className="px-3 py-2 text-xs">{issue.keterangan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button
          onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
          disabled={page === 1}
          className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Sebelumnya
        </button>
        <div className="text-sm text-gray-500">Halaman {page} dari {totalPages}</div>
        <button
          onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
          disabled={page === totalPages}
          className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Selanjutnya
        </button>
      </div>
    </div>
  );
};

export default AnomalyTab;
