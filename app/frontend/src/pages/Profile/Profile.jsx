import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import './Profile.css';
import Loader from "../../components/Loader/Loader.jsx";
import Expedition from "./Expedition.jsx";
import Card from "./Card.jsx";
import {Modal, Input, Button, Checkbox, Alert} from "../../components/ui/index.js";

function Profile() {
    const [user, setUser] = useState(null);
    const [currentUser, setCurrentUser] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [firstname, setFirstname] = useState('');
    const [lastname, setLastname] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [emailNotifications, setEmailNotifications] = useState(false);
    const [publicCards, setPublicCards] = useState(false);


    const params = useParams();

    function handleEditProfile() {
        setFirstname(user?.first_name || '');
        setLastname(user?.last_name || '');
        setUsername(user?.username || '');
        setIsModalOpen(true);
    }

    function handleCheckboxMailNotifications(event) {
        setEmailNotifications(!emailNotifications);
    }

    function handleCheckboxPublicCards(event) {
        setPublicCards(!publicCards);
    }

    function handleSaveChanges(event) {
        event.preventDefault();
        setSuccess(false);
        const errors = [];
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;

        if (!username) {
            errors.push('Username is required');
        } else if (username.length <= 5) {
            errors.push('Username must be at least 5 characters long');
        } else if (username.length >= 20) {
            errors.push('Username must be no more than 20 characters long');
        }

        if (!firstname) {
            errors.push('First name is required');
        } else if (firstname.length <= 2) {
            errors.push('First name must be at least 2 characters long');
        } else if (firstname.length >= 50) {
            errors.push('First name must be no more than 50 characters long');
        }

        if (!lastname) {
            errors.push('Last name is required');
        } else if (lastname.length <= 2) {
            errors.push('Last name must be at least 2 characters long');
        } else if (lastname.length >= 50) {
            errors.push('Last name must be no more than 50 characters long');
        }


        if (errors.length > 0) {
            setError(errors.map(err => `• ${err}`).join('\n'));
            return;
        }
        setError('');
        setSuccess(true);

        setTimeout(() => {
            setSuccess(false);
        }, 3000);

        console.log('Saving changes:', { firstname, lastname, username, password, newPassword, emailNotifications, publicCards });
    }

    useEffect(() => {
        const userId = params.id;
        if (!userId) {
            const currentUser = 1;
            setCurrentUser(true);
        }  // if no user id, then get the current user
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
    }, [params]);

    if (loading) {
        return (
            <div className="profile-page">
                <Loader/>
            </div>
        );
    }

    const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username;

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
                    {currentUser && (
                        <Button type="button" className="profile-btn profile-btn--primary" onClick={handleEditProfile}>
                            Edit Profile
                        </Button>
                    )}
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
                                    <Card
                                        key={index}
                                        name={card.name}
                                        description={card.description}
                                        imageUrl={card.imageUrl}
                                        rarity={card.rarity}
                                    />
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
                                    <Expedition
                                        id={exp.id}
                                        key={exp.id}
                                        name={exp.name}
                                        status={exp.status}
                                    />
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
            <Modal
                title="Edit Profile"
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            >
                <form className="profile-modal-form" onSubmit={handleSaveChanges}>
                    <div style={{ display: 'flex', gap: '16px' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                            <Input
                              id="firstname"
                              label="First name"
                              placeholder="John"
                              mono
                              autoComplete="firstname"
                              value={firstname}
                              onChange={(e) => setFirstname(e.target.value)}
                            />
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <Input
                              id="lastname"
                              label="Last name"
                              placeholder="Doe"
                              mono
                              autoComplete="lastname"
                              value={lastname}
                              onChange={(e) => setLastname(e.target.value)}
                            />
                          </div>
                        </div>
                    <Input
                              id="username"
                              label="Username"
                              placeholder="username"
                              mono
                              autoComplete="username"
                              value={username}
                              onChange={(e) => setUsername(e.target.value)}
                            />
                    <Input
                              id="password"
                              label="Old password"
                              placeholder="password"
                              mono
                              autoComplete="password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                            />
                    <Input
                              id="newPassword"
                              label="New password"
                              placeholder="new password"
                              mono
                              autoComplete="new-password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                            />

                    <div className="profile-modal-checkboxes">
                        <Checkbox
                            inputId="emailNotifications"
                            label={"Receive email notifications"}
                            onChange={handleCheckboxMailNotifications}
                            checked={emailNotifications}
                        />
                        <Checkbox
                            inputId="publicCards"
                            label={"Make my cards public"}
                            onChange={handleCheckboxPublicCards}
                            checked={publicCards}
                        />
                    </div>
                    {error && (<Alert msg={error} type="warning" />)}
                    {success && (<Alert msg={"Changes saved successfully!"} type="success" />)}
                    <Button type="submit">Save Changes</Button>
                </form>
            </Modal>
        </div>
    );
}

export default Profile;
