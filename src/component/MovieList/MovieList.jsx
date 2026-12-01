import React, { useEffect, useState } from "react";
import "./MovieList.css";
import MovieCard from "./MovieCard";
import FilterGroup from "./FilterGroup";

const MovieList = ({
  type,
  title,
  emoji,
  token,
  favoriteIds = [],
  onFavoriteChange,
}) => {
  const [movies, setMovies] = useState([]);
  const [filterMovies, setFilterMovies] = useState([]);
  const [minRating, setMinRating] = useState(0);

  const [sort, setSort] = useState({
    by: "default",
    order: "asc",
  });

  // Fetch movies from Flask backend
  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const response = await fetch(
          `https://krecomms.onrender.com/api/movies/${type}`
        );

        const data = await response.json();

        if (!response.ok) {
          console.error("TMDB Error:", data);
          return;
        }

        setMovies(data.results || []);
      } catch (error) {
        console.error("Fetch Error:", error);
      }
    };

    fetchMovies();
  }, [type]);

  // Apply rating filter and sorting
  useEffect(() => {
    let result = [...movies];

    // Filter movies by minimum rating
    if (minRating > 0) {
      result = result.filter(
        (movie) => Number(movie.vote_average) >= minRating
      );
    }

    // Sort movies
    if (sort.by !== "default") {
      result.sort((a, b) => {
        let valueA;
        let valueB;

        if (sort.by === "release_date") {
          valueA = a.release_date
            ? new Date(a.release_date).getTime()
            : 0;

          valueB = b.release_date
            ? new Date(b.release_date).getTime()
            : 0;
        } else if (sort.by === "vote_average") {
          valueA = Number(a.vote_average) || 0;
          valueB = Number(b.vote_average) || 0;
        }

        return sort.order === "asc"
          ? valueA - valueB
          : valueB - valueA;
      });
    }

    setFilterMovies(result);
  }, [movies, minRating, sort]);

  // Handle rating filter
  const handleFilter = (rate) => {
    setMinRating((prev) => (prev === rate ? 0 : rate));
  };

  // Handle sorting options
  const handleSort = (e) => {
    const { name, value } = e.target;

    setSort((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <section className="movie_list" id={type}>
      <header className="align_center movie_list_header">
        <h2 className="align_center movie_list_heading">
          {title}{" "}
          <img
            src={emoji}
            alt="icon"
            className="navbar_emoji"
          />
        </h2>

        <div className="align_center movie_list_fs">
          <FilterGroup
            minRating={minRating}
            onRatingClick={handleFilter}
            ratings={[8, 7, 6]}
          />

          <select
            name="by"
            onChange={handleSort}
            value={sort.by}
            className="movie_sorting"
          >
            <option value="default">Sort By</option>
            <option value="release_date">Date</option>
            <option value="vote_average">Rating</option>
          </select>

          <select
            name="order"
            onChange={handleSort}
            value={sort.order}
            className="movie_sorting"
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
      </header>

      <div className="movie_cards">
        {filterMovies.map((movie) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            token={token}
            isFavorite={favoriteIds.includes(movie.id)}
            onFavoriteChange={onFavoriteChange}
          />
        ))}
      </div>
    </section>
  );
};

export default MovieList;