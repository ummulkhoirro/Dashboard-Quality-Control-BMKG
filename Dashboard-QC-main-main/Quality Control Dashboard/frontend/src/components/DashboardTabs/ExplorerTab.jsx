import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import ObservationMap from '../ObservationMap';
import WeatherConditionMatrix from '../WeatherConditionMatrix';import { apiUrl } from '../../config/api';
const ExplorerTab = ({ startDate, endDate, status, parameter }) => {
  const [mapData, setMapData] = useState([]);
  const [ruleSummary, setRuleSummary] = useState({ total_issues: 0, rule_counts: {}, top_issues: [] });
  const [loading, setLoading] = useState(true);

  const validCount = mapData.filter((row) => row.status === 'valid').length;
  const suspectCount = mapData.filter((row) => row.status === 'suspect').length;
  const errorCount = mapData.filter((row) => row.status === 'error').length;

  const mlScores = mapData
    .map((row) => row.ml_score)
    .filter((score) => score !== null && score !== undefined);

  const mlBuckets = [
    { name: '< -0.8', count: 0 },
    { name: '-0.8 to -0.4', count: 0 },
    { name: '-0.4 to 0', count: 0 }
  ];

  mlScores.forEach((score) => {
    if (score < -0.8) mlBuckets[0].count += 1;
    else if (score < -0.4) mlBuckets[1].count += 1;
    else mlBuckets[2].count += 1;
  });

  const rulePieData = Object.entries(ruleSummary.rule_counts)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({ name, value }));

  const summaryExport = () => {
    const csvRows = [
      ['Metric', 'Value'],
      ['Total Observations', mapData.length],
      ['Valid', validCount],
      ['Suspect', suspectCount],
      ['Error', errorCount],
      ['Total Issues', ruleSummary.total_issues]
    ];

    rulePieData.forEach((item) => csvRows.push([item.name, item.value]));

    const csvContent = csvRows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `qc_summary_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const fetchExplorerData = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        if (status && status !== 'all') params.append('status', status);
        if (parameter && parameter !== 'all') params.append('issue_parameter', parameter);

        const paramString = params.toString() ? `?${params.toString()}` : '';
        const mapUrl = apiUrl(`/api/qc-map-data${paramString}`);
        const ruleUrl = apiUrl(`/api/qc-rule-summary${paramString}`);

        const [mapRes, ruleRes] = await Promise.all([
          axios.get(mapUrl),
          axios.get(ruleUrl)
        ]);

        setMapData(mapRes.data);
        setRuleSummary(ruleRes.data);
      } catch (err) {
        console.error('Failed to fetch explorer data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchExplorerData();
  }, [startDate, endDate, status, parameter]);

  if (loading) {
    return <div className="p-10 text-center text-gray-500 dark:text-gray-400">Loading explorer data...</div>;
  }

  return (
    <div className="p-6 space-y-8">
      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm transition-colors">
          <span className="text-xs text-gray-500 dark:text-gray-400">Total Observations</span>
          <div className="text-3xl font-semibold text-gray-900 dark:text-white mt-3">{mapData.length}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm transition-colors">
          <span className="text-xs text-gray-500 dark:text-gray-400">Valid</span>
          <div className="text-3xl font-semibold text-emerald-600 dark:text-emerald-400 mt-3">{validCount}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm transition-colors">
          <span className="text-xs text-gray-500 dark:text-gray-400">Suspect</span>
          <div className="text-3xl font-semibold text-amber-500 dark:text-amber-400 mt-3">{suspectCount}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm transition-colors">
          <span className="text-xs text-gray-500 dark:text-gray-400">Errors</span>
          <div className="text-3xl font-semibold text-red-600 dark:text-red-400 mt-3">{errorCount}</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="border border-gray-100 dark:border-gray-700 rounded-2xl overflow-hidden bg-gray-50 dark:bg-gray-900 shadow-sm">
          <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Observasi Peta</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Lokasi stasiun dan ringkasan QC per tanggal.</p>
          </div>
          <div className="h-[420px]">
            <ObservationMap records={mapData} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="border border-gray-100 dark:border-gray-700 rounded-2xl p-6 bg-white dark:bg-gray-800 shadow-sm transition-colors">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Rule QC Summary</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Penyebab issue utama dari rule-based, statistik, dan ML.</p>
              </div>
              <button
                onClick={summaryExport}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
              >
                Export Summary
              </button>
            </div>

            <div className="mt-5 grid gap-3">
              {Object.entries(ruleSummary.rule_counts).map(([label, count]) => (
                <div key={label} className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-900 p-3">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{label}</p>
                  </div>
                  <span className="text-lg font-semibold text-gray-900 dark:text-white">{count}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4">
              <h4 className="font-semibold text-gray-800 dark:text-gray-100">Top 5 issue parameters</h4>
              <ul className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                {ruleSummary.top_issues.length > 0 ? (
                  ruleSummary.top_issues.map((issue) => (
                    <li key={issue.parameter} className="flex justify-between">
                      <span>{issue.parameter}</span>
                      <strong>{issue.count}</strong>
                    </li>
                  ))
                ) : (
                  <li>Tidak ada issue yang terdeteksi.</li>
                )}
              </ul>
            </div>

            <div className="mt-6 h-[240px] rounded-2xl bg-slate-50 dark:bg-slate-900 p-4">
              <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-3">Rule Distribution</h4>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={rulePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    innerRadius={32}
                    paddingAngle={4}
                  >
                    {rulePieData.map((entry, index) => (
                      <Cell key={`rule-${index}`} fill={[ '#6366F1', '#10B981', '#F59E0B', '#EF4444', '#0EA5E9', '#F43F5E', '#8B5CF6' ][index % 7]} />
                    ))}
                  </Pie>
                  <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: 11, color: '#9CA3AF' }} />
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-6">
            <div className="border border-gray-100 dark:border-gray-700 rounded-2xl p-6 bg-white dark:bg-gray-800 shadow-sm transition-colors">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">ML Score Distribution</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Distribusi skor anomaly IsolationForest.</p>
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">Threshold: score &lt; -0.4 dianggap anomali</span>
              </div>

              <div className="h-[220px] mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mlBuckets} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <RechartsTooltip />
                    <Bar dataKey="count" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="border border-gray-100 dark:border-gray-700 rounded-2xl p-6 bg-white dark:bg-gray-800 shadow-sm transition-colors">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Documentation QC Rules</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Ringkasan rule yang digunakan dalam evaluasi kualitas data.</p>
              <div className="mt-4 space-y-3 text-sm text-gray-600 dark:text-gray-300">
                <div>
                  <strong className="text-gray-800 dark:text-white">tmin rule</strong>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Validasi kisaran suhu minimum dan konsistensi Tmax &gt; Tavg &gt; Tmin.</p>
                </div>
                <div>
                  <strong className="text-gray-800 dark:text-white">wind_max rule</strong>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Validasi kecepatan angin maksimum terhadap rata-rata dan batas wajar.</p>
                </div>
                <div>
                  <strong className="text-gray-800 dark:text-white">Dew Point Consistency</strong>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Dew point dihitung dari tavg dan rhavg untuk memeriksa konsistensi fisik.</p>
                </div>
                <div>
                  <strong className="text-gray-800 dark:text-white">Z-score</strong>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Analisis statistik outlier dengan batas 3 standar deviasi.</p>
                </div>
                <div>
                  <strong className="text-gray-800 dark:text-white">IsolationForest</strong>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Deteksi anomali multivariat berdasarkan kombinasi fitur meteorologi.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExplorerTab;
