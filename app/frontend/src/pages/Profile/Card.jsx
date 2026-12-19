import React from "react";
import { getRarityStyle } from "../../config/rarityConfig.js";

function Card({ name, description, imageUrl, rarity }) {
    return (<article className="collectible-card">
                <div className="collectible-card-media">
                    <img
                        src={imageUrl}
                        alt={name}
                        className="collectible-card-img"
                        loading="lazy"
                    />
                    {rarity && (
                        <span
                            className="collectible-card-rarity"
                            style={getRarityStyle(rarity)}
                        >
                            {rarity}
                        </span>
                    )}
                </div>
                <div className="collectible-card-body">
                    <h3 className="collectible-card-name">{name}</h3>
                    <p className="collectible-card-desc">{description}</p>
                </div>
            </article>)
}

export default Card;