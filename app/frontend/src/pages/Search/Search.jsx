import React, {useEffect, useState} from "react";
import {NavLink, useSearchParams} from "react-router-dom";
import { getMembers } from "../../service/api.js";
import Loader from "../../components/Loader/Loader.jsx";
import {Alert, Badge, Button, Card, Input} from "../../components/ui/index.js";
import './Search.css';
const MIN_QUERY_LENGTH = 3;

function Search() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const [results, setResults] = useState([]);
    const [searchInput, setSearchInput] = useState("");

    const query = searchParams.get("query") || "";

    useEffect(() => {
        getMembers(query)
            .then((data) => {
                setResults(Array.isArray(data) ? data : []);
            })
            .catch((error) => {
                setError(error);
            })
            .finally(() => setIsLoading(false));
    }, [query]);

    function handleSearch() {
        if (searchInput.trim().length >= MIN_QUERY_LENGTH) {
            setSearchParams({ query: searchInput.trim() });
        } else {
            alert(`Please enter at least ${MIN_QUERY_LENGTH} characters to search.`);
        }
    }

    if (isLoading) {
        return <Loader msg={"Searching..."}/>;
    }

    if (error) {
        return <Alert msg={`Error: ${error.message}`} type="error" />;
    }

    return (
        <div>
            <Card title={`Search Results for "${query}"`}>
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
                {results.length > 0 ? (
                    <ul className="search-results">
                        {results.map((member) => (
                            <li key={member.id} className="search-results__item">
                                <div className="search-results__row">
                                    <NavLink to={`/profile/${member.id}`}>
                                        <p className="search-results__name">{member.username}</p>
                                    </NavLink>
                                    <Badge variant={member.rank} dot>{member.rank}</Badge>
                                </div>
                                {(member.first_name || member.last_name) && (
                                    <p className="search-results__sub">
                                        {[member.first_name, member.last_name].filter(Boolean).join(' ')}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p>No results found.</p>
                )}
            </Card>
        </div>
    );
}

export default Search;
