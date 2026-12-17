import React from "react";
import {Link} from "react-router-dom";

function Expedition({id, name, status}) {
    return (
        <li className="expedition-row">
            <Link
                to={`/expeditions/${id}`}
                className="expedition-link"
            >
                {name}
            </Link>
            <span className={`expedition-status expedition-status--${status}`}>
                {status}
            </span>
        </li>
    )
}

export default Expedition;