import React from 'react';
import GameCard from '../../components/GameCard/GameCard.jsx';
import { Button, Card } from '../../components/ui/index.js';

// Who invested how much, and after the end: the cards that members pick one by one
function Rewards({ expedition, currentUserId, onPick }) {
    const { participants, reward_cards, picker, pick_until } = expedition;
    const isMyTurn = picker !== null && picker === currentUserId;
    const pickerName = participants.find((participant) => participant.member === picker)?.username;

    return (
        <Card title="Investments">
            <ol className="rewards-members">
                {participants.map((participant) => (
                    <li key={participant.member}>
                        {participant.username}: {participant.investment} coins
                        {participant.card_picked && ' (got a card)'}
                    </li>
                ))}
            </ol>

            {picker !== null && (
                <>
                    <p className="rewards-turn">
                        {isMyTurn ? 'Your turn! Pick a card' : `${pickerName} is picking a card`}
                        {' '}until {new Date(pick_until).toLocaleString('uk-UA')}
                    </p>
                    <div className="rewards-cards">
                        {reward_cards.map(({ id, card }) => (
                            <div key={id} className="rewards-card">
                                <GameCard {...card} />
                                {isMyTurn && <Button onClick={() => onPick(id)}>Pick this card</Button>}
                            </div>
                        ))}
                    </div>
                </>
            )}
        </Card>
    );
}

export default Rewards;
