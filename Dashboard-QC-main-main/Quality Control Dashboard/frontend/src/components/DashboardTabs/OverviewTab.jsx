import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { apiUrl } from '../../config/api';

const OverviewTab = ({ startDate, endDate }) => {
  const [distribution, setDistribution] = useState([]);
  const [trends, setTrends] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        const qs = params.toString();
        const url = apiUrl(`/api/qc-overview${qs ? `?${qs}` : ''}`);
        const res = await axios.get(url);
        setDistribution(res.data.distribution);
        setTrends(res.data.trends);
      } catch (err) {
        console.error('Failed to fetch overview', err);
      }
    };
    fetchData();
  }, [startDate, endDate]);

  const statusColors = { Valid: '#10B981', Suspect: '#F59E0B', Error: '#EF4444' };

  const aggregatedTrends = Object.values(
    trends.reduce((acc, item) => {
      const date = item.date;
      if (!acc[date]) acc[date] = { date, Valid: 0, Suspect: 0, Error: 0 };
      const s = (item.QC_Status || '').toString().toLowerCase();
      const statusKey = s === 'suspect' ? 'Suspect' : s === 'error' ? 'Error' : 'Valid';
      acc[date][statusKey] += 1;
      return acc;
    }, {})
  ).sort((a, b) => a.date.localeCompare(b.date));

  const validCount = distribution.find((item) => item.name === 'Valid')?.value ?? 0;
  const suspectCount = distribution.find((item) => item.name === 'Suspect')?.value ?? 0;
  const errorCount = distribution.find((item) => item.name === 'Error')?.value ?? 0;

  const periodLabel =
    startDate && endDate
      ? `${startDate} s/d ${endDate}`
      : startDate
        ? `Sejak ${startDate}`
        : endDate
          ? `Hingga ${endDate}`
          : 'Seluruh Data (1.823 observasi)';

  return (
    <div className="p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400">Total Observasi</p>
          <p className="mt-3 text-3xl font-semibold text-gray-900 dark:text-white">{validCount + suspectCount + errorCount}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Data AWS Juanda yang diproses</p>
        </div>
        <div className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400">Valid</p>
          <p className="mt-3 text-3xl font-semibold text-emerald-600">{validCount}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Data valid sesuai QC</p>
        </div>
        <div className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400">Suspect</p>
          <p className="mt-3 text-3xl font-semibold text-amber-500">{suspectCount}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Data butuh review</p>
        </div>
        <div className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400">Error</p>
          <p className="mt-3 text-3xl font-semibold text-red-500">{errorCount}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Data butuh reject</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-gray-100 dark:border-gray-700 p-6 rounded-xl bg-gray-50/50 dark:bg-gray-800">
          <h3 className="text-gray-800 dark:text-white font-semibold mb-1">Distribusi Status QC</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
            Persentase data valid, suspect, dan error
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                >
                  {distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={statusColors[entry.name] || '#94A3B8'} />
                  ))}
                </Pie>
                <RechartsTooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border border-gray-100 dark:border-gray-700 p-6 rounded-xl bg-gray-50/50 dark:bg-gray-800 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-gray-800 dark:text-white font-semibold">Trend Status QC</h3>
            <div className="px-3 py-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md text-[11px]">
              <span className="font-bold text-gray-700 dark:text-gray-200">Periode: </span>
              <span className="text-gray-600 dark:text-gray-300">{periodLabel}</span>
            </div>
          </div>
          <div className="h-[280px] w-full">
            {aggregatedTrends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={aggregatedTrends} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6B7280' }} tickMargin={8} />
                  <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} />
                  <RechartsTooltip />
                  <Legend verticalAlign="top" height={36} />
                  <Bar dataKey="Valid" stackId="a" fill={statusColors.Valid} name="Valid" />
                  <Bar dataKey="Suspect" stackId="a" fill={statusColors.Suspect} name="Suspect" />
                  <Bar dataKey="Error" stackId="a" fill={statusColors.Error} name="Error" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">
                Tidak ada data tren untuk periode ini.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewTab;
