import React, { useState } from 'react';
import {Button, Card, Input } from '../../components/ui';
import './Authorization.css';
import { useSearchParams, useNavigate } from 'react-router-dom';

function Authorization() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!searchParams.get('code')) {
    return (<div className="auth-page">
            <div className="auth-container">
                <Card title={`No passcode provided`} marked>
                    <p>Enter a valid invite code to proceed.</p>
                    <Button type="submit" variant="primary" size="lg" className="auth-submit" onClick={() => navigate('/authorization/code')}>
                        Enter Code
                    </Button>
                </Card>
            </div>
    </div>)
  }

  document.title = "Authorize | Masons App";

  const mockUsers = [
        {
            email: 'mail@gmail.com',
            password: 'password',
        }
    ]

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError('Access not confirmed. Attempt logged.');
      return;
    }


    const user = mockUsers.find((u) => u.email === email && u.password === password);
    if (!user) {
      setError('Invalid credentials. Please try again.');
      return;
    }

    document.cookie = `token=mockAuthToken; path=/;`;
    navigate('/profile', { replace: true });

    setError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <Card title="Identity Verification" marked>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              id="email"
              label="email"
              placeholder="user@mail.com"
              mono
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              id="password"
              type="password"
              label="Password"
              placeholder="••••••••••••"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && (
              <div className="auth-alert" role="alert">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="auth-submit">
              Authorize
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default Authorization;
