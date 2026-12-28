import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Button } from '../ui';
import './Navbar.css';
import {logout} from '../../service/api.js';

function Navbar() {
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    isActive ? 'navbar__link navbar__link--active' : 'navbar__link';

  const handleLogout = () => {
    logout()
      .then(() => navigate('/authorization', { replace: true }))
      .catch(() => window.alert('Could not log out. Refresh the page and try again.'));
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <NavLink to="/" className="navbar__brand" aria-label="masosn-noname home">
          <span className="navbar__brand-text">
            <span className="navbar__title">MASONS</span>
          </span>
        </NavLink>

        <nav className="navbar__links" aria-label="Main navigation">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/cards" className={linkClass}>
            Cards
          </NavLink>
          <NavLink to="/duels" className={linkClass}>
            Duels
          </NavLink>
          <NavLink to="/map" className={linkClass}>
            Map
          </NavLink>
          <NavLink to="/profile" className={linkClass}>
            Profile
          </NavLink>
          <Button type="button" variant="secondary" size="sm" onClick={handleLogout}>
            Logout
          </Button>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
