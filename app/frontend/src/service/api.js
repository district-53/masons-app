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
    const isForm = expeditionData instanceof FormData;
    return fetchFromApi(API_BASE_URL, 'expeditions/', {
        method: 'POST',
        headers: isForm ? {} : { 'Content-Type': 'application/json' },
        body: isForm ? expeditionData : JSON.stringify(expeditionData)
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

function deleteExpedition(expeditionId) {
    return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/delete/`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json'
        }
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
    const isForm = findingData instanceof FormData;
    return fetchFromApi(API_BASE_URL, 'findings/', {
        method: 'POST',
        headers: isForm ? {} : { 'Content-Type': 'application/json' },
        body: isForm ? findingData : JSON.stringify(findingData)
    });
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

function createTrade(tradeData) {
    return fetchFromApi(API_BASE_URL, 'trade/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(tradeData),
    });
}

function acceptTrade(tradeId) {
    return fetchFromApi(API_BASE_URL, `trade/${tradeId}/accept/`, {
        method: 'POST',
        credentials: 'include',
    });
}

function rejectTrade(tradeId) {
    return fetchFromApi(API_BASE_URL, `trade/${tradeId}/reject/`, {
        method: 'POST',
        credentials: 'include',
    });
}

function declineTrade(tradeId) {
    return fetchFromApi(API_BASE_URL, `trade/${tradeId}/decline/`, {
        method: 'POST',
        credentials: 'include',
    });
}

// Trades

function getTradeRequests() {
    return fetchFromApi(API_BASE_URL, 'trades/', {
        credentials: 'include',
    });
}

function acceptTradeRequest(tradeRequestId) {
    return fetchFromApi(API_BASE_URL, `trades/${tradeRequestId}/accept/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
    });
}

function rejectTradeRequest(tradeRequestId) {
    return fetchFromApi(API_BASE_URL, `trades/${tradeRequestId}/reject/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
    });
}

function declineTradeRequest(tradeRequestId) {
    return fetchFromApi(API_BASE_URL, `trades/${tradeRequestId}/decline/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
    });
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

function getMemberCollection(memberId) {
    return fetchFromApi(API_BASE_URL, `members/${memberId}/collection/`, {
        credentials: 'include',
    });
}

// Duels

function listDuels() {
    return fetchFromApi(API_BASE_URL, 'duels/', {
        credentials: 'include',
    });
}

function getDuel(duelId) {
    return fetchFromApi(API_BASE_URL, `duels/${duelId}/`, {
        credentials: 'include',
    });
}

function createDuel(opponentId, cardIds) {
    return fetchFromApi(API_BASE_URL, 'duels/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ opponent_id: opponentId, card_ids: cardIds }),
    });
}

function acceptDuel(duelId, cardIds) {
    return fetchFromApi(API_BASE_URL, `duels/${duelId}/accept/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ card_ids: cardIds }),
    });
}

function declineDuel(duelId) {
    return fetchFromApi(API_BASE_URL, `duels/${duelId}/decline/`, {
        method: 'POST',
        credentials: 'include',
    });
}

function playDuelCard(duelId, cardId) {
    return fetchFromApi(API_BASE_URL, `duels/${duelId}/play/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ card_id: cardId }),
    })
}

function wipeSite(password) {
    return fetchFromApi(API_BASE_URL, 'auth/wipe/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
    });
}

// Votings

function getVoting() {
    return fetchFromApi(API_BASE_URL, 'votings/', {
        credentials: 'include',
    });
}

function createVoting() {
    return fetchFromApi(API_BASE_URL, 'votings/create/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
    });
}

function voteNo() {
    return fetchFromApi(API_BASE_URL, 'votings/no/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
    });
}

function voteYes() {
    return fetchFromApi(API_BASE_URL, 'votings/yes/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
    });
}


export {
    login, logout, editProfile, wipeSite,

    getExpeditions, getExpedition, createExpedition, joinExpedition, leaveExpedition, pickCard,

    cancelExpedition, deleteExpedition, commentOnExpedition, getFinding, getFindingList, createFinding, deleteFinding,

    getMember, getMe, getMembers,

    getCardsCatalogue, getMemberCollection, createTrade, acceptTrade, rejectTrade, declineTrade,

    getBalance, getBalanceHistory,

    getTradeRequests,

    listDuels, getDuel, createDuel, acceptDuel, declineDuel, playDuelCard,

    getVoting, createVoting, voteNo, voteYes,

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
