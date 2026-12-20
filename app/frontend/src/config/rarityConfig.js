export const RARITY_COLORS = {
    common: {
        color: '#c2cbd6',
        borderColor: 'rgba(163, 173, 184, 0.7)',
        backgroundColor: 'rgba(22, 26, 32, 0.9)',
    },
    uncommon: {
        color: '#6fd3a7',
        borderColor: 'rgba(111, 211, 167, 0.7)',
        backgroundColor: 'rgba(14, 34, 27, 0.9)',
    },
    rare: {
        color: '#7abaff',
        borderColor: 'rgba(108, 178, 255, 0.7)',
        backgroundColor: 'rgba(14, 29, 48, 0.9)',
    },
    epic: {
        color: '#ccaaff',
        borderColor: 'rgba(192, 155, 255, 0.7)',
        backgroundColor: 'rgba(30, 18, 48, 0.9)',
    },
    legendary: {
        color: '#f0c467',
        borderColor: 'rgba(230, 184, 92, 0.8)',
        backgroundColor: 'rgba(42, 30, 11, 0.9)',
    },
    mythic: {
        color: '#ff8a93',
        borderColor: 'rgba(242, 124, 133, 0.75)',
        backgroundColor: 'rgba(46, 15, 20, 0.9)',
    },
};

export const DEFAULT_RARITY_COLOR = {
    color: 'var(--accent-brass)',
    borderColor: 'var(--border-brass)',
    backgroundColor: 'rgba(11, 12, 14, 0.9)',
};

export function getRarityStyle(rarity) {
    if (!rarity) {
        return DEFAULT_RARITY_COLOR;
    }

    const key = String(rarity).trim().toLowerCase();
    return RARITY_COLORS[key] || DEFAULT_RARITY_COLOR;
}
