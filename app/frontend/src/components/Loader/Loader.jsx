import React from "react";
import './Loader.css';

function Loader({msg}) {
    return (
        <div className="page-loading">
            <div className="spinner" />
            <p>{msg || "Loading..."}</p>
        </div>
    )
}

export default Loader;