import fetchFromApi from "../utils/fetch.js";
import getCookie from "../utils/cookie.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// Auth

function login(email, password) {
    return fetchFromApi(API_BASE_URL, 'auth/login/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ email, password })
    });
}

function logout() {
    return fetchFromApi(API_BASE_URL, 'auth/logout/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
    });
}

function editProfile(profileData) {
    return fetchFromApi(API_BASE_URL, 'auth/me/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(profileData)
    });
}

// Expeditions

function getExpeditions() {
    return fetchFromApi(API_BASE_URL, 'expeditions/');
}

function getExpedition(id) {
    return fetchFromApi(API_BASE_URL, `expeditions/${id}`, {
        method: 'get',
        headers: {
            'Content-Type': 'application/json'
        }
    })
}

function createExpedition(expeditionData) {
    return fetchFromApi(API_BASE_URL, 'expeditions/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(expeditionData)
    })
}

function joinExpedition(expeditionId) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/join/`, {
        method: 'POST'
    });
}

function leaveExpedition(expeditionId) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/leave/`, {
        method: 'POST'
    });
}

function commentOnExpedition(expeditionId, comment) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/comments`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ comment })
    });
}

// Invites

function createInvite(email) {
    return fetch(`${API_BASE_URL}/invites/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCookie('csrftoken') || '',
        },
        credentials: 'include',
        body: JSON.stringify({ email }),
    });
}

function checkInvite(token) {
    return fetchFromApi(API_BASE_URL, `invites/${token}/`);
}

function register(username, password) {
    return fetchFromApi(API_BASE_URL, 'auth/register/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
    });
}

// Members

function getMe() {
    return fetchFromApi(API_BASE_URL, 'member/me/', {
        credentials: 'include',
    });
}

function getMember(memberId) {
    return fetchFromApi(API_BASE_URL, `member/${memberId}/`, {
        credentials: 'include',
    });
}

// Cards

function getCardsCatalogue() {
    return fetchFromApi(API_BASE_URL, 'cards')
}


export {
    login, logout, editProfile,

    getExpeditions, getExpedition, createExpedition, joinExpedition, leaveExpedition,
    commentOnExpedition,

    getMember, getMe,

    getCardsCatalogue,

    createInvite, checkInvite, register
};

export async function leaveBrotherhood(password) {
    const response = await fetch('/api/auth/me/', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken') || '',
         },
        credentials: 'include',
        body: JSON.stringify({ password }),
    });
    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || data.message || 'Failed to leave the brotherhood');
    }
}
