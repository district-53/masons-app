import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapPage.css';
import { Card, Alert } from '../../components/ui';
import { getExpeditions, createExpedition, deleteExpedition, getFindingList, createFinding, deleteFinding } from "../../service/api.js";
import Loader from "../../components/Loader/Loader.jsx";
import { Button, Checkbox, Input, Modal } from "../../components/ui/index.js";
import { NavLink, useOutletContext, useSearchParams } from "react-router-dom";
import { CUSTOM_PIN_ICON, FINDING_TYPE_STYLES, FINDING_TYPES, getFindingPinIcon, getPinIcon, TYPE_STYLES } from '../../config/mapConfig.js';

const DEFAULT_CENTER = [20, 0];

function MapClickHandler({ onSelect }) {
    useMapEvents({
        click(e) {
            onSelect(e.latlng);
        },
    });
    return null;
}

function CustomPinMarker({ position, onCreateExpedition, onCreateFinding, onRemove }) {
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
                                onCreateExpedition(position);
                            }}
                        >
                            Create expedition
                        </button>
                        <button
                            type="button"
                            className="map-popup__btn map-popup__btn--primary"
                            onClick={(e) => {
                                e.stopPropagation();
                                L.DomEvent.stopPropagation(e);
                                onCreateFinding(position);
                            }}
                        >
                            Create finding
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
    document.title = 'Map | Masons App';

    const [params, setParams] = useSearchParams();

    const { currentUser } = useOutletContext() || {};
    const [expeditions, setExpeditions] = useState([]);
    const [findings, setFindings] = useState([]);

    const [selected, setSelected] = useState(null);
    const [customPin, setCustomPin] = useState(null);

    const [typeFilter, setTypeFilter] = useState('ALL');
    const [dateFilter, setDateFilter] = useState('');
    const [expeditionFilter, setExpeditionFilter] = useState(true);
    const [findingFilter, setFindingFilter] = useState(true);

    const [showExpeditionModal, setShowExpeditionModal] = useState(false);
    const [showFindingModal, setShowFindingModal] = useState(false);
    const [showDeleteFindingModal, setShowDeleteFindingModal] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [expeditionTitle, setExpeditionTitle] = useState('');
    const [expeditionDescription, setExpeditionDescription] = useState('');
    const [expeditionKind, setExpeditionKind] = useState('other');
    const [expeditionStartDate, setExpeditionStartDate] = useState('');
    const [expeditionEndDate, setExpeditionEndDate] = useState('');
    const [expeditionParticipants, setExpeditionParticipants] = useState(0);
    const [expeditionInvestment, setExpeditionInvestment] = useState(10);
    const [expeditionPhoto, setExpeditionPhoto] = useState(null);

    const [findingTitle, setFindingTitle] = useState('');
    const [findingDescription, setFindingDescription] = useState('');
    const [findingType, setFindingType] = useState('unknown');
    const [findingFoundAt, setFindingFoundAt] = useState('');
    const [findingPhoto, setFindingPhoto] = useState(null);

    const [formError, setFormError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    useEffect(() => {
        getExpeditions()
            .then((data) => {
                setExpeditions(Array.isArray(data) ? data : data?.results || []);
            })
            .catch(() => {
                setError("Failed to load map data. Please try again later.");
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        getFindingList()
            .then((data) => {
                setFindings(Array.isArray(data) ? data : data?.results || []);
            })
            .catch(() => {
                setError("Failed to load findings. Please try again later.");
            })
            .finally(() => {
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        const queryId = params.get('id');
        const queryType = params.get('type');
        if (!queryId || (queryType !== 'expedition' && queryType !== 'finding')) return;

        const found = queryType === 'expedition'
            ? expeditions.find((expedition) => String(expedition.id) === queryId)
            : findings.find((finding) => String(finding.id) === queryId);

        if (found) {
            setSelected({ ...found, _isFinding: queryType === 'finding' });
        }
    }, [expeditions, findings, params]);

    if (loading) {
        return (
            <Loader msg={"Loading map data..."} />
        );
    }

    if (error) {
        return (
            <Alert msg={error} type="warning" />
        );
    }

    function clearSelectParam() {
        if (params.has('id') || params.has('type')) {
            const next = new URLSearchParams(params);
            next.delete('id');
            next.delete('type');
            setParams(next);
        }
    }

    function setSelectParam(id, type) {
        if (id == null) return;
        const next = new URLSearchParams(params);
        next.set('id', String(id));
        next.set('type', type);
        setParams(next);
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

        if (!expeditionStartDate) {
            errors.push("Start date is required.");
        } else if (expeditionStartDate <= new Date().toISOString().slice(0, 10)) {
            errors.push("Start date must be tomorrow or later.");
        }

        if (!expeditionEndDate) {
            errors.push("End date is required.");
        } else if (expeditionEndDate < new Date().toISOString().slice(0, 10)) {
            errors.push("End date cannot be in the past.");
        }

        if (expeditionEndDate && expeditionStartDate >= expeditionEndDate) {
            errors.push("End date must be after start date.");
        }

        if (!expeditionParticipants || expeditionParticipants <= 0) {
            errors.push("Number of participants must be greater than 0.");
        }

        if (expeditionInvestment < 10) {
            errors.push("Invest at least 10 coins.");
        }

        if (errors.length > 0) {
            setFormError(errors.map(err => `• ${err}`).join('\n'));
            return;
        }
        setFormError('');

        try {
            const formData = new FormData();
            formData.append('title', expeditionTitle);
            formData.append('description', expeditionDescription);
            formData.append('kind', expeditionKind);
            formData.append('starts_at', expeditionStartDate);
            formData.append('ends_at', expeditionEndDate);
            formData.append('max_members', expeditionParticipants);
            formData.append('investment', expeditionInvestment);
            formData.append('latitude', Number(customPin.lat.toFixed(6)));
            formData.append('longitude', Number(customPin.lng.toFixed(6)));
            if (expeditionPhoto) {
                formData.append('photo', expeditionPhoto);
            }

            const response = await createExpedition(formData);

            if (response?.ok === false) {
                throw new Error('Expedition creation failed.');
            }

            const createdData = typeof response?.json === 'function'
                ? await response.json()
                : response;
            const createdExpedition = {
                kind: 'other',
                status: 'open',
                ...createdData,
            };

            setShowExpeditionModal(false);
            setExpeditionPhoto(null);
            setSuccessMessage('Expedition created successfully.');
            setTimeout(() => setSuccessMessage(null), 5000);
            setCustomPin(null);
            setExpeditions((prev) => [...prev, createdExpedition]);
            setSelected(createdExpedition);
        } catch (err) {
            setFormError(err.message);  // for example "Not enough coins."
        }
    }

    async function handleCreateFinding(event) {
        event.preventDefault();
        setFormError('');
        setSuccessMessage(null);
        const errors = [];

        if (!findingTitle.trim()) {
            errors.push("Title is required.");
        } else if (findingTitle.length > 100) {
            errors.push("Title must be 100 characters or fewer.");
        }

        if (!findingFoundAt) {
            errors.push("Found date and time is required.");
        }

        if (!customPin) {
            errors.push("Please select a location on the map.");
        }

        if (errors.length > 0) {
            setFormError(errors.map(err => `• ${err}`).join('\n'));
            return;
        }

        try {
            const formData = new FormData();
            formData.append('title', findingTitle.trim());
            formData.append('description', findingDescription.trim());
            formData.append('type', findingType);
            formData.append('latitude', Number(customPin.lat.toFixed(6)));
            formData.append('longitude', Number(customPin.lng.toFixed(6)));
            formData.append('found_at', findingFoundAt);
            if (findingPhoto) {
                formData.append('photo', findingPhoto);
            }

            const response = await createFinding(formData);

            if (response?.ok === false) {
                throw new Error('Finding creation failed.');
            }

            const createdData = typeof response?.json === 'function'
                ? await response.json()
                : response;
            const createdFinding = {
                ...createdData,
            };

            setShowFindingModal(false);
            setFindingTitle('');
            setFindingDescription('');
            setFindingType('unknown');
            setFindingFoundAt('');
            setFindingPhoto(null);
            setSuccessMessage('Finding created successfully.');
            setTimeout(() => setSuccessMessage(null), 5000);
            setCustomPin(null);
            setFindings((prev) => [...prev, createdFinding]);
            setSelected({ ...createdFinding, _isFinding: true });
        } catch {
            setFormError('Failed to create finding. Please try again.');
        }
    }

    async function handleDeleteFinding(findingId) {
        try {
            const response = await deleteFinding(findingId);
            if (response?.ok === false) {
                throw new Error('Finding deletion failed.');
            }
            setFindings((prev) => prev.filter((f) => f.id !== findingId));
            setSelected(null);
            setShowDeleteFindingModal(false);
        } catch {
            setError('Failed to delete finding. Please try again.');
        }
    }

    async function handleDeleteExpedition(expeditionId) {
        if (!window.confirm('Are you sure you want to delete this expedition?')) return;
        try {
            const response = await deleteExpedition(expeditionId);
            if (response?.ok === false) {
                throw new Error('Expedition deletion failed.');
            }
            setExpeditions((prev) => prev.filter((e) => e.id !== expeditionId));
            setSelected(null);
            clearSelectParam();
        } catch {
            setError('Failed to delete expedition. Please try again.');
        }
    }

    const expeditionKinds = expeditionFilter
        ? expeditions.map((e) => e.kind).filter(Boolean)
        : [];
    const findingTypes = findingFilter
        ? findings.map((f) => f.type).filter(Boolean)
        : [];

    const types = ['ALL', ...new Set([...expeditionKinds, ...findingTypes])];

    const filteredExpeditions = !expeditionFilter
        ? []
        : expeditions.filter((item) => {
            if (typeFilter !== 'ALL' && item.kind !== typeFilter) return false;
            if (dateFilter && item.starts_at?.slice(0, 10) !== dateFilter) return false;
            return true;
        });

    const filteredFindings = !findingFilter
        ? []
        : findings.filter((item) => {
            if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
            if (dateFilter && item.found_at?.slice(0, 10) !== dateFilter) return false;
            return true;
        });

    return (
        <div className="map-page">
            <Modal title={"Create Expedition"}
                isOpen={showExpeditionModal}
                onClose={() => setShowExpeditionModal(false)}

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

                    <Input
                        id={"investment"}
                        type={"number"}
                        min={"10"}
                        label={"Your investment, coins"}
                        hint={"You get it back plus 20% when the expedition ends"}
                        value={expeditionInvestment}
                        onChange={(e) => setExpeditionInvestment(e.target.value)}
                    />
                    <div className="ui-field">
                        <label className="ui-field__label" htmlFor="expedition-photo">
                            Photo (optional)
                        </label>
                        <input
                            id="expedition-photo"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="ui-field__input"
                            onChange={(e) => setExpeditionPhoto(e.target.files[0] || null)}
                        />
                        {expeditionPhoto && (
                            <img
                                src={URL.createObjectURL(expeditionPhoto)}
                                alt="Preview"
                                style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', marginTop: '8px', borderRadius: '6px' }}
                            />
                        )}
                    </div>

                    {formError ? (
                        <div className="map-modal-form__error">
                            <Alert msg={formError} type="warning" />
                        </div>
                    ) : null}

                    <div className="map-modal-form__actions">
                        <Button
                            type={"button"}
                            variant={"secondary"}
                            onClick={() => setShowExpeditionModal(false)}
                        >
                            Cancel
                        </Button>
                        <Button type={"submit"} size={"lg"}>Create Expedition</Button>
                    </div>
                </form>
            </Modal>


            <Modal title={"Create Finding"}
                isOpen={showFindingModal}
                onClose={() => setShowFindingModal(false)}

            >
                <form className="map-modal-form" onSubmit={handleCreateFinding}>
                    {customPin && (
                        <div className="map-modal-form__coords">
                            <span>Selected location</span>
                            <code>
                                {customPin.lat.toFixed(4)}, {customPin.lng.toFixed(4)}
                            </code>
                        </div>
                    )}

                    <Input
                        id={"finding-title"}
                        label={"Finding title"}
                        placeholder={"Ancient brass compass"}
                        maxLength={100}
                        value={findingTitle}
                        onChange={(e) => setFindingTitle(e.target.value)}
                    />

                    <Input
                        id={"finding-description"}
                        label={"Finding description (optional)"}
                        placeholder={"Describe where and how it was discovered"}
                        value={findingDescription}
                        onChange={(e) => setFindingDescription(e.target.value)}
                    />

                    <div className="ui-field">
                        <label className="ui-field__label" htmlFor="finding-type">
                            Finding type
                        </label>
                        <select
                            id="finding-type"
                            className="ui-field__input"
                            value={findingType}
                            onChange={(e) => setFindingType(e.target.value)}
                        >
                            {FINDING_TYPES.map(({ value, label }) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                    </div>

                    <Input
                        id={"finding-found-at"}
                        type={"datetime-local"}
                        label={"Found at"}
                        value={findingFoundAt}
                        onChange={(e) => setFindingFoundAt(e.target.value)}
                    />

                    <div className="ui-field">
                        <label className="ui-field__label" htmlFor="finding-photo">
                            Photo (optional)
                        </label>
                        <input
                            id="finding-photo"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="ui-field__input"
                            onChange={(e) => setFindingPhoto(e.target.files[0] || null)}
                        />
                        {findingPhoto && (
                            <img
                                src={URL.createObjectURL(findingPhoto)}
                                alt="Preview"
                                style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', marginTop: '8px', borderRadius: '6px' }}
                            />
                        )}
                    </div>

                    {formError ? (
                        <div className="map-modal-form__error">
                            <Alert msg={formError} type="warning" />
                        </div>
                    ) : null}

                    <div className="map-modal-form__actions">
                        <Button
                            type={"button"}
                            variant={"secondary"}
                            onClick={() => setShowFindingModal(false)}
                        >
                            Cancel
                        </Button>
                        <Button type={"submit"} size={"lg"}>Create Finding</Button>
                    </div>
                </form>
            </Modal>

            <Modal title={"Delete Finding"}
                isOpen={showDeleteFindingModal}
                onClose={() => setShowDeleteFindingModal(false)}
            >
                <h4>Are you sure you want to delete this finding?</h4>
                <Button onClick={() => handleDeleteFinding(selected?.id)}>Delete</Button>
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
                                {t === 'ALL'
                                    ? 'All types'
                                    : (TYPE_STYLES[t]?.label || FINDING_TYPE_STYLES[t]?.label || t)}
                            </option>
                        ))}
                    </select>

                    <input
                        type="date"
                        className="map-filter"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                    />

                    <Checkbox
                        label={"Show Expeditions"}
                        checked={expeditionFilter}
                        onChange={() => setExpeditionFilter(!expeditionFilter)}
                    />

                    <Checkbox
                        label={"Show Findings"}
                        checked={findingFilter}
                        onChange={() => setFindingFilter(!findingFilter)}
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
                                    clearSelectParam();
                                    setCustomPin(latlng);
                                }}
                            />
                            {filteredExpeditions.map((item, index) => {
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
                                                setSelectParam(item.id, 'expedition');
                                            },
                                        }}
                                    />
                                );
                            })}
                            {filteredFindings.map((item, index) => {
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
                                        key={`finding-${item.id ?? index}`}
                                        position={[latitude, longitude]}
                                        icon={getFindingPinIcon(item.type)}
                                        eventHandlers={{
                                            click: () => {
                                                setCustomPin(null);
                                                setSelected({ ...item, _isFinding: true });
                                                setSelectParam(item.id, 'finding');
                                            },
                                        }}
                                    />
                                );
                            })}
                            {customPin && (
                                <CustomPinMarker
                                    position={customPin}
                                    onCreateExpedition={() => {
                                        setFormError(null);
                                        setSuccessMessage(null);
                                        setShowFindingModal(false);
                                        setShowExpeditionModal(true);
                                    }}
                                    onCreateFinding={() => {
                                        setFormError(null);
                                        setSuccessMessage(null);
                                        setShowExpeditionModal(false);
                                        setShowFindingModal(true);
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
                                    style={{
                                        borderColor: selected._isFinding
                                            ? (FINDING_TYPE_STYLES[selected.type]?.color || '#9ca3af')
                                            : (TYPE_STYLES[selected.kind]?.color || '#9ca3af'),
                                    }}
                                >
                                    {selected._isFinding
                                        ? (FINDING_TYPE_STYLES[selected.type]?.label || selected.type)
                                        : (TYPE_STYLES[selected.kind]?.label || selected.kind)}
                                </span>
                                <button
                                    type="button"
                                    className="map-sidebar__close"
                                    onClick={() => {
                                        setSelected(null);
                                        clearSelectParam();
                                    }}
                                >
                                    ×
                                </button>
                            </div>
                            <h2 className="map-sidebar__title">{selected.title}</h2>
                            {selected.photo && (
                                <img
                                    src={selected.photo}
                                    alt={selected.title}
                                    style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '6px', marginBottom: '8px' }}
                                />
                            )}
                            <p className="map-sidebar__desc">{selected.description}</p>
                            <div className="map-sidebar__meta">
                                {!selected._isFinding && (
                                    <div><span>Status:</span> {selected.status}</div>
                                )}
                                <div>
                                    <span>{selected._isFinding ? 'Found:' : 'Date:'}</span>{' '}
                                    {(selected._isFinding ? selected.found_at : selected.starts_at)?.slice(0, 10) || '—'}
                                </div>
                                <div>
                                    <span>Coords:</span> {Number(selected.latitude).toFixed(3)}, {Number(selected.longitude).toFixed(3)}
                                </div>
                                {selected._isFinding && (
                                    <div>
                                        <span>Founder:</span>{' '}
                                        <NavLink to={"/profile/" + selected.founder} className="map-sidebar__link">
                                            {selected.founder_username}
                                        </NavLink>
                                    </div>
                                )}
                                {!selected._isFinding && (
                                    <NavLink to={"/expedition/" + selected.id} className="map-sidebar__link">
                                        <Button variant="primary">View Expedition</Button>
                                    </NavLink>
                                )}
                                {!selected._isFinding &&
                                    currentUser?.id != null &&
                                    selected.leader != null &&
                                    String(currentUser.id) === String(selected.leader) && (
                                        <Button onClick={() => handleDeleteExpedition(selected.id)} variant="secondary">
                                            Delete Expedition
                                        </Button>
                                    )}
                                {selected._isFinding &&
                                    currentUser?.id != null &&
                                    selected.founder != null &&
                                    String(currentUser.id) === String(selected.founder) && (
                                        <Button onClick={() => setShowDeleteFindingModal(true)} variant="primary">Delete Finding</Button>
                                    )}
                            </div>
                        </aside>
                    )}
                </div>
            </Card>
        </div>
    );
}

export default MapPage;
