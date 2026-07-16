import React from 'react';
import { Scatter } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    LinearScale,
    PointElement,
    LineElement,
    Tooltip,
    Legend,
} from 'chart.js';

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend);

const WeatherConditionMatrix = ({ records }) => {

    const dataPoints = records.map(v => {

        const rainfall = Number(v.rainfall || 0);      // Curah hujan
        const humidity = Number(v.rhavg || 0);         // Kelembapan

        let color = '#10B981';
        let riskStatus = 'Normal';

        if (v.status === 'error' || rainfall >= 50) {
            color = '#EF4444';
            riskStatus = 'Heavy Rain / Error';
        } else if (v.status === 'suspect') {
            color = '#F59E0B';
            riskStatus = 'Suspect';
        } else if (rainfall > 0) {
            color = '#F59E0B';
            riskStatus = 'Rain';
        }

        return {
            x: rainfall,
            y: humidity,
            name: v.date,
            riskStatus: riskStatus,
            backgroundColor: color
        };
    });

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            x: {
                title: { display: true, text: 'Rainfall (mm)' },
                beginAtZero: true
            },
            y: {
                title: { display: true, text: 'Humidity (%)' },
                beginAtZero: true,
                max: 100
            }
        },
        plugins: {
            tooltip: {
                callbacks: {
                    label: (context) => {
                        const pt = context.raw;
                        return `${pt.name}: ${pt.riskStatus} (Rain: ${pt.x} mm, RH: ${pt.y}%)`;
                    }
                }
            },
            legend: {
                display: false
            }
        }
    };

    const data = {
        datasets: [
            {
                label: 'Weather Observations',
                data: dataPoints,
                backgroundColor: dataPoints.map(d => d.backgroundColor),
                pointRadius: 6,
                pointHoverRadius: 8
            },
        ],
    };

    return (
        <div className="h-full w-full bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                Weather Condition Matrix
                <span className="text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                    Scatter Plot
                </span>
            </h3>

            <div className="h-64 md:h-80">
                <Scatter options={options} data={data} />
            </div>
        </div>
    );
};

export default WeatherConditionMatrix;