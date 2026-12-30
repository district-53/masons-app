import React, { useState, useEffect } from 'react';
import { Alert, Badge, Button, Card, Input, Modal } from "../../components/ui/index.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { acceptTrade, declineTrade, getMembers, getTradeRequests, rejectTrade } from "../../service/api.js";
import GameCard from "../../components/GameCard/GameCard.jsx";
import './Home.css';
import {NavLink, useNavigate, useOutletContext} from "react-router-dom";

const MIN_QUERY_LENGTH = 3;

function Home() {
    document.title = "Home | Masons App";

    const [results, setResults] = useState([]);
    const [searchInput, setSearchInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const debouncedSearchInput = useDebounce(searchInput, 300);
    const trimmedQuery = debouncedSearchInput.trim();
    const hasValidQuery = trimmedQuery.length >= MIN_QUERY_LENGTH;
    const navigate = useNavigate();
    const { currentUser } = useOutletContext() || {};

    const [tradeRequests, setTradeRequests] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTradeRequest, setSelectedTradeRequest] = useState(null);
    const [tradeActionError, setTradeActionError] = useState(null);
    const [tradeActionLoading, setTradeActionLoading] = useState(false);

    useEffect(() => {
        if (!hasValidQuery) {
            setResults([]);
            setError(null);
            setIsLoading(false);
            return;
        }

        let isCancelled = false;
        setIsLoading(true);
        setError(null);

        getMembers(trimmedQuery)
            .then((data) => {
                if (!isCancelled) {
                    setResults(Array.isArray(data) ? data.slice(0,3) : []);
                }
            })
            .catch(() => {
                if (!isCancelled) {
                    setResults([]);
                    setError("Failed to load members. Please try again.");
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [trimmedQuery, hasValidQuery]);

    useEffect(() => {
        getTradeRequests()
            .then((data) => {
                setTradeRequests(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                setTradeRequests([]);
            });
    }, []);

    const handleSearch= () => {
        void navigate(`/search?query=${trimmedQuery}`);
    };

    const getInitial = (username = "") => {
        return username.trim().charAt(0) || "?";
    };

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
        <div className="home-page">
            <Card
                title="Search for members"
            >
                <div className="member-search__controls">
                    <div className="member-search__input-row">
                        <Input
                            id="member-search-input"
                            label="Member name"
                            placeholder="Enter member name..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                        />
                        {searchInput && (
                            <Button
                                variant="primary"
                                size="md"
                                onClick={handleSearch}
                            >
                                Search
                            </Button>
                        )}
                    </div>

                    <div className="member-search__meta">
                        <span className="member-search__status">
                            {isLoading
                                ? "Searching directory..."
                                : hasValidQuery
                                    ? `Results for "${trimmedQuery}"`
                                    : `Type ${MIN_QUERY_LENGTH}+ characters to find members`}
                        </span>
                        {hasValidQuery && !isLoading && !error && (
                            <Badge variant={results.length > 0 ? "brass" : "neutral"} dot>
                                {results.length} found
                            </Badge>
                        )}
                    </div>
                </div>

                {error && <Alert msg={error} type="danger" />}

                {!error && !isLoading && hasValidQuery && results.length === 0 && (
                    <div className="member-search__empty">
                        No members found matching "{trimmedQuery}".
                    </div>
                )}

                {!error && results.length > 0 && (
                    <div className="member-search__results">
                        {results.map((member) => (
                            <div key={member.id} className="member-search__item">
                                <div className="member-search__item-main">
                                    <div className="member-search__info">
                                        <NavLink to={`/profile/${member.id}`}>
                                            <p className="member-search__name">{member.username}</p>
                                        </NavLink>
                                        {(member.first_name || member.last_name) && (
                                            <p className="member-search__sub">
                                                {[member.first_name, member.last_name].filter(Boolean).join(' ')}
                                            </p>
                                        )}
                                    </div>
                                    <Badge variant={member.rank} dot>{member.rank}</Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

            <Card title={"Trade requests"}>
                <div className="trade-requests">
                    {tradeRequests.length === 0 ? (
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
        </div>
    );
}

export default Home;
