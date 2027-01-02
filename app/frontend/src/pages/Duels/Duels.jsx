import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import {
    acceptDuel,
    createDuel,
    declineDuel,
    getMemberCollection,
    getMembers,
    listDuels,
} from '../../service/api.js';
import { getRarityStyle } from '../../config/rarityConfig.js';
import { Alert, Badge, Button, Modal } from '../../components/ui';
import Loader from '../../components/Loader/Loader.jsx';
import './Duels.css';
import {Card} from "../../components/ui/index.js";

const REQUIRED_CARDS = 5;
const DUEL_STAKE = 10;

function Duels() {
    document.title = "Duels | Masons App";

    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { currentUser } = useOutletContext() || {};
    const [duels, setDuels] = useState([]);
    const [members, setMembers] = useState([]);
    const [myCollection, setMyCollection] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [modalMode, setModalMode] = useState(null);
    const [acceptingDuel, setAcceptingDuel] = useState(null);
    const [opponentId, setOpponentId] = useState('');
    const [selectedCardIds, setSelectedCardIds] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    const uniqueOwnedCards = useMemo(() => {
        const seen = new Set();
        const result = [];
        for (const item of myCollection) {
            const card = item.card;
            if (card && !seen.has(card.id)) {
                seen.add(card.id);
                result.push(card);
            }
        }
        return result;
    }, [myCollection]);

    const totalOwnedCount = myCollection.length;
    const hasEnoughCards = totalOwnedCount >= REQUIRED_CARDS && uniqueOwnedCards.length >= REQUIRED_CARDS;

    const loadData = async () => {
        if (!currentUser) return;
        try {
            setError('');
            const [duelsData, membersData, collectionData] = await Promise.all([
                listDuels(),
                getMembers(),
                getMemberCollection(currentUser.id),
            ]);
            setDuels(Array.isArray(duelsData) ? duelsData : []);
            setMembers(
                Array.isArray(membersData)
                    ? membersData.filter((m) => m.id !== currentUser.id)
                    : []
            );
            setMyCollection(Array.isArray(collectionData) ? collectionData : []);
        } catch (err) {
            setError(err?.message || 'Failed to load duels.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadData();
    }, [currentUser?.id]);

    useEffect(() => {
        const paramOpponent = searchParams.get('opponent');
        if (!loading && paramOpponent && members.length > 0) {
            const exists = members.find((m) => String(m.id) === String(paramOpponent));
            if (exists) {
                setModalMode('create');
                setAcceptingDuel(null);
                setOpponentId(String(exists.id));
                setSelectedCardIds([]);
                setError('');
            }
            setSearchParams({}, { replace: true });
        }
    }, [loading, members, searchParams]);

    const openCreateModal = () => {
        setModalMode('create');
        setAcceptingDuel(null);
        setOpponentId(members[0] ? String(members[0].id) : '');
        setSelectedCardIds([]);
        setError('');
    };

    const openAcceptModal = (duel) => {
        setModalMode('accept');
        setAcceptingDuel(duel);
        setSelectedCardIds([]);
        setError('');
    };

    const closeModal = () => {
        setModalMode(null);
        setAcceptingDuel(null);
        setSelectedCardIds([]);
    };

    const toggleCard = (cardId) => {
        setSelectedCardIds((prev) => {
            if (prev.includes(cardId)) {
                return prev.filter((id) => id !== cardId);
            }
            if (prev.length >= REQUIRED_CARDS) {
                return prev;
            }
            return [...prev, cardId];
        });
    };

    const handleSubmit = async () => {
        if (selectedCardIds.length !== REQUIRED_CARDS) return;
        setSubmitting(true);
        setError('');
        try {
            if (modalMode === 'create') {
                const duel = await createDuel(Number(opponentId), selectedCardIds);
                closeModal();
                void navigate(`/duels/${duel.id}`);
            } else if (modalMode === 'accept' && acceptingDuel) {
                const duel = await acceptDuel(acceptingDuel.id, selectedCardIds);
                closeModal();
                void navigate(`/duels/${duel.id}`);
            }
        } catch (err) {
            setError(
                err?.data?.detail ||
                err?.data?.card_ids ||
                err?.data?.opponent_id ||
                err?.message ||
                'Could not complete this action.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleDecline = async (duelId) => {
        try {
            await declineDuel(duelId);
            await loadData();
        } catch (err) {
            setError(err?.message || 'Failed to decline duel.');
        }
    };

    if (loading) return <Loader />;

    const incomingPending = duels.filter(
        (d) => d.status === 'pending' && currentUser && d.opponent === currentUser.id
    );
    const outgoingPending = duels.filter(
        (d) => d.status === 'pending' && currentUser && d.challenger === currentUser.id
    );
    const activeDuels = duels.filter((d) => d.status === 'active');
    const finishedDuels = duels.filter((d) => d.status === 'finished');

    const preselectedOpponent = members.find((m) => String(m.id) === String(opponentId));

    return (
        <div className="duels-page">
            {!hasEnoughCards && (
                <Alert
                    type="warning"
                    msg={`You need at least ${REQUIRED_CARDS} cards in your collection to start or accept a duel.`}
                />
            )}

            {error && !modalMode && <Alert type="warning" msg={error} />}

            <Card title={'Duels'}>
                <div className="duels-page__header">
                    <div>
                        <h1>Card Duels</h1>
                        <p className="duels-page__subtitle">
                            Pick {REQUIRED_CARDS} cards from your collection and battle another member in {REQUIRED_CARDS} rounds for {DUEL_STAKE * 2} coins (stake: {DUEL_STAKE} coins each). Visit a member&apos;s profile to challenge them!
                        </p>
                    </div>
                </div>
                <section className="duels-section">
                    <h2>Active Duels ({activeDuels.length})</h2>
                    {activeDuels.length === 0 ? (
                        <p className="duels-empty">No active duels right now.</p>
                    ) : (
                        <div className="duels-grid">
                            {activeDuels.map((d) => (
                                <div key={d.id} className="duel-row">
                                    <div>
                                        <strong>{d.challenger_name}</strong> vs <strong>{d.opponent_name}</strong>
                                        <div className="duel-row__meta">
                                            Round {d.current_round} / {d.total_rounds} · Score {d.challenger_score}–{d.opponent_score}
                                        </div>
                                    </div>
                                    <Link to={`/duels/${d.id}`}>
                                        <Button type="button" size="sm">Enter Arena</Button>
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="duels-section">
                    <h2>Incoming Challenges ({incomingPending.length})</h2>
                    {incomingPending.length === 0 ? (
                        <p className="duels-empty">No incoming challenges.</p>
                    ) : (
                        <div className="duels-grid">
                            {incomingPending.map((d) => (
                                <div key={d.id} className="duel-row">
                                    <div>
                                        <strong>{d.challenger_name}</strong> challenged you!
                                        <div className="duel-row__meta">{d.total_rounds} rounds | Stake: {d.stake} coins</div>
                                    </div>
                                    <div className="duel-row__actions">
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled={!hasEnoughCards}
                                            onClick={() => openAcceptModal(d)}
                                        >
                                            Accept
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="secondary"
                                            onClick={() => handleDecline(d.id)}
                                        >
                                            Decline
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="duels-section">
                    <h2>Sent Challenges ({outgoingPending.length})</h2>
                    {outgoingPending.length === 0 ? (
                        <p className="duels-empty">No sent challenges waiting for a reply.</p>
                    ) : (
                        <div className="duels-grid">
                            {outgoingPending.map((d) => (
                                <div key={d.id} className="duel-row">
                                    <div>
                                        Waiting for <strong>{d.opponent_name}</strong>
                                        <div className="duel-row__meta">{d.total_rounds} rounds</div>
                                    </div>
                                    <div className="duel-row__actions">
                                        <Link to={`/duels/${d.id}`}>
                                            <Button type="button" size="sm" variant="secondary">View</Button>
                                        </Link>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="secondary"
                                            onClick={() => handleDecline(d.id)}
                                        >
                                            Cancel
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="duels-section">
                    <h2>Finished Duels ({finishedDuels.length})</h2>
                    {finishedDuels.length === 0 ? (
                        <p className="duels-empty">No finished duels yet.</p>
                    ) : (
                        <div className="duels-grid">
                            {finishedDuels.map((d) => {
                                const resultLabel = !d.winner
                                    ? 'Draw'
                                    : d.winner === currentUser?.id
                                    ? 'Victory'
                                    : 'Defeat';
                                const badgeClass = !d.winner
                                    ? 'duel-badge duel-badge--draw'
                                    : d.winner === currentUser?.id
                                    ? 'duel-badge duel-badge--victory'
                                    : 'duel-badge duel-badge--defeat';
                                const preselectedOpponent = members.find((m) => String(m.id) === String(opponentId));

    return (
                                    <div key={d.id} className="duel-row">
                                        <div>
                                            <strong>{d.challenger_name}</strong> vs <strong>{d.opponent_name}</strong>
                                            <div className="duel-row__meta">
                                                Final score {d.challenger_score}–{d.opponent_score}
                                            </div>
                                        </div>
                                        <div className="duel-row__actions">
                                            <Badge className={badgeClass}>{resultLabel}</Badge>
                                            <Link to={`/duels/${d.id}`}>
                                                <Button type="button" size="sm" variant="secondary">Summary</Button>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </Card>



            {modalMode && (
                <Modal
                    isOpen
                    size="lg"
                    onClose={closeModal}
                    title={
                        modalMode === 'create'
                            ? `Challenge ${preselectedOpponent?.username || 'Member'} to a Duel`
                            : `Accept Challenge from ${acceptingDuel?.challenger_name}`
                    }
                >
                    <p className="duel-picker__stake">
                        Stake: <strong>{DUEL_STAKE} coins</strong> each (winner takes <strong>{DUEL_STAKE * 2} coins</strong>).
                    </p>

                    {error && <Alert type="warning" msg={error} />}

                    <div className="duel-picker__count">
                        Selected: <strong>{selectedCardIds.length} / {REQUIRED_CARDS}</strong> cards
                    </div>

                    <div className="duel-picker__grid">
                        {uniqueOwnedCards.map((card) => {
                            const isSelected = selectedCardIds.includes(card.id);
                            const power = card.attack + card.health;
                            const preselectedOpponent = members.find((m) => String(m.id) === String(opponentId));

    return (
                                <button
                                    key={card.id}
                                    type="button"
                                    className={`duel-pick-card ${isSelected ? 'duel-pick-card--selected' : ''}`}
                                    onClick={() => toggleCard(card.id)}
                                >
                                    <img src={card.picture} alt={card.name} />
                                    <span className="duel-pick-card__rarity" style={getRarityStyle(card.rarity)}>
                                        {card.rarity}
                                    </span>
                                    <span className="duel-pick-card__name">{card.name}</span>
                                    <span className="duel-pick-card__stats">
                                        ⚔ {card.attack} · ❤ {card.health} (PWR {power})
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="duel-picker__footer">
                        <Button type="button" variant="secondary" onClick={closeModal}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={selectedCardIds.length !== REQUIRED_CARDS || submitting || (modalMode === 'create' && !opponentId)}
                            onClick={handleSubmit}
                        >
                            {submitting
                                ? 'Submitting...'
                                : modalMode === 'create'
                                ? 'Send Challenge'
                                : 'Start Duel'}
                        </Button>
                    </div>
                </Modal>
            )}
        </div>
    );
}

export default Duels;
