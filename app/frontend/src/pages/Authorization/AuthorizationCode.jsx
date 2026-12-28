import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Input } from '../../components/ui';
import './Authorization.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const GATE_URL = `${API_BASE_URL}/gate/`;

function AuthorizationCode() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const invite = searchParams.get('invite');

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  document.title = 'Authorize | Masons App';

  if (!invite) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <Card title="No invite" marked>
            <p>Open the link from your invite email to enter.</p>
          </Card>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!code.trim()) {
      setError('Enter the code from your invite email.');
      return;
    }

    setSending(true);
    setError('');

    try {
      const response = await fetch(GATE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ invite, password: code }),
      });

      if (response.ok) {
        void navigate(`/invite/${invite}`, { replace: true });
      } else if (response.status === 400) {
        setError('Wrong code. Please try again.');
      } else if (response.status === 404) {
        setError('This invite link is no longer valid. Ask a member for a new invite.');
      } else {
        setError('Something went wrong. Please try again later.');
      }
    } catch {
      setError('The server is not reachable. Please try again later.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <Card title="Enter Secret Code" marked>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              id="code"
              label="Secret Code"
              placeholder="XXXXXX"
              mono
              autoComplete="off"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />

            {error && (
              <div className="auth-alert" role="alert">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="auth-submit" disabled={sending}>
              {sending ? 'Checking...' : 'Enter Code'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default AuthorizationCode;
