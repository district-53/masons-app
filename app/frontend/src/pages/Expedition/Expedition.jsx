import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getExpedition } from '../../service/api.js';
import Loader from '../../components/Loader/Loader.jsx';
import { Alert, Card } from '../../components/ui';
import './Expedition.css';
import { getPinIcon, TYPE_STYLES } from '../../config/mapConfig.js';
import { formatDate } from '../../utils/formatters.js';
import {Button} from "../../components/ui/index.js";
import { joinExpedition, leaveExpedition } from "../../service/api.js";

function Expedition() {
    const { id } = useParams();
    const [expedition, setExpedition] = useState(null);
    const [joined, setJoined] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        getExpedition(id)
            .then((data) => {
                const item = Array.isArray(data) ? data[0] : data;
                if (!item) {
                    setError('Expedition not found.');
                    return;
                }
                setExpedition(item);
                setJoined(item.joined)
            })
            .catch(() => {
                setError('Failed to load expedition. Please try again later.');
            })
            .finally(() => {
                setLoading(false);
            });
    }, [id]);

    if (loading) {
        return (
            <section className="expedition-page">
                <Loader msg="Loading expedition..." />
            </section>
        );
    }

    if (error) {
        return (
            <section className="expedition-page">
                <Link to="/map" className="expedition-back">← Back to map</Link>
                <Alert msg={error} type="warning" />
            </section>
        );
    }

    async function handleJoinExpedition(expeditionId) {
        joinExpedition(expeditionId)
            .then(() => {
                setJoined(true);
            })
            .catch((error) => {
                setError('Error: ' + error.message);
            });
    }

    async function handleLeaveExpedition(expeditionId) {
        leaveExpedition(expeditionId)
            .then(() => {
                setJoined(false);
            })
            .catch((error) => {
                setError('Error: ' + error.message);
            });
    }

    const statusKey = (expedition.status || 'open').toLowerCase();
    const typeStyle = TYPE_STYLES[expedition.kind] || TYPE_STYLES.other;
    const hasCoords = expedition.latitude != null && expedition.longitude != null;
    const lat = hasCoords ? Number(expedition.latitude) : 0;
    const lng = hasCoords ? Number(expedition.longitude) : 0;

    return (
        <section className="expedition-page">
            <div className="expedition-topbar">
                <Link to="/map" className="expedition-back">← Back to map</Link>
            </div>

            <Card>
                <div className="expedition-hero">
                    <div className="expedition-hero__content">
                        <div className="expedition-hero__badges">
                            <span
                                className="expedition-kind"
                                style={{ borderColor: typeStyle.color, color: typeStyle.color }}
                            >
                                {typeStyle.label}
                            </span>
                            <span className={`expedition-status expedition-status--${statusKey}`}>
                                {expedition.status || 'open'}
                            </span>
                        </div>

                        <h1 className="expedition-title">{expedition.title}</h1>
                        <p className="expedition-description">
                            {expedition.description || 'No description provided.'}
                        </p>
                    </div>
                    {joined ? (
                        <Button variant="secondary" className="expedition-join-button" onClick={() => handleLeaveExpedition(expedition.id)}>
                            Leave
                        </Button>
                    ) : (
                        <Button variant="primary" className="expedition-join-button" onClick={() => handleJoinExpedition(expedition.id)}>
                            Join Expedition
                        </Button>
                    )}
                </div>
            </Card>

            <div className="expedition-layout">
                <div className="expedition-details-grid">
                    <Card>
                        <div className="expedition-detail">
                            <span className="expedition-detail__label">Start Date</span>
                            <span className="expedition-detail__value">
                                {formatDate(expedition.starts_at)}
                            </span>
                        </div>
                    </Card>

                    <Card>
                        <div className="expedition-detail">
                            <span className="expedition-detail__label">End Date</span>
                            <span className="expedition-detail__value">
                                {formatDate(expedition.ends_at)}
                            </span>
                        </div>
                    </Card>

                    <Card>
                        <div className="expedition-detail">
                            <span className="expedition-detail__label">Max Members</span>
                            <span className="expedition-detail__value expedition-detail__mono">
                                {expedition.max_members ?? '—'}
                            </span>
                        </div>
                    </Card>

                    <Card>
                        <div className="expedition-detail">
                            <span className="expedition-detail__label">Coordinates</span>
                            <span className="expedition-detail__value expedition-detail__mono">
                                {hasCoords ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : '—'}
                            </span>
                        </div>
                    </Card>
                </div>

                {hasCoords && (
                    <Card>
                        <div className="expedition-map-card">
                            <div className="expedition-map-card__header">
                                <span>Location</span>
                                <span className="expedition-map-card__coords">
                                    {lat.toFixed(3)}, {lng.toFixed(3)}
                                </span>
                            </div>
                            <div className="expedition-map-card__frame">
                                <MapContainer
                                    center={[lat, lng]}
                                    zoom={5}
                                    scrollWheelZoom={false}
                                    className="expedition-map"
                                >
                                    <TileLayer
                                        attribution='&copy; OpenStreetMap contributors'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                    <Marker
                                        position={[lat, lng]}
                                        icon={getPinIcon(expedition.kind, 'expedition-map-pin')}
                                    />
                                </MapContainer>
                            </div>
                        </div>
                    </Card>
                )}
            </div>
        </section>
    );
}

export default Expedition;
