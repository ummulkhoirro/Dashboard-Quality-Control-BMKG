import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Legend, BarChart, Bar, ReferenceLine
} from 'recharts';
import { apiUrl } from '../../config/api';

const ParameterTab = ({ startDate, endDate }) => {
  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        const qs = params.toString();
        const url = apiUrl(`/api/qc-chart-data${qs ? `?${qs}` : ''}`);
        const res = await axios.get(url);
        const numericKeys = [
          'tmax', 'tavg', 'tmin', 'rh07', 'rh13', 'rh18', 'rhavg',
          'sunshine_duration', 'wind_avg', 'wind_max', 'pressure', 'rainfall',
        ];
        const clean = (res.data || []).map((row) => {
          const copy = { ...row };
          numericKeys.forEach((k) => {
            if (copy[k] !== undefined && copy[k] !== null && copy[k] !== '') {
              const n = Number(copy[k]);
              copy[k] = Number.isNaN(n) ? copy[k] : n;
            }
          });
          return copy;
        });
        setData(clean);
      } catch (err) {
        console.error('Failed to fetch parameter data', err);
      }
    };
    fetchData();
  }, [startDate, endDate]);

  return (
    <div className="p-6 space-y-8">
      <div className="border border-gray-100 dark:border-gray-700 p-6 rounded-xl bg-gray-50/50 dark:bg-gray-800">
        <h3 className="text-gray-800 dark:text-white font-semibold mb-1">Visualisasi Suhu Udara</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
          Tmax, Tavg, Tmin (°C) — parameter suhu harian AWS Juanda
        </p>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickMargin={10} minTickGap={30} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 10 }} stroke="#9CA3AF" domain={['dataMin - 2', 'dataMax + 2']} />
              <RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '12px', border: 'none' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line type="monotone" dataKey="tmax" stroke="#EF4444" strokeWidth={2} dot={false} name="Tmax (°C)" />
              <Line type="monotone" dataKey="tavg" stroke="#10B981" strokeWidth={2} dot={false} name="Tavg (°C)" />
              <Line type="monotone" dataKey="tmin" stroke="#3B82F6" strokeWidth={2} dot={false} name="Tmin (°C)" />
              <ReferenceLine y={-40} stroke="#9CA3AF" strokeDasharray="3 3" />
              <ReferenceLine y={60} stroke="#9CA3AF" strokeDasharray="3 3" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border border-gray-100 dark:border-gray-700 p-6 rounded-xl bg-gray-50/50 dark:bg-gray-800">
        <h3 className="text-gray-800 dark:text-white font-semibold mb-1">Kelembapan & Radiasi Matahari</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
          RHavg (%) dan Sunshine Duration (jam)
        </p>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickMargin={10} minTickGap={30} stroke="#9CA3AF" />
              <YAxis yAxisId="left" tick={{ fontSize: 10 }} stroke="#9CA3AF" domain={[0, 100]} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
              <RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '12px', border: 'none' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line yAxisId="left" type="monotone" dataKey="rhavg" stroke="#8B5CF6" strokeWidth={2} dot={false} name="RHavg (%)" />
              <Line yAxisId="right" type="monotone" dataKey="sunshine_duration" stroke="#F59E0B" strokeWidth={2} dot={false} name="Sunshine (jam)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border border-gray-100 dark:border-gray-700 p-6 rounded-xl bg-gray-50/50 dark:bg-gray-800">
        <h3 className="text-gray-800 dark:text-white font-semibold mb-1">Curah Hujan & Kecepatan Angin</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
          Rainfall (mm) dan Wind Avg (knot)
        </p>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickMargin={10} minTickGap={30} stroke="#9CA3AF" />
              <YAxis yAxisId="left" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
              <RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '12px', border: 'none' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Bar yAxisId="left" dataKey="rainfall" fill="#3B82F6" name="Rainfall (mm)" radius={[2, 2, 0, 0]} />
              <Bar yAxisId="right" dataKey="wind_avg" fill="#A78BFA" name="Wind Avg (knot)" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border border-gray-100 dark:border-gray-700 p-6 rounded-xl bg-gray-50/50 dark:bg-gray-800">
        <h3 className="text-gray-800 dark:text-white font-semibold mb-1">Tekanan Udara & Kecepatan Angin Maksimum</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
          Pressure (hPa) dan Wind Max (knot)
        </p>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickMargin={10} minTickGap={30} stroke="#9CA3AF" />
              <YAxis yAxisId="left" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
              <RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '12px', border: 'none' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Line yAxisId="left" type="monotone" dataKey="pressure" stroke="#0EA5E9" strokeWidth={2} dot={false} name="Pressure (hPa)" />
              <Line yAxisId="right" type="monotone" dataKey="wind_max" stroke="#F97316" strokeWidth={2} dot={false} name="Wind Max (knot)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ParameterTab;
