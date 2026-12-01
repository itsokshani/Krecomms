import React, { useEffect, useState, useCallback } from 'react'
import './App.css'
import Fire from "./assets/fire.png";
import Star from "./assets/star.png";
import Upcoming from "./assets/upcoming.png";
import Navbar from "./component/Navbar/Navbar";
import MovieList from "./component/MovieList/MovieList";
import LoadingPage from "./component/Loadingpage/Loading";
import Auth from "./component/Auth/Auth";
import Favorites from "./component/Favorites/Favorites";

const API = "https://krecomms.onrender.com";

const App = () => {
  const [showMovies, setShowMovies] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('cab_token') || '');
  const [showAuth, setShowAuth] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [favoriteMovies, setFavoriteMovies] = useState([]);

  const refreshFavorites = useCallback(async () => {
    if (!token) { setFavoriteMovies([]); return; }
    try {
      const response = await fetch(`${API}/api/favorites`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) { const data = await response.json(); setFavoriteMovies(data.results || []); }
      else if (response.status === 401) { localStorage.removeItem('cab_token'); setToken(''); setUser(null); }
    } catch (err) { console.error('Could not load favourites:', err); }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => setUser(data.user)).catch(() => { localStorage.removeItem('cab_token'); setToken(''); });
  }, [token]);
  useEffect(() => { refreshFavorites(); }, [refreshFavorites]);

  const handleAuthSuccess = (loggedInUser, newToken) => { setUser(loggedInUser); setToken(newToken); setShowFavorites(false); };
  const handleLogout = async () => {
    try { await fetch(`${API}/api/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }); } catch {}
    localStorage.removeItem('cab_token'); setToken(''); setUser(null); setFavoriteMovies([]); setShowFavorites(false);
  };
  const handleFavoriteChange = (action) => { if (action === 'login') setShowAuth(true); else refreshFavorites(); };

  if (!showMovies) return <LoadingPage onEnter={() => setShowMovies(true)} />;
  return <div className='app'>
    <Navbar user={user} onLogin={() => setShowAuth(true)} onLogout={handleLogout} showFavorites={showFavorites} onToggleFavorites={() => setShowFavorites(v => !v)} />
    {showFavorites ? <Favorites movies={favoriteMovies} token={token} onFavoriteChange={handleFavoriteChange} /> : <>
      <MovieList type='popular' title='Popular' emoji={Fire} token={token} favoriteIds={favoriteMovies.map(m => m.id)} onFavoriteChange={handleFavoriteChange} />
      <MovieList type='top_rated' title='Top Rated' emoji={Star} token={token} favoriteIds={favoriteMovies.map(m => m.id)} onFavoriteChange={handleFavoriteChange} />
      <MovieList type='upcoming' title='Upcoming' emoji={Upcoming} token={token} favoriteIds={favoriteMovies.map(m => m.id)} onFavoriteChange={handleFavoriteChange} />
    </>}
    {showAuth && <Auth onClose={() => setShowAuth(false)} onSuccess={handleAuthSuccess} />}
  </div>;
}
export default App;
