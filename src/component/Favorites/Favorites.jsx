import MovieCard from "../MovieList/MovieCard";
import "./Favorites.css";
export default function Favorites({ movies, token, onFavoriteChange }) {
  return <section className="favorites_section"><h2>♥ Your Favourites</h2>
    {movies.length ? <div className="movie_cards">{movies.map(movie => <MovieCard key={movie.id} movie={movie} token={token} isFavorite={true} onFavoriteChange={onFavoriteChange} />)}</div> : <p>You haven't saved any movies yet. Browse movies and tap ♡ to add favourites.</p>}
  </section>;
}
