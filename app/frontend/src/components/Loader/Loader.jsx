import React from "react";
import './Loader.css';

function Loader() {
    return (
        <div className="page-loading">
            <div className="spinner" />
            <p>Loading profile...</p>
        </div>
    )
}

export default Loader;