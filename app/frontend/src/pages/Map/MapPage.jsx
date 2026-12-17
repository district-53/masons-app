import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapPage.css';
import { Card } from '../../components/ui';

const DEFAULT_CENTER = [20, 0];
const API_URL = 'http://localhost:8000/api/expeditions/';

const TYPE_STYLES = {
    creature: { color: '#d9534f', label: 'Creature' },
    phenomenon: { color: '#38bdf8', label: 'Phenomenon' },
    artifact: { color: '#e6b800', label: 'Artifact' },
    place: { color: '#4caf50', label: 'Place' },
    other: { color: '#9ca3af', label: 'Other' },
};

function getPinIcon(kind) {
    const color = TYPE_STYLES[kind]?.color || '#9ca3af';
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="28" height="42">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z" fill="${color}" stroke="#111" stroke-width="1.2"/>
            <circle cx="12" cy="12" r="4.5" fill="#141414"/>
        </svg>
    `;
    return L.divIcon({
        html: svg,
        className: 'map-pin-icon',
        iconSize: [28, 42],
        iconAnchor: [14, 42],
    });
}

function MapPage() {
    const [expeditions, setExpeditions] = useState([]);
    const [selected, setSelected] = useState(null);
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [dateFilter, setDateFilter] = useState('');

    useEffect(() => {
        fetch(API_URL)
            .then((res) => res.json())
            .then((data) => setExpeditions(Array.isArray(data) ? data : data.results || []))
            .catch((err) => console.error('Map fetch error:', err));
    }, []);

    const types = ['ALL', ...new Set(expeditions.map((e) => e.kind).filter(Boolean))];

    const filtered = expeditions.filter((item) => {
        if (typeFilter !== 'ALL' && item.kind !== typeFilter) return false;
        if (dateFilter && item.starts_at?.slice(0, 10) !== dateFilter) return false;
        return true;
    });

    return (
        <div className="map-page">
            <div className="map-page__header">
                <h1>Map</h1>
                <div className="map-page__filters">
                    <select
                        className="map-filter"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                    >
                        {types.map((t) => (
                            <option key={t} value={t}>
                                {t === 'ALL' ? 'All types' : (TYPE_STYLES[t]?.label || t)}
                            </option>
                        ))}
                    </select>

                    <input
                        type="date"
                        className="map-filter"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                    />
                </div>
            </div>

            <Card>
                <div className="map-page__body">
                    <div className="map-page__container">
                        <MapContainer
                            center={DEFAULT_CENTER}
                            zoom={2}
                            scrollWheelZoom={true}
                            className="map-page__leaflet"
                        >
                            <TileLayer
                                attribution='&copy; OpenStreetMap contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            {filtered.map((item) => (
                                <Marker
                                    key={item.id}
                                    position={[Number(item.latitude), Number(item.longitude)]}
                                    icon={getPinIcon(item.kind)}
                                    eventHandlers={{
                                        click: () => setSelected(item),
                                    }}
                                />
                            ))}
                        </MapContainer>
                    </div>

                    {selected && (
                        <aside className="map-sidebar">
                            <div className="map-sidebar__top">
                                <span
                                    className="map-sidebar__badge"
                                    style={{ borderColor: TYPE_STYLES[selected.kind]?.color || '#9ca3af' }}
                                >
                                    {TYPE_STYLES[selected.kind]?.label || selected.kind}
                                </span>
                                <button
                                    type="button"
                                    className="map-sidebar__close"
                                    onClick={() => setSelected(null)}
                                >
                                    ×
                                </button>
                            </div>
                            <h2 className="map-sidebar__title">{selected.title}</h2>
                            <p className="map-sidebar__desc">{selected.description}</p>
                            <div className="map-sidebar__meta">
                                <div><span>Status:</span> {selected.status}</div>
                                <div><span>Date:</span> {selected.starts_at?.slice(0, 10) || '—'}</div>
                                <div>
                                    <span>Coords:</span> {Number(selected.latitude).toFixed(3)}, {Number(selected.longitude).toFixed(3)}
                                </div>
                            </div>
                        </aside>
                    )}
                </div>
            </Card>
        </div>
    );
}

export default MapPage;
