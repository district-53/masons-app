import React, { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { getDuel, playDuelCard } from '../../service/api.js';
import { getRarityStyle } from '../../config/rarityConfig.js';
import { Alert, Button } from '../../components/ui';
import Loader from '../../components/Loader/Loader.jsx';
import './DuelBoard.css';

function CardBack({ className = '' }) {
    return (
        <div className={`hs-card-back ${className}`} aria-label="Hidden card">
            <div className="hs-card-back__crest">M</div>
        </div>
    );
}

function BoardCard({ card, className = '', onClick, disabled }) {
    const power = card.attack + card.health;
    return (
        <button
            type="button"
            className={`hs-card ${className}`}
            onClick={onClick}
            disabled={disabled}
        >
            <img className="hs-card__img" src={card.picture} alt={card.name} />
            <span className="hs-card__rarity" style={getRarityStyle(card.rarity)}>
                {card.rarity}
            </span>
            <span className="hs-card__name">{card.name}</span>
            <span className="hs-card__power">PWR {power}</span>
            <span className="hs-card__stats">
                <span className="hs-stat hs-stat--atk">{card.attack}</span>
                <span className="hs-stat hs-stat--hp">{card.health}</span>
            </span>
        </button>
    );
}

function DuelBoard() {
    const { id } = useParams();
    const { currentUser } = useOutletContext() || {};
    const [duel, setDuel] = useState(null);
    const [loading, setLoading] = useState(true);
    const [playing, setPlaying] = useState(false);
    const [error, setError] = useState('');

    const fetchDuel = async () => {
        try {
            const data = await getDuel(id);
            setDuel(data);
        } catch (err) {
            setError(err?.message || 'Failed to load duel.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchDuel();
    }, [id]);

    useEffect(() => {
        if (!duel || duel.status === 'finished' || duel.status === 'cancelled') {
            return undefined;
        }
        const timer = setInterval(fetchDuel, 2000);
        return () => clearInterval(timer);
    }, [duel?.status, id]);

    const handlePlay = async (cardId) => {
        setPlaying(true);
        setError('');
        try {
            const updated = await playDuelCard(id, cardId);
            setDuel(updated);
        } catch (err) {
            setError(err?.data?.detail || err?.data?.card_id || err?.message || 'Could not play card.');
        } finally {
            setPlaying(false);
        }
    };

    if (loading) return <Loader />;
    if (!duel) {
        return (
            <div className="duel-arena">
                <Alert variant="danger">{error || 'Duel not found.'}</Alert>
                <Link to="/duels"><Button type="button">Back to Duels</Button></Link>
            </div>
        );
    }

    const isChallenger = currentUser?.id === duel.challenger;
    const myName = isChallenger ? duel.challenger_name : duel.opponent_name;
    const oppName = isChallenger ? duel.opponent_name : duel.challenger_name;
    const myScore = isChallenger ? duel.challenger_score : duel.opponent_score;
    const oppScore = isChallenger ? duel.opponent_score : duel.challenger_score;

    const myHand = (duel.my_hand || []).filter((item) => item.played_round === null);
    const currentRoundData = (duel.rounds || []).find((r) => r.round_number === duel.current_round);
    const lastResolvedRound = [...(duel.rounds || [])].reverse().find((r) => r.resolved);

    const displayRound =
        currentRoundData && !currentRoundData.resolved
            ? currentRoundData
            : lastResolvedRound || null;

    const mySlotCard = displayRound
        ? isChallenger
            ? displayRound.challenger_card
            : displayRound.opponent_card
        : null;
    const oppSlotCard = displayRound
        ? isChallenger
            ? displayRound.opponent_card
            : displayRound.challenger_card
        : null;
    const oppPlayedHidden =
        displayRound &&
        !displayRound.resolved &&
        (isChallenger ? displayRound.opponent_played : displayRound.challenger_played);

    const iPlayedThisRound =
        currentRoundData &&
        !currentRoundData.resolved &&
        (isChallenger ? currentRoundData.challenger_played : currentRoundData.opponent_played);

    const roundOutcomeClass = (side) => {
        if (!displayRound || !displayRound.resolved) return '';
        if (!displayRound.winner) return 'hs-card--draw';
        const iWon = displayRound.winner === currentUser?.id;
        if (side === 'me') return iWon ? 'hs-card--win' : 'hs-card--lose';
        return iWon ? 'hs-card--lose' : 'hs-card--win';
    };

    const canPlay = duel.status === 'active' && !iPlayedThisRound && !playing;

    return (
        <div className="duel-arena">
            <div className="duel-arena__topbar">
                <Link to="/duels" className="duel-arena__back">← Back to Duels</Link>
                <div className="duel-arena__round-badge">
                    {duel.status === 'finished'
                        ? 'Duel Finished'
                        : duel.status === 'pending'
                        ? 'Waiting for opponent...'
                        : `Round ${duel.current_round} / ${duel.total_rounds}`}
                </div>
                <div className="duel-arena__score">
                    <span>{myName} <strong>{myScore}</strong></span>
                    <span>—</span>
                    <span><strong>{oppScore}</strong> {oppName}</span>
                </div>
            </div>

            {error && <Alert variant="danger">{error}</Alert>}

            <div className="hs-board">
                {/* Opponent Area */}
                <div className="hs-player-zone hs-player-zone--opponent">
                    <div className="hs-hero-badge">
                        <span className="hs-hero-badge__name">{oppName}</span>
                        <span className="hs-hero-badge__score">{oppScore}</span>
                    </div>
                    <div className="hs-opponent-hand">
                        {Array.from({ length: duel.opponent_cards_left || 0 }).map((_, idx) => (
                            <CardBack key={idx} className="hs-opponent-hand__card" />
                        ))}
                    </div>
                </div>

                {/* Center Clash Slots */}
                <div className="hs-center">
                    <div className="hs-slot">
                        <span className="hs-slot__label">{oppName}</span>
                        {oppSlotCard ? (
                            <BoardCard
                                card={oppSlotCard}
                                className={`hs-card--reveal ${roundOutcomeClass('opp')}`}
                                disabled
                            />
                        ) : oppPlayedHidden ? (
                            <CardBack className="hs-card-back--slot hs-card--play-in" />
                        ) : (
                            <div className="hs-slot__empty">Waiting...</div>
                        )}
                    </div>

                    <div className="hs-vs">
                        {displayRound?.resolved ? (
                            <span className="hs-vs__result">
                                {!displayRound.winner
                                    ? 'DRAW'
                                    : displayRound.winner === currentUser?.id
                                    ? 'YOU WIN!'
                                    : 'OPPONENT WINS'}
                            </span>
                        ) : (
                            <span>VS</span>
                        )}
                    </div>

                    <div className="hs-slot">
                        <span className="hs-slot__label">{myName}</span>
                        {mySlotCard ? (
                            <BoardCard
                                card={mySlotCard}
                                className={`hs-card--play-in ${roundOutcomeClass('me')}`}
                                disabled
                            />
                        ) : (
                            <div className="hs-slot__empty">
                                {duel.status === 'active' ? 'Pick a card' : '—'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Player Area */}
                <div className="hs-player-zone hs-player-zone--me">
                    <div className="hs-hero-badge hs-hero-badge--me">
                        <span className="hs-hero-badge__name">{myName}</span>
                        <span className="hs-hero-badge__score">{myScore}</span>
                    </div>

                    <div className="hs-hand">
                        {myHand.map((item, idx) => {
                            const mid = (myHand.length - 1) / 2;
                            const angle = (idx - mid) * 6;
                            const offset = Math.abs(idx - mid) * 8;
                            return (
                                <div
                                    key={item.card.id}
                                    className="hs-hand__item"
                                    style={{
                                        transform: `rotate(${angle}deg) translateY(${offset}px)`,
                                    }}
                                >
                                    <BoardCard
                                        card={item.card}
                                        disabled={!canPlay}
                                        onClick={() => handlePlay(item.card.id)}
                                    />
                                </div>
                            );
                        })}
                    </div>

                    {duel.status === 'active' && iPlayedThisRound && (
                        <div className="hs-status-hint">
                            Waiting for {oppName} to play their card...
                        </div>
                    )}
                </div>
            </div>

            {duel.status === 'finished' && (
                <div className="duel-winner-banner">
                    <h2>
                        {!duel.winner
                            ? "It's a Draw!"
                            : duel.winner === currentUser?.id
                            ? 'Victory! You won the duel!'
                            : `${duel.winner_name} won the duel`}
                    </h2>
                    <p>
                        Final Score: {myName} {myScore} — {oppScore} {oppName}
                    </p>
                    <Link to="/duels">
                        <Button type="button">Back to Duels</Button>
                    </Link>
                </div>
            )}
        </div>
    );
}

export default DuelBoard;
