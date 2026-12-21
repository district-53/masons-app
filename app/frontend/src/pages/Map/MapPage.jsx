import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapPage.css';
import { Card, Alert } from '../../components/ui';
import { getExpeditions, createExpedition } from "../../service/api.js";
import Loader from "../../components/Loader/Loader.jsx";
import {Button, Input, Modal} from "../../components/ui/index.js";
import {NavLink} from "react-router-dom";
import { CUSTOM_PIN_ICON, getPinIcon, TYPE_STYLES } from '../../config/mapConfig.js';

const DEFAULT_CENTER = [20, 0];

function MapClickHandler({ onSelect }) {
    useMapEvents({
        click(e) {
            onSelect(e.latlng);
        },
    });
    return null;
}

function CustomPinMarker({ position, onCreate, onRemove }) {
    const markerRef = useRef(null);

    useEffect(() => {
        if (markerRef.current) {
            markerRef.current.openPopup();
        }
    }, [position]);

    return (
        <Marker ref={markerRef} position={position} icon={CUSTOM_PIN_ICON}>
            <Popup className="map-create-popup">
                <div className="map-popup">
                    <div className="map-popup__coords">
                        {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
                    </div>
                    <div className="map-popup__actions">
                        <button
                            type="button"
                            className="map-popup__btn map-popup__btn--primary"
                            onClick={(e) => {
                                e.stopPropagation();
                                L.DomEvent.stopPropagation(e);
                                onCreate(position);
                            }}
                        >
                            Create expedition
                        </button>
                        <button
                            type="button"
                            className="map-popup__btn map-popup__btn--ghost"
                            onClick={(e) => {
                                e.stopPropagation();
                                L.DomEvent.stopPropagation(e);
                                onRemove();
                            }}
                        >
                            Remove pin
                        </button>
                    </div>
                </div>
            </Popup>
        </Marker>
    );
}

function MapPage() {
    const [expeditions, setExpeditions] = useState([]);

    const [selected, setSelected] = useState(null);
    const [customPin, setCustomPin] = useState(null);

    const [typeFilter, setTypeFilter] = useState('ALL');
    const [dateFilter, setDateFilter] = useState('');

    const [showModal, setShowModal] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [expeditionTitle, setExpeditionTitle] = useState('');
    const [expeditionDescription, setExpeditionDescription] = useState('');
    const [expeditionKind, setExpeditionKind] = useState('other');
    const [expeditionStartDate, setExpeditionStartDate] = useState('');
    const [expeditionEndDate, setExpeditionEndDate] = useState('');
    const [expeditionParticipants, setExpeditionParticipants] = useState(0);

    const [formError, setFormError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    useEffect(() => {
        getExpeditions()
            .then((data) => {
                setExpeditions(Array.isArray(data) ? data : data?.results || []);
            })
            .catch(() => {
                setError("Failed to load expeditions. Please try again later.");
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    if (loading) {
        return (
            <Loader msg={"Loading expeditions..."}/>
        );
    }

    if (error) {
        return (
            <Alert msg={error} type="warning" />
        );
    }

    async function handleCreateExpedition(event) {
        event.preventDefault();
        setFormError('');
        setSuccessMessage(null);
        const errors = [];

        if (!expeditionTitle) {
            errors.push("Title is required.");
        } else if (expeditionTitle.length > 40) {
            errors.push("Title is too long.");
        } else if (expeditionTitle.length < 3) {
            errors.push("Title is too short.");
        }

        if (!expeditionDescription) {
            errors.push("Description is required.");
        } else if (expeditionDescription.length > 200) {
            errors.push("Description is too long.");
        } else if (expeditionDescription.length < 3) {
            errors.push("Description is too short.");
        }

        if(!expeditionStartDate) {
            errors.push("Start date is required.");
        } else if (expeditionStartDate < new Date().toISOString().slice(0, 10)) {
            errors.push("Start date cannot be in the past.");
        }

        if(!expeditionEndDate) {
            errors.push("End date is required.");
        } else if (expeditionEndDate < new Date().toISOString().slice(0, 10)) {
            errors.push("End date cannot be in the past.");
        }

        if (expeditionEndDate && expeditionStartDate > expeditionEndDate) {
            errors.push("Start date cannot be after end date.");
        }

        if (!expeditionParticipants || expeditionParticipants <= 0) {
            errors.push("Number of participants must be greater than 0.");
        }

        if (errors.length > 0) {
            setFormError(errors.map(err => `• ${err}`).join('\n'));
            return;
        }
        setFormError('');

        try {
            const expeditionData = {
                title: expeditionTitle,
                description: expeditionDescription,
                kind: expeditionKind,
                starts_at: expeditionStartDate,
                ends_at: expeditionEndDate,
                max_members: expeditionParticipants,
                latitude: Number(customPin.lat.toFixed(6)),
                longitude: Number(customPin.lng.toFixed(6)),
            };
            const response = await createExpedition(expeditionData);

            if (response?.ok === false) {
                throw new Error('Expedition creation failed.');
            }

            const createdData = typeof response?.json === 'function'
                ? await response.json()
                : response;
            const createdExpedition = {
                kind: 'other',
                status: 'open',
                ...expeditionData,
                ...createdData,
            };

            setShowModal(false);
            setSuccessMessage('Expedition created successfully.');
            setTimeout(() => setSuccessMessage(null), 5000);
            setCustomPin(null);
            setExpeditions((prev) => [...prev, createdExpedition]);
            setSelected(createdExpedition);
        } catch {
            setFormError('Failed to create expedition. Please try again.');
        }
    }

    const types = ['ALL', ...new Set(expeditions.map((e) => e.kind).filter(Boolean))];

    const filtered = expeditions.filter((item) => {
        if (typeFilter !== 'ALL' && item.kind !== typeFilter) return false;
        if (dateFilter && item.starts_at?.slice(0, 10) !== dateFilter) return false;
        return true;
    });

    return (
        <div className="map-page">
            <Modal title={"Create Expedition"}
                   isOpen={showModal}
                   onClose={() => setShowModal(false)}

            >
                <form className="map-modal-form" onSubmit={handleCreateExpedition}>
                    {customPin && (
                        <div className="map-modal-form__coords">
                            <span>Selected location</span>
                            <code>
                                {customPin.lat.toFixed(4)}, {customPin.lng.toFixed(4)}
                            </code>
                        </div>
                    )}

                    <Input
                        id={"title"}
                        label={"Expedition title"}
                        placeholder={"Expedition to Himalayas"}
                        value={expeditionTitle}
                        onChange={(e) => setExpeditionTitle(e.target.value)}
                    />

                    <Input
                        id={"description"}
                        label={"Expedition description"}
                        placeholder={"We are going to explore the mountains"}
                        value={expeditionDescription}
                        onChange={(e) => setExpeditionDescription(e.target.value)}
                    />

                    <div className="ui-field">
                        <label className="ui-field__label" htmlFor="expedition-kind">
                            Expedition kind
                        </label>
                        <select
                            id="expedition-kind"
                            className="ui-field__input"
                            value={expeditionKind}
                            onChange={(e) => setExpeditionKind(e.target.value)}
                        >
                            {Object.entries(TYPE_STYLES).map(([kind, { label }]) => (
                                <option key={kind} value={kind}>{label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="map-modal-form__row">
                        <Input
                            id={"start-date"}
                            type={"date"}
                            label={"Start date"}
                            value={expeditionStartDate}
                            onChange={(e) => setExpeditionStartDate(e.target.value)}
                        />

                        <Input
                            id={"end-date"}
                            type={"date"}
                            label={"End date"}
                            value={expeditionEndDate}
                            onChange={(e) => setExpeditionEndDate(e.target.value)}
                        />
                    </div>

                    <Input
                        id={"participants"}
                        type={"number"}
                        min={"0"}
                        label={"Number of participants"}
                        value={expeditionParticipants}
                        onChange={(e) => setExpeditionParticipants(e.target.value)}
                    />

                    {formError ? (
                        <div className="map-modal-form__error">
                            <Alert msg={formError} type="warning" />
                        </div>
                    ) : null}

                    <div className="map-modal-form__actions">
                        <Button
                            type={"button"}
                            variant={"secondary"}
                            onClick={() => setShowModal(false)}
                        >
                            Cancel
                        </Button>
                        <Button type={"submit"} size={"lg"}>Create Expedition</Button>
                    </div>
                </form>
            </Modal>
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
            {successMessage && <Alert msg={successMessage} type="success" />}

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
                            <MapClickHandler
                                onSelect={(latlng) => {
                                    setSelected(null);
                                    setCustomPin(latlng);
                                }}
                            />
                            {filtered.map((item, index) => {
                                const latitude = Number(item.latitude);
                                const longitude = Number(item.longitude);
                                if (
                                    !Number.isFinite(latitude) ||
                                    !Number.isFinite(longitude) ||
                                    latitude < -90 ||
                                    latitude > 90 ||
                                    longitude < -180 ||
                                    longitude > 180
                                ) {
                                    return null;
                                }

                                return (
                                    <Marker
                                        key={item.id ?? `expedition-${index}`}
                                        position={[latitude, longitude]}
                                        icon={getPinIcon(item.kind)}
                                        eventHandlers={{
                                            click: () => {
                                                setCustomPin(null);
                                                setSelected(item);
                                            },
                                        }}
                                    />
                                );
                            })}
                            {customPin && (
                                <CustomPinMarker
                                    position={customPin}
                                    onCreate={(latlng) => {
                                                        setFormError(null);
                                                        setSuccessMessage(null);
                                                        setShowModal(true);
                                                    }}
                                    onRemove={() => setCustomPin(null)}
                                />
                            )}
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
                                <NavLink to={"/expedition/" + selected.id} className="map-sidebar__link">
                                    <Button variant="primary">View Expedition</Button>
                                </NavLink>
                            </div>
                        </aside>
                    )}
                </div>
            </Card>
        </div>
    );
}

export default MapPage;
