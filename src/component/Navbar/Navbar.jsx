import React from "react";
import "./Navbar.css";
import DarkMode from "../DarkMode/DarkMode";
import Fire from "../../assets/fire.png";
import Star from "../../assets/star.png";
import Upcoming from "../../assets/upcoming.png";

const Navbar = ({ user, onLogin, onLogout, showFavorites, onToggleFavorites }) => (
  <nav className="navbar">
    <h1>Catch A Break</h1>
    <div className="navbar_links">
      <DarkMode />
      <a href="#popular">Popular <img src={Fire} alt="" className="navbar_emoji" /></a>
      <a href="#top_rated">Top Rated <img src={Star} alt="" className="navbar_emoji" /></a>
      <a href="#upcoming">Upcoming <img src={Upcoming} alt="" className="navbar_emoji" /></a>
      {user && <button className="nav_action" onClick={onToggleFavorites}>{showFavorites ? "Browse movies" : "♥ My Favourites"}</button>}
      {user ? <button className="nav_action" onClick={onLogout}>Log out</button> : <button className="nav_action" onClick={onLogin}>Log in / Sign up</button>}
    </div>
  </nav>
);
export default Navbar;
