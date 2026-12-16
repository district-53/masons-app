import './App.css';

import Navbar from './components/Navbar/Navbar';
import Home from './pages/Home/Home';
import Authorization from './pages/Authorization/Authorization';
import Registration from "./pages/Authorization/Registration.jsx";

import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import NotFound from "./pages/NotFound/NotFound.jsx";

function MainLayout() {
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
            <Route path="/profile" element={<div>Profile</div>} />
          </Route>
          <Route path="/authorization" element={<Authorization />} />
          <Route path="/invite/*" element={<Registration />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
