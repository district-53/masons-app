import React, { useState } from 'react';
import {Button, Card, Input } from '../../components/ui';
import './Authorization.css';
import { useNavigate } from 'react-router-dom';
import {login} from "../../service/api.js";

function Authorization() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');


  document.title = "Authorize | Masons App";

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError('Access not confirmed. Attempt logged.');
      return;
    }

    login(email, password)
        .then(() => {
            setError('');
            void navigate('/profile', { replace: true });
        })
        .catch((error) => {
            setError(error.message);
        });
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
