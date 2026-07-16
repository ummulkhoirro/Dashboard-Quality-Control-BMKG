import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Home, FileText, CheckCircle, AlertTriangle, AlertCircle, Moon, Sun } from 'lucide-react';
import { apiUrl } from '../config/api';

import OverviewTab from '../components/DashboardTabs/OverviewTab';
import ParameterTab from '../components/DashboardTabs/ParameterTab';
import AnomalyTab from '../components/DashboardTabs/AnomalyTab';

const Dashboard = ({ onBack, isDarkMode, toggleDarkMode }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [appliedStartDate, setAppliedStartDate] = useState('');
  const [appliedEndDate, setAppliedEndDate] = useState('');

  const [stats, setStats] = useState({
    total: 0,
    valid: 0,
    validPct: 0,
    suspect: 0,
    suspectPct: 0,
    error: 0,
    errorPct: 0,
  });

  const applyDates = () => {
    if (startDate && !endDate) {
      alert('Tanggal akhir belum diisi. Silakan lengkapi rentang tanggal.');
      return;
    }
    if (!startDate && endDate) {
      alert('Tanggal awal belum diisi. Silakan lengkapi rentang tanggal.');
      return;
    }
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
    setSelectedPreset('');
  };

  const clearDates = () => {
    setStartDate('');
    setEndDate('');
    setAppliedStartDate('');
    setAppliedEndDate('');
    setSelectedPreset('');
  };

  const applyPresetRange = (range) => {
    const today = new Date();
    let start;

    if (range === '7d') {
      start = new Date(today);
      start.setDate(start.getDate() - 6);
    } else if (range === '30d') {
      start = new Date(today);
      start.setDate(start.getDate() - 29);
    } else if (range === 'month') {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (range === 'year') {
      start = new Date(today.getFullYear(), 0, 1);
    } else {
      return;
    }

    const pad = (value) => String(value).padStart(2, '0');
    const startStr = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`;
    const endStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

    setStartDate(startStr);
    setEndDate(endStr);
    setAppliedStartDate(startStr);
    setAppliedEndDate(endStr);
    setSelectedPreset(range);
  };

  useEffect(() => {
    const savedFilters = localStorage.getItem('qcDashboardFilters');
    if (savedFilters) {
      const { startDate: savedStart, endDate: savedEnd } = JSON.parse(savedFilters);
      setStartDate(savedStart || '');
      setEndDate(savedEnd || '');
      setAppliedStartDate(savedStart || '');
      setAppliedEndDate(savedEnd || '');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('qcDashboardFilters', JSON.stringify({ startDate, endDate }));
  }, [startDate, endDate]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const params = new URLSearchParams();
        if (appliedStartDate) params.append('start_date', appliedStartDate);
        if (appliedEndDate) params.append('end_date', appliedEndDate);
        const qs = params.toString();
        const url = apiUrl(`/api/qc-summary${qs ? `?${qs}` : ''}`);
        const res = await axios.get(url);
        setStats(res.data);
      } catch (err) {
        console.error('Error fetching summary stats', err);
      }
    };
    fetchStats();
  }, [appliedStartDate, appliedEndDate]);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'parameter', label: 'Parameter' },
    { id: 'anomaly', label: 'Anomaly Log' },
  ];

  return (
    <div className="flex h-screen bg-[#F5F7F8] dark:bg-gray-900 font-sans transition-colors duration-200">
      <aside className="w-20 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col items-center py-6 shadow-sm z-10 transition-colors">
        <div className="mb-8" />
        <nav className="flex flex-col gap-6">
          <button
            onClick={onBack}
            className="p-3 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-gray-700 rounded-xl transition-colors"
          >
            <Home size={22} />
          </button>
          <button className="p-3 text-white bg-[#2462EA] rounded-xl shadow-sm">
            <FileText size={22} />
          </button>
        </nav>
        <div className="mt-auto">
          <button
            onClick={toggleDarkMode}
            className="p-3 text-gray-500 dark:text-gray-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-gray-700 rounded-xl transition-colors"
          >
            {isDarkMode ? <Sun size={22} /> : <Moon size={22} />}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="px-8 py-6 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 transition-colors">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                Dashboard Overview Quality Control Data AWS
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">
                Pemantauan kualitas data meteorologi — Stasiun Meteorologi Kelas I Juanda Sidoarjo
              </p>

              <div className="flex flex-wrap gap-3 items-end">
                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    className="border border-gray-200 dark:border-gray-600 rounded-md p-1.5 text-sm text-gray-700 dark:text-gray-200 dark:bg-gray-700 outline-none focus:border-blue-500"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Tanggal Akhir</label>
                  <input
                    type="date"
                    className="border border-gray-200 dark:border-gray-600 rounded-md p-1.5 text-sm text-gray-700 dark:text-gray-200 dark:bg-gray-700 outline-none focus:border-blue-500"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <button
                  onClick={applyDates}
                  className="bg-[#2462EA] hover:bg-blue-700 text-white px-4 py-1.5 rounded-md text-sm font-medium transition-colors shadow-sm h-[34px]"
                >
                  Terapkan
                </button>
                {(appliedStartDate || appliedEndDate) && (
                  <button
                    onClick={clearDates}
                    className="text-sm font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 h-[34px]"
                  >
                    Hapus Filter
                  </button>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2 items-center">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Preset:</span>
                {[
                  { value: '7d', label: '7 Hari' },
                  { value: '30d', label: '30 Hari' },
                  { value: 'month', label: 'Bulan Ini' },
                  { value: 'year', label: 'Tahun Ini' },
                ].map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => applyPresetRange(preset.value)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      selectedPreset === preset.value
                        ? 'bg-[#2462EA] text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-gray-700 dark:text-gray-200 hover:bg-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-xl shadow-sm min-w-[130px]">
                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Total Records</span>
                <div className="text-2xl font-bold text-gray-800 dark:text-white mt-1">
                  {stats.total.toLocaleString()}
                </div>
                <span className="text-[10px] text-gray-400 mt-1 block">Data observasi diproses</span>
              </div>

              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-xl shadow-sm min-w-[130px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Valid</span>
                  <CheckCircle size={14} className="text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-emerald-600 mt-1">{stats.validPct}%</div>
                <span className="text-[10px] text-gray-400 mt-1 block">
                  {stats.valid.toLocaleString()} data valid
                </span>
              </div>

              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-xl shadow-sm min-w-[130px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Suspect</span>
                  <AlertTriangle size={14} className="text-amber-500" />
                </div>
                <div className="text-2xl font-bold text-amber-500 mt-1">{stats.suspectPct}%</div>
                <span className="text-[10px] text-gray-400 mt-1 block">
                  {stats.suspect.toLocaleString()} perlu review
                </span>
              </div>

              <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 p-4 rounded-xl shadow-sm min-w-[130px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Error</span>
                  <AlertCircle size={14} className="text-red-500" />
                </div>
                <div className="text-2xl font-bold text-red-500 mt-1">{stats.errorPct}%</div>
                <span className="text-[10px] text-gray-400 mt-1 block">
                  {stats.error.toLocaleString()} severe reject
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="flex space-x-2 border-b border-gray-200 dark:border-gray-700 mb-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-medium text-sm rounded-t-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-gray-800 border-t border-l border-r border-gray-200 dark:border-gray-700 text-[#2462EA] relative top-[1px]'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 min-h-[500px]">
            {activeTab === 'overview' && (
              <OverviewTab startDate={appliedStartDate} endDate={appliedEndDate} />
            )}
            {activeTab === 'parameter' && (
              <ParameterTab startDate={appliedStartDate} endDate={appliedEndDate} />
            )}
            {activeTab === 'anomaly' && (
              <AnomalyTab startDate={appliedStartDate} endDate={appliedEndDate} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
