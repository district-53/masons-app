import React, { useState } from 'react';
import { getRarityStyle } from '../../config/rarityConfig.js';
import './GameCard.css';

// Front: picture and stats. Back: description and story. A click flips the card.
function GameCard({ name, picture, rarity, type, attack, health, description, story, copies }) {
    const [isFlipped, setIsFlipped] = useState(false);
    const isCreature = type === 'creature';
    const plus = isCreature ? '' : '+';

    return (
        <button
            type="button"
            className={isFlipped ? 'game-card game-card--flipped' : 'game-card'}
            aria-pressed={isFlipped}
            onClick={() => setIsFlipped(!isFlipped)}
        >
            <span className="game-card__front" aria-hidden={isFlipped}>
                <img className="game-card__picture" src={picture} alt={name} loading="lazy" />
                <span className="game-card__rarity" style={getRarityStyle(rarity)}>{rarity}</span>
                {copies > 0 && <span className="game-card__copies">×{copies}</span>}

                <span className="game-card__name">{name}</span>
                <span className="game-card__type">
                    {isCreature ? 'creature' : `${type} · boost for your creature`}
                </span>
                <span className="game-card__stats">
                    <span className="game-card__stat">
                        <b>{plus}{attack}</b> attack
                    </span>
                    <span className="game-card__stat">
                        <b>{plus}{health}</b> health
                    </span>
                </span>
            </span>

            <span className="game-card__back" aria-hidden={!isFlipped}>
                <span className="game-card__name">{name}</span>
                <span className="game-card__description">{description}</span>
                <span className="game-card__story">
                    {story || 'Get this card to read its story.'}
                </span>
            </span>
        </button>
    );
}

export default GameCard;
