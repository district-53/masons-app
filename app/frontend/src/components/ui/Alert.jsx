import React from "react";
import "./Alert.css";

function Alert({msg, type}) {
   return (<div className={`alert alert-${type}`} role="alert">
        {msg}
    </div>);
}

export default Alert;