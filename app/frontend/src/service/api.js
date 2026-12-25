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
    return fetchFromApi(API_BASE_URL, `expeditions/${id}/`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    });
}

function createExpedition(expeditionData) {
    return fetchFromApi(API_BASE_URL, 'expeditions/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(expeditionData)
    });
}

function joinExpedition(expeditionId, investment) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/join/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ investment })
    });
}

function pickCard(expeditionId, rewardCardId) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/pick/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reward_card: rewardCardId })
    });
}

function leaveExpedition(expeditionId) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/leave/`, {
        method: 'POST'
    });
}

function cancelExpedition(expeditionId) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/cancel/`, {
        method: 'POST'
    });
}

function commentOnExpedition(expeditionId, text) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/comments/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text })
    });
}

function getFindingList() {
    return fetchFromApi(API_BASE_URL, 'findings/');
}

function getFinding(id) {
    return fetchFromApi(API_BASE_URL, `findings/${id}`, {
        method: 'get',
        headers: {
            'Content-Type': 'application/json'
        }
    })
}

function createFinding(findingData) {
    return fetchFromApi(API_BASE_URL, 'findings/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(findingData)
    })
}

function deleteFinding(findingId) {
    return fetchFromApi(API_BASE_URL, `findings/${findingId}/delete/`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json'
        }
    });
}

// Cards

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

function getMembers(searchQuery, limit) {
    let endpoint = 'members/';
    if (searchQuery) {
        endpoint += `?search=${searchQuery}`;
    }
    return fetchFromApi(API_BASE_URL, endpoint, {
        credentials: 'include',
    });
}

// Cards

function getCardsCatalogue() {
    return fetchFromApi(API_BASE_URL, 'cards');
}

// Balance

function getBalance() {
    return fetchFromApi(API_BASE_URL, 'balance/', {
        credentials: 'include',
    });
}

function getBalanceHistory() {
    return fetchFromApi(API_BASE_URL, 'balance/history/', {
        credentials: 'include',
    });
}

export {
    login, logout, editProfile,

    getExpeditions, getExpedition, createExpedition, joinExpedition, leaveExpedition, pickCard,
    cancelExpedition, commentOnExpedition,
    getFinding, getFindingList, createFinding, deleteFinding,

    getMember, getMe, getMembers,

    getCardsCatalogue,

    getBalance, getBalanceHistory,

    createInvite, checkInvite, register
};
