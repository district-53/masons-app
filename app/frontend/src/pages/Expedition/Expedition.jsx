import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getExpedition } from '../../service/api.js';
import Loader from '../../components/Loader/Loader.jsx';
import { Alert, Card } from '../../components/ui';
import './Expedition.css';
import { getPinIcon, TYPE_STYLES } from '../../config/mapConfig.js';
import { formatDate } from '../../utils/formatters.js';
import Rewards from './Rewards.jsx';
import { Button, Input } from "../../components/ui/index.js";
import { joinExpedition, leaveExpedition, pickCard, getMe, cancelExpedition, deleteExpedition, commentOnExpedition } from "../../service/api.js";

function Expedition() {
    document.title = "Expedition | Masons App";
    const { id } = useParams();
    const navigate = useNavigate();
    const [expedition, setExpedition] = useState(null);
    const [currentUserId, setCurrentUserId] = useState(null);
    const [joined, setJoined] = useState(false);

    const [investment, setInvestment] = useState(10);
    const [actionError, setActionError] = useState(null);

    const [commentText, setCommentText] = useState('');
    const [commentError, setCommentError] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        setLoading(true);
        setError(null);

        Promise.all([getExpedition(id), getMe()])
            .then(([data, me]) => {
                const item = Array.isArray(data) ? data[0] : data;
                if (!item) {
                    setError('Expedition not found.');
                    return;
                }
                setExpedition(item);
                setJoined(item.joined);
                setCurrentUserId(me.id);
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

    // does the action, then loads the expedition again to show the new state
    async function runAction(action) {
        setActionError(null);
        try {
            await action();
            const data = await getExpedition(id);
            setExpedition(data);
            setJoined(data.joined);
        } catch (err) {
            setActionError(err.message);
        }
    }

    async function handleDeleteExpedition(expeditionId) {
        if (!window.confirm('Are you sure you want to delete this expedition?')) return;
        deleteExpedition(expeditionId)
            .then(() => {
                void navigate('/map');
            })
            .catch((err) => setError('Error: ' + err.message));
    }

    async function handleAddComment(e) {
        e.preventDefault();
        const text = commentText.trim();
        if (!text) return;

        setCommentError(null);
        commentOnExpedition(expedition.id, text)
            .then((newComment) => {
                setExpedition((prev) => ({
                    ...prev,
                    comments: [...(prev.comments || []), newComment],
                }));
                setCommentText('');
            })
            .catch((err) => setCommentError('Error: ' + err.message));
    }

    const statusKey = (expedition.status || 'open').toLowerCase();
    const isLeader = currentUserId != null && expedition.leader === currentUserId;
    const isActive = statusKey === 'open' || statusKey === 'full';
    const hasStarted = new Date(expedition.starts_at) <= new Date();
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
                        {expedition.photo && (
                            <img
                                src={expedition.photo}
                                alt={expedition.title}
                                style={{ width: '100%', maxWidth: '480px', maxHeight: '300px', objectFit: 'cover', borderRadius: '8px', marginTop: '12px' }}
                            />
                        )}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                        {isLeader ? (
                            <>
                                {isActive && (
                                    <Button
                                        variant="secondary"
                                        onClick={() => runAction(() => cancelExpedition(id))}
                                    >
                                        Cancel
                                    </Button>
                                )}
                                <Button
                                    variant="secondary"
                                    onClick={() => handleDeleteExpedition(expedition.id)}
                                >
                                    Delete
                                </Button>
                            </>
                        ) : joined ? (
                            <Button
                                variant="secondary"
                                className="expedition-join-button"
                                disabled={!isActive || hasStarted}
                                onClick={() => runAction(() => leaveExpedition(id))}
                            >
                                Leave
                            </Button>
                        ) : (
                            <div className="expedition-join">
                                <Input
                                    id="investment"
                                    type="number"
                                    min="10"
                                    label="Investment, coins"
                                    value={investment}
                                    onChange={(e) => setInvestment(e.target.value)}
                                />
                                <Button
                                    variant="primary"
                                    className="expedition-join-button"
                                    disabled={statusKey !== 'open' || hasStarted}
                                    onClick={() => runAction(() => joinExpedition(id, investment))}
                                >
                                    Join Expedition
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </Card>

            {actionError && <Alert msg={actionError} type="warning" />}

            <Rewards
                expedition={expedition}
                currentUserId={currentUserId}
                onPick={(rewardCardId) => runAction(() => pickCard(id, rewardCardId))}
            />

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
                            <span className="expedition-detail__label">Members</span>
                            <span className="expedition-detail__value expedition-detail__mono">
                                {expedition.participants_count ?? 0} / {expedition.max_members ?? '∞'}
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

            <Card title={`Comments (${expedition.comments?.length ?? 0})`}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(expedition.comments || []).length === 0 ? (
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px' }}>
                            No comments yet.
                        </p>
                    ) : (
                        (expedition.comments || []).map((c) => (
                            <div
                                key={c.id}
                                style={{
                                    padding: '10px 12px',
                                    backgroundColor: 'var(--bg-elevated)',
                                    border: '1px solid var(--border-subtle)',
                                    borderRadius: 'var(--radius-sm)',
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-graphite)', marginBottom: '4px' }}>
                                    <span style={{ color: 'var(--accent-brass)' }}>{c.author_username}</span>
                                    <span>{formatDate(c.created_at)}</span>
                                </div>
                                <div style={{ fontSize: '14px', color: 'var(--text-parchment)' }}>
                                    {c.text}
                                </div>
                            </div>
                        ))
                    )}

                    <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                        <input
                            type="text"
                            placeholder="Write a comment..."
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            maxLength={500}
                            className="ui-field__input"
                            style={{ flex: 1 }}
                        />
                        <Button type="submit" variant="primary" disabled={!commentText.trim()}>
                            Post
                        </Button>
                    </form>

                    {commentError && <Alert msg={commentError} type="warning" />}
                </div>
            </Card>
        </section>
    );
}

export default Expedition;
