import React, { useState, useEffect } from 'react';
import { useSearchParams } from "react-router-dom";
import {Button, Card, Input } from '../../components/ui';
import './Authorization.css';
import NotFound from "../NotFound/NotFound.jsx";

function Registration() {
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const inviteId = searchParams.get('id');

  const mockInvites = [
      {
          id: 'abc123',
          email: 'user@example.com',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Expires in 24 hours
      },
      {
            id: 'def456',
            email: 'user2@example.com',
            expiresAt: new Date(Date.now() - 60 * 60 * 1000), // expired invite
      }
  ]

  if (!inviteId) {
    return (<div>
        <NotFound />
    </div>
    )
  }

  const foundInvite = mockInvites.find(invite => invite.id === inviteId);

  if (!foundInvite) {
      document.title = "Invite Not Found | Masons App";
      return (<div className="auth-page">
              <div className="auth-container">
                  <Card title={`Invite has not been found`} marked>
                      <p>Maybe you did something wrong?</p>
                  </Card>
              </div>
      </div>)
  }

  if (foundInvite.expiresAt < new Date()) {
      document.title = "Invite Expired | Masons App";
      return (<div className="auth-page">
              <div className="auth-container">
                  <Card title={`Invite has expired`} marked>
                      <p>You need a new invite to join.</p>
                  </Card>
              </div>
      </div>)
  }

  document.title = "Register | Masons App";

  useEffect(() => {
    if (foundInvite?.email) {
      setEmail(foundInvite.email);
    }
  }, [foundInvite?.email]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = [];
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;

    if (!username) {
        errors.push('Username is required');
    } else if (username.length <= 5) {
        errors.push('Username must be at least 5 characters long');
    } else if (username.length >= 20) {
        errors.push('Username must be no more than 20 characters long');
    }

    if (!password) {
        errors.push('Password is required');
    } else if (password.length <= 5) {
        errors.push('Password must be at least 5 characters long');
    } else if (password.length >= 20) {
        errors.push('Password must be no more than 20 characters long');
    } else if (!passwordRegex.test(password)) {
        errors.push('Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character');
    }

    if (!passcode) {
        errors.push('Passcode is required');
    } else if (passcode.length !== 6) {
        errors.push('Passcode format is wrong');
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

    if (!passcode) {
        errors.push('Passcode is required');
    } else if (passcode.length !== 6) {
        errors.push('Passcode format is wrong');
    }

    if (errors.length > 0) {
        setError(errors.map(err => `• ${err}`).join('\n'));
        return;
    }
    setError('');

  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <Card title="You have been invited to masons" marked>
            <h4>Your email: {email}</h4>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              id="username"
              label="username"
              placeholder="username"
              mono
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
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
                  id="password"
                  type="password"
                  label="Password"
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

              <Input
                  id="passcode"
                  label="Passcode"
                  placeholder="XXX-XXX"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                />

            {error && (
              <div className="auth-alert" role="alert">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="auth-submit">
              Register
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default Registration;
