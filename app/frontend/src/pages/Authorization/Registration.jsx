import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Input } from '../../components/ui';
import { checkInvite, register } from '../../service/api.js';
import './Authorization.css';

function Registration() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  document.title = 'Register | Masons App';

  useEffect(() => {
    checkInvite(token)
      .then((invite) => setEmail(invite.email))
      .catch((err) => {
        if (err.status === 404) {
          setProblem('This invite is not valid anymore. Ask a member for a new invite.');
        } else if (err.status === 403) {
          setProblem(err.message);
        } else {
          setProblem('Something went wrong. Please try again later.');
        }
      });
  }, [token]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!username.trim() || !password) {
      setError('Enter a username and a password.');
      return;
    }

    register(username.trim(), password)
      .then(() => navigate('/profile', { replace: true }))
      .catch((err) => setError(err.message));
  };

  if (problem) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <Card title="You cannot register with this invite" marked>
            <p>{problem}</p>
          </Card>
        </div>
      </div>
    );
  }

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

            <Input
              id="password"
              type="password"
              label="Password"
              placeholder="••••••••••••"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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