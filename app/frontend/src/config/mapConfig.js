import L from 'leaflet';

export const TYPE_STYLES = {
    creature: { color: '#d9534f', label: 'Creature' },
    phenomenon: { color: '#38bdf8', label: 'Phenomenon' },
    artifact: { color: '#e6b800', label: 'Artifact' },
    place: { color: '#4caf50', label: 'Place' },
    other: { color: '#9ca3af', label: 'Other' },
};

export const FINDING_TYPE_STYLES = {
    relic: { color: '#e6b800', label: 'Relic' },
    document: { color: '#60a5fa', label: 'Document' },
    speciment: { color: '#34d399', label: 'Specimen' },
    device: { color: '#a78bfa', label: 'Device' },
    unknown: { color: '#9ca3af', label: 'Unknown' },
};

export const FINDING_TYPES = [
    { value: 'relic', label: 'Relic' },
    { value: 'document', label: 'Document' },
    { value: 'speciment', label: 'Specimen' },
    { value: 'device', label: 'Device' },
    { value: 'unknown', label: 'Unknown' },
];

const PIN_COLOR_FALLBACK = TYPE_STYLES.other.color;
const CUSTOM_PIN_COLOR = '#c8a45d';

function createPinSvg(color) {
    return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="28" height="42">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z" fill="${color}" stroke="#111" stroke-width="1.2"/>
            <circle cx="12" cy="12" r="4.5" fill="#141414"/>
        </svg>
    `;
}

export function getPinIcon(kind, className = 'map-pin-icon', popupAnchor) {
    const color = TYPE_STYLES[kind]?.color || PIN_COLOR_FALLBACK;
    return L.divIcon({
        html: createPinSvg(color),
        className,
        iconSize: [28, 42],
        iconAnchor: [14, 42],
        ...(popupAnchor ? { popupAnchor } : {}),
    });
}

function createFindingPinSvg(color) {
    return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="28" height="28">
            <path d="M14 2L26 14L14 26L2 14Z" fill="${color}" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/>
            <circle cx="14" cy="14" r="4" fill="#141414"/>
        </svg>
    `;
}

export function getFindingPinIcon(type, className = 'map-pin-icon', popupAnchor) {
    const color = FINDING_TYPE_STYLES[type]?.color || PIN_COLOR_FALLBACK;
    return L.divIcon({
        html: createFindingPinSvg(color),
        className,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        ...(popupAnchor ? { popupAnchor } : {}),
    });
}

export const CUSTOM_PIN_ICON = L.divIcon({
    html: createPinSvg(CUSTOM_PIN_COLOR),
    className: 'map-pin-icon',
    iconSize: [28, 42],
    iconAnchor: [14, 42],
    popupAnchor: [0, -38],
});
