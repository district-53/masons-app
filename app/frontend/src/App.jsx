import './App.css';

import Navbar from './components/Navbar/Navbar';

import Home from './pages/Home/Home';
import Authorization from './pages/Authorization/Authorization';
import AuthorizationCode from './pages/Authorization/AuthorizationCode';
import Registration from "./pages/Authorization/Registration.jsx";
import MapPage from './pages/Map/MapPage';
import Profile from './pages/Profile/Profile';
import Expedition from "./pages/Expedition/Expedition.jsx";
import NotFound from "./pages/NotFound/NotFound.jsx";

import { BrowserRouter, Routes, Route, Outlet, useNavigate } from 'react-router-dom';

import getCookie from './utils/cookie.js';

import {useEffect} from "react";


function MainLayout() {
    const navigate = useNavigate();

    useEffect(() => {
        const token = getCookie('token');
        if (!token) {
            navigate('/authorization/code', { replace: true });
        }
    }, []);

  return (
    <>
      <Navbar />
      <main className="App-main">
        <Outlet />
      </main>
    </>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/profile/:id?" element={<Profile />} />
            <Route path="/expedition/:id" element={<Expedition />} />
          </Route>
          <Route path="/authorization" element={<Authorization />} />
          <Route path="/authorization/code" element={<AuthorizationCode />} />
          <Route path="/invite/:token" element={<Registration />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
