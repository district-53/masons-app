import React from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './MapPage.css';
import { Card } from '../../components/ui';

const DEFAULT_CENTER = [20, 0];

function MapPage() {
    return (
        <div className="map-page">
            <h1>Map</h1>
            <Card>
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
                    </MapContainer>
                </div>
            </Card>
        </div>
    );
}

export default MapPage;