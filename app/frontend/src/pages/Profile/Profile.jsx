import React, { useState, useEffect } from 'react';
import {useNavigate, useOutletContext, useParams} from 'react-router-dom';
import './Profile.css';
import Loader from "../../components/Loader/Loader.jsx";
import Expedition from "./Expedition.jsx";
import GameCard from "../../components/GameCard/GameCard.jsx";
import Invite from "./Invite.jsx";
import Balance from "./Balance.jsx";
import Compromised from "./Compromised.jsx";
import {Modal, Input, Badge, Button, Checkbox, Alert, Tooltip} from "../../components/ui/index.js";
import {createTrade, editProfile, getMember, leaveBrotherhood} from "../../service/api.js";
import {formatDate} from "../../utils/formatters.js";

function LeaveBrotherhood({ isOpen, onClose }) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const navigate = useNavigate();

    function handleClose() {
        if (submitting) return;
        setPassword('');
        setError(null);
        onClose();
    }

    function handleSubmit(event) {
        event.preventDefault();
        if (submitting) return;

        if (!password) {
            setError('Password is required');
            return;
        }

        setError(null);
        setSubmitting(true);

        leaveBrotherhood(password)
            .then(() => {
                void navigate('/authorization', { replace: true });
            })
            .catch((err) => {
                setError('Error: ' + err.message);
                setSubmitting(false);
            });
    }

    return (
        <Modal title="Leave the brotherhood" isOpen={isOpen} onClose={handleClose}>
            <form className="profile-modal-form" onSubmit={handleSubmit}>
                <p>Are you sure you want to leave the brotherhood? Enter your password to confirm.</p>
                <Input
                    id="leavePassword"
                    type="password"
                    label="Password"
                    placeholder="password"
                    mono
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                {error && (<Alert msg={error} type="warning" />)}
                <Button type="button" className="profile-btn profile-btn--secondary" onClick={handleClose} disabled={submitting}>
                    Cancel
                </Button>
                <Button type="submit" className="profile-btn profile-btn--danger" disabled={submitting}>
                    {submitting ? 'Leaving...' : 'Leave the brotherhood'}
                </Button>
            </form>
        </Modal>
    );
}

function Profile() {
    document.title = 'Profile | Masons App';

    const { currentUser: me } = useOutletContext() || {};
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [currentUser, setCurrentUser] = useState(false);
    const [loading, setLoading] = useState(true);
    const [pageError, setPageError] = useState(null);
    const [formError, setFormError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isInviteOpen, setIsInviteOpen] = useState(false);
    const [isLeaveOpen, setIsLeaveOpen] = useState(false);
    const [isCompromisedOpen, setIsCompromisedOpen] = useState(false);
    const [isTradeRequestOpen, setIsTradeRequestOpen] = useState(false);

    const [firstname, setFirstname] = useState('');
    const [lastname, setLastname] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [emailNotifications, setEmailNotifications] = useState(false);
    const [publicCards, setPublicCards] = useState(false);

    const [tradeSenderItems, setTradeSenderItems] = useState([]);
    const [tradeReceiverItems, setTradeReceiverItems] = useState([]);
    const [tradeError, setTradeError] = useState(null);
    const [tradeSuccess, setTradeSuccess] = useState(false);


    const params = useParams();

    function handleEditProfile() {
        setFirstname(user?.first_name || '');
        setLastname(user?.last_name || '');
        setUsername(user?.username || '');
        setPassword('');
        setNewPassword('');
        setEmailNotifications(user?.gets_news || false);
        setPublicCards(user?.collection_visible || false);
        setIsModalOpen(true);
    }

    function handleOpenTradeRequest() {
        setTradeSenderItems([]);
        setTradeReceiverItems([]);
        setTradeError(null);
        setTradeSuccess(false);
        setIsTradeRequestOpen(true);
    }

    function handleToggleTradeItem(index, setter) {
        setter((prev) =>
            prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
        );
    }

    function handleSendTrade(event) {
        event.preventDefault();
        setTradeError(null);
        setTradeSuccess(false);

        if (tradeSenderItems.length === 0 || tradeReceiverItems.length === 0) {
            setTradeError('Select at least one card from both collections.');
            return;
        }

        createTrade({
            receiver: user.id,
            sender_items: tradeSenderItems.map((index) => me.cards[index].id),
            receiver_items: tradeReceiverItems.map((index) => user.cards[index].id),
        })
            .then(() => {
                setTradeSuccess(true);
                setTradeSenderItems([]);
                setTradeReceiverItems([]);
                setTimeout(() => {
                    setIsTradeRequestOpen(false);
                    setTradeSuccess(false);
                }, 1500);
            })
            .catch((error) => {
                setTradeError('Error: ' + error.message);
            });
    }

    function handleCheckboxMailNotifications() {
        setEmailNotifications(!emailNotifications);
    }

    function handleCheckboxPublicCards() {
        setPublicCards(!publicCards);
    }

    function handleSaveChanges(event) {
        event.preventDefault();
        setSuccess(false);
        setFormError(null);
        const errors = [];
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;

        if (!username) {
            errors.push('Username is required');
        } else if (username.length <= 5) {
            errors.push('Username must be at least 5 characters long');
        } else if (username.length >= 20) {
            errors.push('Username must be no more than 20 characters long');
        }

        if (firstname) {
           if (firstname.length <= 2) {
                errors.push('First name must be at least 2 characters long');
           } else if (firstname.length >= 50) {
                errors.push('First name must be no more than 50 characters long');
           }
        }

        if (lastname) {
            if (lastname.length <= 2) {
                errors.push('Last name must be at least 2 characters long');
            } else if (lastname.length >= 50) {
                errors.push('Last name must be no more than 50 characters long');
            }
        }

        if (newPassword && !passwordRegex.test(newPassword)) {
            errors.push('New password must be 8-20 characters long, include at least one uppercase letter, one lowercase letter, one number, and one special character');
        }

        if (newPassword && !password) {
            errors.push('Old password is required to set a new password');
        }

        if (errors.length > 0) {
            setFormError(errors.map(err => `• ${err}`).join('\n'));
            return;
        }

        editProfile({
            first_name: firstname,
            last_name: lastname,
            username: username,
            oldPassword: password,
            password: newPassword,
            email: user?.email,
            gets_news: emailNotifications,
            collection_visible: publicCards
        })
            .then((response) => {
                setSuccess(true);

                setTimeout(() => {
                    setSuccess(false);
                }, 3000);
            })
            .catch((error) => {
                setFormError('Error: ' + error.message);
            });
    }

    useEffect(() => {
        const userId = params.id;
        let isCurrentRequest = true;

        if (!me) {
            setLoading(true);
            return () => {
                isCurrentRequest = false;
            };
        }

        setLoading(true);
        setPageError(null);
        setUser(null);
        setCurrentUser(false);

        const request = userId
            ? getMember(userId).then((member) => {
                if (!isCurrentRequest) return;
                setUser(member);
                setCurrentUser(
                    me?.id != null && member?.id != null && String(me.id) === String(member.id)
                );
            })
            : Promise.resolve().then(() => {
                if (!isCurrentRequest) return;
                setUser(me);
                setCurrentUser(true);
            });

        request
            .catch(() => {
                if (isCurrentRequest) {
                    setPageError('Failed to load profile. Please try again later.');
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setLoading(false);
                }
            });
        return () => {
            isCurrentRequest = false;
        };
    }, [params.id, me]);

    if (loading) {
        return (
            <div className="profile-page">
                <Loader/>
            </div>
        );
    }

    if (pageError) {
        return <Alert msg={pageError} type="warning" />;
    }

    const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username;
    const canViewCards = currentUser || user?.collection_visible;
    const canPlay = user?.cards.length >= 5;

    return (
        <div className="profile-page">
            <section className="profile-header-card">

                <div className="profile-identity">
                    <div className="profile-name-row">
                        <h1 className="profile-name">{fullName}</h1>
                        <Badge variant={user?.rank} dot>{user?.rank}</Badge>
                    </div>
                    <p className="profile-username">@{user?.username}</p>
                </div>

                <div className="profile-actions">
                    {currentUser ? (
                        <>
                            <Button type="button" className="profile-btn profile-btn--secondary" onClick={() => setIsInviteOpen(true)}>
                                Invite a Brother
                            </Button>
                            <Button type="button" className="profile-btn profile-btn--primary" onClick={handleEditProfile}>
                                Edit Profile
                            </Button>
                            <Button type="button" className="profile-btn profile-btn--danger" onClick={() => setIsLeaveOpen(true)}>
                                Leave the brotherhood
                            </Button>
                            <Button type="button" className="profile-btn profile-btn--danger" onClick={() => setIsCompromisedOpen(true)}>
                                Compromised
                            </Button>
                        </>
                    ) : (
                        <>
                            <Tooltip
                                content={!canPlay ? 'This player cannot duel yet (needs at least 5 cards).' : ''}
                            >
                                <Button
                                    type="button"
                                    className="profile-btn profile-btn--secondary"
                                    onClick={() => navigate(`/duels?opponent=${user?.id}`)}
                                    disabled={!canPlay}
                                >
                                    Challenge to Duel
                                </Button>
                            </Tooltip>
                            {user?.collection_visible && (
                                <Button type="button" className="profile-btn profile-btn--primary" onClick={handleOpenTradeRequest}>
                                    Send trade request
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </section>

            <div className="profile-grid">
                <main className="profile-main">

                    <section className="profile-card">
                        <div className="profile-section-header">
                            <h2 className="profile-card-title">Cards</h2>
                            {canViewCards && (
                                <span className="profile-count">{user?.cards?.length || 0}</span>
                            )}
                        </div>
                        {user?.cards?.length ? (
                            <div className="profile-cards-grid">
                                {user.cards.map((card, index) => (
                                    <GameCard
                                        key={index}
                                        name={card.name}
                                        picture={card.imageUrl}
                                        rarity={card.rarity}
                                        type={card.type}
                                        attack={card.attack}
                                        health={card.health}
                                        description={card.description}
                                        story={card.story}
                                    />
                                ))}
                            </div>
                        ) : canViewCards ? (
                            <p className="profile-empty">This user has no cards yet.</p>
                        ) : (
                            <p className="profile-empty">This member hid their collection.</p>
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
                    {currentUser && <Balance />}
                    <section className="profile-card">
                        <h2 className="profile-card-title">Activity</h2>
                        <dl className="profile-stats-list">
                            <div className="profile-stat-item">
                                <dt>Joined At</dt>
                                <dd className="profile-mono">{formatDate(user?.date_joined || '—')}</dd>
                            </div>
                            <div className="profile-stat-item">
                                <dt>Last Login</dt>
                                <dd className="profile-mono">{formatDate(user?.last_login) || '—'}</dd>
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
            <Invite isOpen={isInviteOpen} onClose={() => setIsInviteOpen(false)} />
                {currentUser && (<LeaveBrotherhood isOpen={isLeaveOpen} onClose={() => setIsLeaveOpen(false)} />
            )}
            <Compromised isOpen={isCompromisedOpen} onClose={() => setIsCompromisedOpen(false)} />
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
                    {formError && (<Alert msg={formError} type="warning" />)}
                    {success && (<Alert msg={"Changes saved successfully!"} type="success" />)}
                    <Button type="submit">Save Changes</Button>
                </form>
            </Modal>
            <Modal
                title="Send trade request"
                isOpen={isTradeRequestOpen}
                onClose={() => setIsTradeRequestOpen(false)}
            >
                <form className="profile-modal-form" onSubmit={handleSendTrade}>
                    <div className="trade-section">
                        <div className="profile-section-header">
                            <h3 className="profile-card-title">Your cards</h3>
                            <span className="profile-count">{tradeSenderItems.length} selected</span>
                        </div>
                        {me?.cards?.length ? (
                            <div className="trade-cards-list">
                                {me.cards.map((card, index) => {
                                    const selected = tradeSenderItems.includes(index);
                                    return (
                                        <button
                                            key={`${card.id}-${index}`}
                                            type="button"
                                            className={`trade-card-option${selected ? ' trade-card-option--selected' : ''}`}
                                            onClick={() => handleToggleTradeItem(index, setTradeSenderItems)}
                                        >
                                            <span>{card.name}</span>
                                            {card.rarity && <span className="trade-card-rarity">{card.rarity}</span>}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="profile-empty">You have no cards to offer.</p>
                        )}
                    </div>

                    <div className="trade-section">
                        <div className="profile-section-header">
                            <h3 className="profile-card-title">@{user?.username}&apos;s cards</h3>
                            <span className="profile-count">{tradeReceiverItems.length} selected</span>
                        </div>
                        {!canViewCards ? (
                            <p className="profile-empty">This member hid their collection.</p>
                        ) : user?.cards?.length ? (
                            <div className="trade-cards-list">
                                {user.cards.map((card, index) => {
                                    const selected = tradeReceiverItems.includes(index);
                                    return (
                                        <button
                                            key={`${card.id}-${index}`}
                                            type="button"
                                            className={`trade-card-option${selected ? ' trade-card-option--selected' : ''}`}
                                            onClick={() => handleToggleTradeItem(index, setTradeReceiverItems)}
                                        >
                                            <span>{card.name}</span>
                                            {card.rarity && <span className="trade-card-rarity">{card.rarity}</span>}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="profile-empty">This user has no cards yet.</p>
                        )}
                    </div>

                    {tradeError && <Alert msg={tradeError} type="warning" />}
                    {tradeSuccess && <Alert msg="Trade request sent!" type="success" />}
                    <Button type="submit">Send Trade Request</Button>
                </form>
            </Modal>
        </div>
    );
}

export default Profile;
