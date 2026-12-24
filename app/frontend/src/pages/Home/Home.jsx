import React, { useState, useEffect } from 'react';
import { Alert, Badge, Button, Card, Input } from "../../components/ui/index.js";
import { useDebounce } from "../../hooks/useDebounce.js";
import { getMembers } from "../../service/api.js";
import './Home.css';
import {NavLink, useNavigate} from "react-router-dom";

const MIN_QUERY_LENGTH = 4;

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
                    setResults(Array.isArray(data) ? data : []);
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

    const handleSearch= () => {
        navigate(`/search?query=${trimmedQuery}`);
    };

    const getInitial = (username = "") => {
        return username.trim().charAt(0) || "?";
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
                            hint={
                                searchInput.trim().length > 0 && searchInput.trim().length < MIN_QUERY_LENGTH
                                    ? `Enter at least ${MIN_QUERY_LENGTH} characters to search`
                                    : undefined
                            }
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
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
        </div>
    );
}

export default Home;