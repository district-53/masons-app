import React from 'react';
import { useOutletContext } from "react-router-dom";
import MemberSearch from "./MemberSearch.jsx";
import TradeRequests from "./TradeRequests.jsx";
import Voting from './Voting.jsx';
import './Home.css';

function Home() {
    document.title = "Home | Masons App";

    const { currentUser } = useOutletContext() || {};

    return (
        <div className="home-page">
            <Voting currentUser={currentUser} />
            <MemberSearch />
            <TradeRequests currentUser={currentUser} />
        </div>
    );
}

export default Home;
