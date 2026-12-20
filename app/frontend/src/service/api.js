import fetchFromApi from "../utils/fetch.js";
import getCookie from "../utils/cookie.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// Expeditions

function getExpeditions() {
    return fetchFromApi(API_BASE_URL, 'expeditions');
}

function getExpedition(id) {
    return Promise.resolve(
        {
            "id": 1,
            "title": "Yeti in Carpathians",
            "description": "Seen near Hoverla",
            "kind": "creature",
            "status": "finished",
            "latitude": "48.160200",
            "longitude": "24.500000",
            "starts_at": "2026-12-13T15:35:52.394516Z",
            "ends_at": "2026-12-14T15:35:52.394516Z",
            "max_members": 5,
            "joined": false
    }
    );
}

function createExpedition(expeditionData) {
    // return fetchFromApi(API_BASE_URL, 'expeditions', {
    //     method: 'POST',
    //     headers: {
    //         'Content-Type': 'application/json'
    //     },
    //     body: JSON.stringify(expeditionData)
    // })

    return new Response(
        JSON.stringify(expeditionData),
      {
            status: 201,
            statusText: "OK",
            headers: { "Content-Type": "application/json" }
        }
    )
}

function joinExpedition(expeditionId) {
    // return fetchFromApi(API_BASE_URL, `expeditions/${expeditionId}/join`, {
    //     method: 'POST'
    // });

    return new Response(
        JSON.stringify({id: expeditionId, message: "Successfully joined the expedition."}),
      {
            status: 201,
            statusText: "OK",
            headers: { "Content-Type": "application/json" }
        }
    )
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

// Members

function getMe() {
    // return fetchFromApi(API_BASE_URL, 'members/me');
    return Promise.resolve({
                id: 1,
                username: 'johndoe2007',
                email: 'john.doe@example.com',
                first_name: 'John',
                last_name: 'Doe',
                joinedAt: '2024-03-15',
                lastLogin: '2024-06-01',
                cards: [
                    {
                        id: 1,
                        name: 'yeti',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    },
                    {
                        id: 2,
                        name: 'yeti',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    },
                    {
                        id: 3,
                        name: 'yeti',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    }
                ],
                expeditions: [
                    {
                        id: 1,
                        name: 'Expedition to the Himalayas',
                        description: 'A challenging expedition to the Himalayas.',
                        status: 'completed',
                    },
                    {
                        id: 2,
                        name: 'Expedition to the Himalayas',
                        description: 'A challenging expedition to the Himalayas.',
                        status: 'completed',
                    },
                    {
                        id: 3,
                        name: 'Expedition to the Himalayas',
                        description: 'A challenging expedition to the Himalayas.',
                        status: 'completed',
                    }
                ]
            });
}

function getMember(memberId) {
    return Promise.resolve({
                id: memberId,
                username: 'johndoe2007',
                email: 'john.doe@example.com',
                first_name: 'John',
                last_name: 'Doe',
                joinedAt: '2024-03-15',
                lastLogin: '2024-06-01',
                cards: [
                    {
                        id: 1,
                        name: 'yeti',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    },
                    {
                        id: 2,
                        name: 'yeti',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    },
                    {
                        id: 3,
                        name: 'yeti',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    }
                ],
                expeditions: [
                    {
                        id: 1,
                        name: 'Expedition to the Himalayas',
                        description: 'A challenging expedition to the Himalayas.',
                        status: 'completed',
                    },
                    {
                        id: 2,
                        name: 'Expedition to the Himalayas',
                        description: 'A challenging expedition to the Himalayas.',
                        status: 'completed',
                    },
                    {
                        id: 3,
                        name: 'Expedition to the Himalayas',
                        description: 'A challenging expedition to the Himalayas.',
                        status: 'completed',
                    }
                ]
            });
}

function getCardsCatalogue() {
    // return fetchFromApi(API_BASE_URL, 'cards')
    return Promise.resolve([
        {
            id: 1,
            name: 'Yeti',
            description: 'A rare yeti card.',
            rarity: 'Legendary',
            imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
        },
        {
            id: 2,
            name: 'Golden sword',
            description: 'A rare golden sword card.',
            rarity: 'Epic',
            imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQI8-9G3yOHHYS_7M7xCjXqQE_af-ay6B_zhNCHEsuxsg&s=10'
        },
        {
            id: 3,
            name: 'Yeti',
            description: 'A rare yeti card.',
            rarity: 'Legendary',
            imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
        },
        {
            id: 4,
            name: 'Golden sword',
            description: 'A rare golden sword card.',
            rarity: 'Rare',
            imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQI8-9G3yOHHYS_7M7xCjXqQE_af-ay6B_zhNCHEsuxsg&s=10'
        },
        {
            id: 5,
            name: 'Yeti',
            description: 'A rare yeti card.',
            rarity: 'Common',
            imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
        },
        {
            id: 6,
            name: 'Golden sword',
            description: 'A rare golden sword card.',
            rarity: 'Epic',
            imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQI8-9G3yOHHYS_7M7xCjXqQE_af-ay6B_zhNCHEsuxsg&s=10'
        },
        {
            id: 7,
            name: 'Yeti',
            description: 'A rare yeti card.',
            rarity: 'Legendary',
            imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
        },
        {
            id: 8,
            name: 'Golden sword',
            description: 'A rare golden sword card.',
            rarity: 'Epic',
            imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQI8-9G3yOHHYS_7M7xCjXqQE_af-ay6B_zhNCHEsuxsg&s=10'
        }
    ]);
}


export {
    getExpeditions, getExpedition, createExpedition, joinExpedition,
    getMember, getMe,
    getCardsCatalogue,
    createInvite
};
