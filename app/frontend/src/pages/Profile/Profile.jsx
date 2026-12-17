import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import './Profile.css';

function Profile() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchParams] = useSearchParams();

    useEffect(() => {
        // const currentUser = getCookie('token');
        const userId = searchParams.get('id') || '1';
        const timer = setTimeout(() => {
            setUser({
                id: userId,
                username: 'johndoe2007',
                email: 'john.doe@example.com',
                first_name: 'John',
                last_name: 'Doe',
                joinedAt: '2024-03-15',
                lastLogin: '2024-06-01',
                cards: [
                    {
                        name: 'yeti',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    },
                    {
                        name: 'yeti2',
                        description: 'A rare yeti card.',
                        imageUrl: 'https://media.istockphoto.com/id/1362368205/ru/%D1%84%D0%BE%D1%82%D0%BE/%D0%B9%D0%B5%D1%82%D0%B8-%D0%B8%D0%BB%D0%B8-%D0%BE%D1%82%D0%B2%D1%80%D0%B0%D1%82%D0%B8%D1%82%D0%B5%D0%BB%D1%8C%D0%BD%D1%8B%D0%B9-%D1%81%D0%BD%D0%B5%D0%B3%D0%BE%D0%B2%D0%B8%D0%BA-3d-%D0%B8%D0%BB%D0%BB%D1%8E%D1%81%D1%82%D1%80%D0%B0%D1%86%D0%B8%D1%8F.jpg?s=612x612&w=0&k=20&c=IURLTTV_1ETyYMA25yLhUosWLFH9gIZw38t4A4P-DEs=',
                        rarity: 'Legendary'
                    },
                    {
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
            setLoading(false);
        }, 600);

        return () => clearTimeout(timer);
    }, [searchParams]);

    if (loading) {
        return (
            <div className="profile-page">
                <div className="profile-loading">
                    <div className="profile-spinner" />
                    <p>Loading profile...</p>
                </div>
            </div>
        );
    }

    const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username;
    const initials = [user?.first_name?.[0], user?.last_name?.[0]]
        .filter(Boolean)
        .join('')
        .toUpperCase() || '?';

    return (
        <div className="profile-page">
            <section className="profile-header-card">

                <div className="profile-identity">
                    <div className="profile-name-row">
                        <h1 className="profile-name">{fullName}</h1>
                    </div>
                    <p className="profile-username">@{user?.username}</p>
                </div>

                <div className="profile-actions">
                    <button type="button" className="profile-btn profile-btn--primary">
                        Edit Profile
                    </button>
                </div>
            </section>

            <div className="profile-grid">
                <main className="profile-main">

                    <section className="profile-card">
                        <div className="profile-section-header">
                            <h2 className="profile-card-title">Cards</h2>
                            <span className="profile-count">{user?.cards?.length || 0}</span>
                        </div>
                        {user?.cards?.length ? (
                            <div className="profile-cards-grid">
                                {user.cards.map((card, index) => (
                                    <article key={`${card.name}-${index}`} className="collectible-card">
                                        <div className="collectible-card-media">
                                            <img
                                                src={card.imageUrl}
                                                alt={card.name}
                                                className="collectible-card-img"
                                                loading="lazy"
                                            />
                                            <span className="collectible-card-rarity">{card.rarity}</span>
                                        </div>
                                        <div className="collectible-card-body">
                                            <h3 className="collectible-card-name">{card.name}</h3>
                                            <p className="collectible-card-desc">{card.description}</p>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <p className="profile-empty">No cards yet.</p>
                        )}
                    </section>

                    <section className="profile-card">
                        <div className="profile-section-header">
                            <h2 className="profile-card-title">Expeditions</h2>
                            <span className="profile-count">{user?.expeditions?.length || 0}</span>
                        </div>
                        {user?.expeditions?.length ? (
                            <ul className="expeditions-list">
                                {user.expeditions.map((exp) => (
                                    <li key={exp.id} className="expedition-row">
                                        <Link
                                            to={`/expeditions/${exp.id}`}
                                            className="expedition-link"
                                        >
                                            {exp.name}
                                        </Link>
                                        <span className={`expedition-status expedition-status--${exp.status}`}>
                                            {exp.status}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="profile-empty">No expeditions yet.</p>
                        )}
                    </section>
                </main>

                <aside className="profile-sidebar">
                    <section className="profile-card">
                        <h2 className="profile-card-title">Activity</h2>
                        <dl className="profile-stats-list">
                            <div className="profile-stat-item">
                                <dt>Joined At</dt>
                                <dd className="profile-mono">{user?.joinedAt || '—'}</dd>
                            </div>
                            <div className="profile-stat-item">
                                <dt>Last Login</dt>
                                <dd className="profile-mono">{user?.lastLogin || '—'}</dd>
                            </div>
                            <div className="profile-stat-item">
                                <dt>Cards</dt>
                                <dd className="profile-mono">{user?.cards?.length || 0}</dd>
                            </div>
                            <div className="profile-stat-item">
                                <dt>Expeditions</dt>
                                <dd className="profile-mono">{user?.expeditions?.length || 0}</dd>
                            </div>
                        </dl>
                    </section>
                </aside>
            </div>
        </div>
    );
}

export default Profile;
