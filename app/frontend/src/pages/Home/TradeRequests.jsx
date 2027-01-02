import React, { useState, useEffect } from 'react';
import { Alert, Badge, Button, Card, Modal } from "../../components/ui/index.js";
import { acceptTrade, declineTrade, getTradeRequests, rejectTrade } from "../../service/api.js";
import GameCard from "../../components/GameCard/GameCard.jsx";
import Loader from "../../components/Loader/Loader.jsx";

function TradeRequests({ currentUser }) {
    const [tradeRequests, setTradeRequests] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTradeRequest, setSelectedTradeRequest] = useState(null);
    const [tradeActionError, setTradeActionError] = useState(null);
    const [tradeActionLoading, setTradeActionLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        getTradeRequests()
            .then((data) => {
                setTradeRequests(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch((err) => {
                setLoading(false);
                setError(err.message || 'Failed to fetch trade requests.');
                setTradeRequests([]);
            });
    }, []);

    const isSelectedOutgoing =
        selectedTradeRequest &&
        currentUser?.id != null &&
        String(selectedTradeRequest.sender) === String(currentUser.id);
    const isSelectedPending = selectedTradeRequest && selectedTradeRequest.accepted === null;

    const handleTradeAction = (action) => {
        if (!selectedTradeRequest) return;
        setTradeActionError(null);
        setTradeActionLoading(true);

        const requestFn =
            action === 'accept'
                ? acceptTrade
                : action === 'reject'
                    ? rejectTrade
                    : declineTrade;

        requestFn(selectedTradeRequest.id)
            .then((updated) => {
                if (action === 'decline') {
                    setTradeRequests((prev) => prev.filter((item) => item.id !== selectedTradeRequest.id));
                } else {
                    setTradeRequests((prev) =>
                        prev.map((item) => (item.id === selectedTradeRequest.id ? updated : item))
                    );
                }
                setIsModalOpen(false);
                setSelectedTradeRequest(null);
            })
            .catch((err) => {
                setTradeActionError(err.message || 'Failed to update trade request.');
            })
            .finally(() => {
                setTradeActionLoading(false);
            });
    };

    return (
        <>
            <Card title="Trade requests">
                <div className="trade-requests">
                    {loading ? (
                        <Loader />
                    ) : error ? (
                        <div className="member-search__empty">Error: {error}</div>
                    ) : tradeRequests.length === 0 ? (
                        <div className="member-search__empty">No trade requests found.</div>
                    ) : (
                        <div className="trade-requests__list">
                            {tradeRequests.map((request) => {
                                const isOutgoing =
                                    currentUser?.id != null &&
                                    String(request.sender) === String(currentUser.id);
                                const statusLabel =
                                    request.accepted === true
                                        ? "Accepted"
                                        : request.accepted === false
                                            ? "Rejected"
                                            : "Pending";
                                const statusVariant =
                                    request.accepted === true
                                        ? "success"
                                        : request.accepted === false
                                            ? "danger"
                                            : "brass";

                                return (
                                    <button
                                        key={request.id}
                                        type="button"
                                        className="trade-request__item"
                                        onClick={() => {
                                            setSelectedTradeRequest(request);
                                            setIsModalOpen(true);
                                        }}
                                    >
                                        <div className="trade-request__info">
                                            <span className="trade-request__title">
                                                {isOutgoing ? "Outgoing" : "Incoming"} trade #{request.id}
                                            </span>
                                            <span className="trade-request__meta">
                                                {isOutgoing ? `To user #${request.receiver}` : `From user #${request.sender}`}
                                                {" · "}
                                                {request.sender_items?.length || 0} offered / {request.receiver_items?.length || 0} requested
                                            </span>
                                        </div>
                                        <Badge variant={statusVariant} dot>
                                            {statusLabel}
                                        </Badge>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </Card>

            <Modal
                onClose={() => {
                    setIsModalOpen(false);
                    setTradeActionError(null);
                }}
                isOpen={isModalOpen}
                size="lg"
                title={selectedTradeRequest ? `Trade Request #${selectedTradeRequest.id}` : "Trade Request"}
                footer={
                    selectedTradeRequest && isSelectedPending ? (
                        isSelectedOutgoing ? (
                            <Button
                                variant="danger"
                                disabled={tradeActionLoading}
                                onClick={() => handleTradeAction('decline')}
                            >
                                Decline
                            </Button>
                        ) : (
                            <>
                                <Button
                                    variant="danger"
                                    disabled={tradeActionLoading}
                                    onClick={() => handleTradeAction('reject')}
                                >
                                    Reject
                                </Button>
                                <Button
                                    variant="primary"
                                    disabled={tradeActionLoading}
                                    onClick={() => handleTradeAction('accept')}
                                >
                                    Accept
                                </Button>
                            </>
                        )
                    ) : null
                }
            >
                {selectedTradeRequest && (
                    <div className="trade-modal">
                        {tradeActionError && <Alert msg={tradeActionError} type="danger" />}
                        <section className="trade-modal__section">
                            <h3 className="trade-modal__heading">
                                Offered cards ({selectedTradeRequest.sender_items?.length || 0})
                            </h3>
                            {selectedTradeRequest.sender_items?.length ? (
                                <div className="trade-modal__cards-grid">
                                    {selectedTradeRequest.sender_items.map((item) => {
                                        const card = item.card || item;
                                        return (
                                            <GameCard
                                                key={item.id ?? card.id}
                                                name={card.name}
                                                picture={card.picture || card.imageUrl}
                                                rarity={card.rarity}
                                                type={card.type}
                                                attack={card.attack}
                                                health={card.health}
                                                description={card.description}
                                                story={card.story}
                                            />
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="member-search__status">No offered cards.</p>
                            )}
                        </section>

                        <section className="trade-modal__section">
                            <h3 className="trade-modal__heading">
                                Requested cards ({selectedTradeRequest.receiver_items?.length || 0})
                            </h3>
                            {selectedTradeRequest.receiver_items?.length ? (
                                <div className="trade-modal__cards-grid">
                                    {selectedTradeRequest.receiver_items.map((item) => {
                                        const card = item.card || item;
                                        return (
                                            <GameCard
                                                key={item.id ?? card.id}
                                                name={card.name}
                                                picture={card.picture || card.imageUrl}
                                                rarity={card.rarity}
                                                type={card.type}
                                                attack={card.attack}
                                                health={card.health}
                                                description={card.description}
                                                story={card.story}
                                            />
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="member-search__status">No requested cards.</p>
                            )}
                        </section>
                    </div>
                )}
            </Modal>
        </>
    );
}

export default TradeRequests;
