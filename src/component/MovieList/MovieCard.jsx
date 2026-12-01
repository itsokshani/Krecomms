import React from "react";
import "./MovieCard.css";
import Star from "../../assets/star.png";

const MovieCard = ({ movie, token, isFavorite, onFavoriteChange }) => {
    const toggleFavorite = async (e) => {
        e.preventDefault(); e.stopPropagation();
        if (!token) { onFavoriteChange("login"); return; }
        const response = await fetch(`https://krecomms.onrender.com/api/favorites${isFavorite ? `/${movie.id}` : ""}`, {
            method: isFavorite ? "DELETE" : "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            ...(isFavorite ? {} : { body: JSON.stringify(movie) })
        });
        if (response.ok) onFavoriteChange("refresh");
        else { const data = await response.json(); alert(data.error || "Could not update favourites"); }
    };
    return <article className="movie_card">
        <a href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noreferrer" className="movie_card_link">
            <img src={movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : ""} alt={`${movie.title || movie.original_title} poster`} className="movie_poster" />
            <div className="movie_details">
                <h3 className="movie_details_heading">{movie.title || movie.original_title}</h3>
                <div className="align_center movie_date_rate"><p>{movie.release_date}</p><p className="align_center">{Number(movie.vote_average || 0).toFixed(1)}<img src={Star} alt="rating" className="card_emoji" /></p></div>
                <p className="movie_description">{(movie.overview || "No description available.").slice(0, 100)}...</p>
            </div>
        </a>
        <button className={`favorite_btn ${isFavorite ? "is_favorite" : ""}`} onClick={toggleFavorite} aria-label={isFavorite ? "Remove from favourites" : "Add to favourites"}>{isFavorite ? "♥" : "♡"}</button>
    </article>;
};
export default MovieCard;
