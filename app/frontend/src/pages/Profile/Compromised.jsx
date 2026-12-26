import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Input, Modal } from '../../components/ui/index.js';
import { wipeSite } from '../../service/api.js';
 
function Compromised({ isOpen, onClose }) {
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [wiping, setWiping] = useState(false);
 
    function handleClose() {
        if (wiping) return;
        setPassword('');
        setError(null);
        onClose();
    }
 
    async function handleSubmit(event) {
        event.preventDefault();
        setError(null);
        setWiping(true);
 
        try {
            await wipeSite(password);
            navigate('/authorization/code', { replace: true });
        } catch (err) {
            setError(err.message);
            setWiping(false);
        }
    }
 
    return (
        <Modal title="Compromised" isOpen={isOpen} onClose={handleClose}>
            <form className="profile-modal-form" onSubmit={handleSubmit}>
                <p>
                    This deletes everything for everybody: members, expeditions, cards and photos.
                    Nothing can be restored. Enter your password to confirm.
                </p>
                <Input
                    id="wipePassword"
                    type="password"
                    label="Password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                {error && <Alert msg={error} type="warning" />}
                <Button type="button" className="profile-btn profile-btn--secondary" onClick={handleClose} disabled={wiping}>
                    Cancel
                </Button>
                <Button type="submit" className="profile-btn profile-btn--danger" disabled={wiping}>
                    {wiping ? 'Wiping...' : 'Wipe everything'}
                </Button>
            </form>
        </Modal>
    );
}
 
export default Compromised;
 