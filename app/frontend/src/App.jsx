import './App.css';

import Navbar from './components/Navbar/Navbar';

import { Home, Authorization, AuthorizationCode, Registration, MapPage, Profile, Expedition, Cards, NotFound } from './pages/index.js';

import { BrowserRouter, Routes, Route, Outlet, useNavigate } from 'react-router-dom';

import getCookie from './utils/cookie.js';

import {useEffect} from "react";

import {getMe} from "./service/api.js";


function MainLayout() {
    const navigate = useNavigate();

    useEffect(() => {
        const me = getMe()
            .then((response) => {

            })
            .catch((error) => {
                navigate('/authorization/code', { replace: true });
            });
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
            <Route path="/cards" element={<Cards />} />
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
