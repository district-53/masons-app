import React, { useEffect, useState } from 'react';
import './Cards.css';

import { getCardsCatalogue, getMe } from '../../service/api.js';
import Loader from '../../components/Loader/Loader.jsx';
import GameCard from '../../components/GameCard/GameCard.jsx';
import { Alert, Button } from '../../components/ui/index.js';

const FILTERS = ['all', 'common', 'rare', 'epic', 'legendary'];

function Cards() {
    document.title = "Cards | Masons App";

    const [cards, setCards] = useState([]);
    const [filter, setFilter] = useState('all');

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        Promise.all([getCardsCatalogue(), getMe()])
            .then(([allCards, me]) => {
                // add to every card how many copies the member has, and the story if he has it
                setCards(allCards.map((card) => {
                    const copies = me.cards.filter((myCard) => myCard.id === card.id);
                    return { ...card, copies: copies.length, story: copies[0]?.story };
                }));
                setIsLoading(false);
            })
            .catch((error) => setError(error.message));
    }, []);

    if (error) {
        return <Alert msg={`Failed to load cards: ${error}`} type="error" />;
    }

    if (isLoading) {
        return <Loader msg="Loading cards..." />;
    }

    const owned = cards.filter((card) => card.copies > 0);
    const shown = cards.filter((card) => filter === 'all' || card.rarity === filter);

    return (
        <section className="cards-page">
            <header className="cards-header">
                <div className="cards-header-text">
                    <h1 className="cards-title">Card Glossary</h1>
                    <p className="cards-subtitle">Go on expeditions to win the grey cards</p>
                </div>
                <span className="cards-count">{owned.length} / {cards.length} cards</span>
            </header>

            <div className="cards-filters">
                {FILTERS.map((name) => (
                    <Button
                        key={name}
                        size="sm"
                        variant={filter === name ? 'primary' : 'secondary'}
                        aria-pressed={filter === name}
                        onClick={() => setFilter(name)}
                    >
                        {name}
                    </Button>
                ))}
            </div>

            <div className="cards-grid">
                {shown.map((card) => (
                    <div key={card.id} className={card.copies ? '' : 'cards-item--missing'}>
                        <GameCard {...card} />
                    </div>
                ))}
            </div>
        </section>
    );
}

export default Cards;
