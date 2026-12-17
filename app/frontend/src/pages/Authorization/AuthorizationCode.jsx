import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import {Button, Card, Input } from '../../components/ui';
import './Authorization.css';

function AuthorizationCode() {
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  document.title = "Authorize | Masons App";

  const mockcode = '123456';

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!code.trim()) {
      setError('Access not confirmed. Attempt logged.');
      return;
    }

    if (code !== mockcode) {
      setError('Invalid code. Please try again.');
      return;
    }

    navigate(`/authorization/?code=${code}`, { replace: true });
    setError('');

  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <Card title="Enter Secret Code" marked>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <Input
              id="code"
              label="Secret Code"
              placeholder="XXX-XXX"
              mono
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />

              {error && (
              <div className="auth-alert" role="alert">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="auth-submit">
              Enter Code
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default AuthorizationCode;
