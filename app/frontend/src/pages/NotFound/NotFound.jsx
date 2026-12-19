import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui';

function NotFound() {
    document.title = "404 — Page Not Found | Masons App";
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '420px', textAlign: 'center' }}>
        <Card title="404 — Page Not Found" marked>
          <p style={{ marginBottom: '20px', opacity: 0.8 }}>
            The page you are looking for does not exist.
          </p>
          <Link to="/">
            <Button variant="primary" size="lg" style={{ width: '100%' }}>
              Go Home
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}

export default NotFound;
