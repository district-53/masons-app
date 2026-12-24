import React, {useEffect} from "react";
import './Cards.css';

import { getCardsCatalogue } from "../../service/api.js";
import { useState } from "react";
import Loader from "../../components/Loader/Loader.jsx";
import GameCard from "../../components/GameCard/GameCard.jsx";
import {Alert} from "../../components/ui/index.js";

function Cards() {
    const [cards, setCards] = useState([]);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        getCardsCatalogue()
            .then(data => {
                setCards(data);
                setIsLoading(false);
            })
            .catch(error => {
                setError(error.message);
            });
    }, []);

    if (error) {
        return <Alert msg={`Failed to load cards: ${error}`} type="error" />;
    }

    if (isLoading) {
        return <Loader msg="Loading cards..." />;
    }

    return (
        <section className="cards-page">
            <header className="cards-header">
                <div className="cards-header-text">
                    <h1 className="cards-title">Cards Catalogue</h1>
                    <p className="cards-subtitle">Explore all collectible cards</p>
                </div>
                <span className="cards-count">{cards.length}</span>
            </header>

            {cards.length === 0 ? (
                <p className="cards-empty">No cards available yet.</p>
            ) : (
                <div className="cards-grid">
                    {cards.map(card => (
                        <GameCard
                            key={card.id}
                            name={card.name}
                            picture={card.picture}
                            rarity={card.rarity}
                            type={card.type}
                            attack={card.attack}
                            health={card.health}
                            description={card.description}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

export default Cards;
