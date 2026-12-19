import React, { useState } from 'react';
import { Modal, Input, Button, Alert } from '../../components/ui/index.js';
import { createInvite } from '../../service/api.js';

function InviteModal({ isOpen, onClose }) {
    const [email, setEmail] = useState('');
    const [error, setError] = useState(null);
    const [sentTo, setSentTo] = useState(null);
    const [sending, setSending] = useState(false);

    function handleClose() {
        setEmail('');
        setError(null);
        setSentTo(null);
        onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError(null);
        setSentTo(null);

        if (!email.trim()) {
            setError('Enter an email.');
            return;
        }

        setSending(true);
        try {
            const response = await createInvite(email.trim());
            const data = await response.json().catch(() => ({}));

            if (response.status === 201) {
                setSentTo(data.email);
                setEmail('');
            } else if (response.status === 400) {
                setError(data.email?.join(' ') || 'Check the email and try again.');
            } else if (response.status === 403) {
                setError('Log in to invite brothers.');
            } else {
                setError('Something went wrong. Please try again later.');
            }
        } catch {
            setError('The server is not reachable. Please try again later.');
        } finally {
            setSending(false);
        }
    }

    return (
        <Modal title="Invite a Brother" isOpen={isOpen} onClose={handleClose}>
            <form className="profile-modal-form" onSubmit={handleSubmit} noValidate>
                <Input
                    id="inviteEmail"
                    label="Email"
                    type="email"
                    placeholder="brother@example.com"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                {error && <Alert msg={error} type="warning" />}
                {sentTo && <Alert msg={`Invite sent to ${sentTo}.`} type="success" />}
                <Button type="submit" disabled={sending}>
                    {sending ? 'Sending...' : 'Send Invite'}
                </Button>
            </form>
        </Modal>
    );
}

export default InviteModal;