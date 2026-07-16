import React, { useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const Legend = () => (
    <div className="absolute bottom-4 left-4 z-[9999] bg-white p-3 rounded-lg shadow-lg border border-gray-200 text-xs text-gray-700">
        <h4 className="font-bold mb-2">Rainfall Radar</h4>
        <div className="flex items-center gap-2 mb-1">
            <span className="w-3 h-3 rounded-full bg-red-500 opacity-80"></span>
            Heavy Rain (CH ≥ 50 mm)
        </div>
        <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500 opacity-80"></span>
            Normal Rain
        </div>
    </div>
);

const SetBounds = ({ locations }) => {
    const map = useMap();

    useMemo(() => {
        if (locations.length > 0) {
            const bounds = locations.map(l => [l.latitude, l.longitude]);
            map.fitBounds(bounds, { padding: [50, 50] });
        }
    }, [map, locations]);

    return null;
};

const ObservationMap = ({ records }) => {

    // lokasi stasiun PKL / titik observasi default
    const stationLocation = [-7.3798, 112.7870]; 

    const points = records.map((r, index) => {
        const rainfall = Number(r.rainfall || 0);
        const status = r.status || (rainfall >= 50 ? 'High Rainfall' : 'Normal');
        const color = status === 'error' ? '#DC2626' : status === 'suspect' ? '#F59E0B' : (rainfall >= 50 ? '#EF4444' : '#10B981');

        return {
            id: index,
            latitude: stationLocation[0],
            longitude: stationLocation[1],
            date: r.date,
            rainfall: rainfall,
            status: status,
            color,
            wind_avg: r.wind_avg,
            wind_max: r.wind_max,
            pressure: r.pressure
        };
    });

    const defaultCenter = stationLocation;

    return (
        <div className="relative h-full w-full rounded-2xl overflow-hidden shadow-inner border border-gray-200">

            <MapContainer
                center={defaultCenter}
                zoom={8}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={true}
            >

                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; OpenStreetMap contributors'
                />

                {points.map(p => (
                    <CircleMarker
                        key={p.id}
                        center={[p.latitude, p.longitude]}
                        radius={8}
                        pathOptions={{
                            color: p.color,
                            fillColor: p.color,
                            fillOpacity: 0.7,
                            weight: 2
                        }}
                    >
                        <Popup>
                            <div className="text-sm">
                                <strong className="block text-gray-800 text-base mb-1">
                                    {p.date}
                                </strong>

                                <div className={`text-xs font-bold px-2 py-1 rounded w-fit mb-2 ${
                                    p.status === 'error'
                                        ? 'bg-red-100 text-red-700'
                                        : p.status === 'suspect'
                                        ? 'bg-amber-100 text-amber-700'
                                        : 'bg-green-100 text-green-700'
                                }`}>
                                    {p.status.toUpperCase()}
                                </div>

                                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-gray-600">
                                    <span>Rainfall:</span>
                                    <span className="font-mono text-gray-800">{p.rainfall} mm</span>
                                    <span>Wind Avg:</span>
                                    <span className="font-mono text-gray-800">{p.wind_avg ?? '-'} knots</span>
                                    <span>Wind Max:</span>
                                    <span className="font-mono text-gray-800">{p.wind_max ?? '-'} knots</span>
                                    <span>Pressure:</span>
                                    <span className="font-mono text-gray-800">{p.pressure ?? '-'} hPa</span>
                                </div>
                            </div>
                        </Popup>
                    </CircleMarker>
                ))}

                <SetBounds locations={points} />

            </MapContainer>

            <Legend />

        </div>
    );
};

export default ObservationMap;