import os
import sqlite3
import secrets
from functools import wraps
from pathlib import Path

import requests
from werkzeug.security import generate_password_hash, check_password_hash
from flask import Flask, jsonify, request, g
from flask_cors import CORS
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
DB_PATH = BASE_DIR / "movies.db"

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})
TMDB_API_KEY = os.getenv("TMDB_API_KEY")
TMDB_BASE_URL = "https://api.themoviedb.org/3"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            token TEXT UNIQUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )""")
        db.execute("""CREATE TABLE IF NOT EXISTS favorites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            movie_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            poster_path TEXT,
            vote_average REAL,
            release_date TEXT,
            overview TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, movie_id),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )""")


def current_user():
    auth = request.headers.get("Authorization", "")
    token = auth.removeprefix("Bearer ").strip()
    if not token:
        return None
    with get_db() as db:
        return db.execute("SELECT id, name, email FROM users WHERE token = ?", (token,)).fetchone()


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = current_user()
        if user is None:
            return jsonify({"error": "Please log in to use your watchlist."}), 401
        g.user = user
        return fn(*args, **kwargs)
    return wrapper


def tmdb_get(path, params=None):
    if not TMDB_API_KEY:
        return None, (jsonify({"error": "TMDB_API_KEY is missing. Add it to backend/.env"}), 500)
    query = {"api_key": TMDB_API_KEY}
    if params:
        query.update(params)
    try:
        response = requests.get(f"{TMDB_BASE_URL}{path}", params=query, timeout=15)
        data = response.json()
        if not response.ok:
            return None, (jsonify({"error": data.get("status_message", "TMDB request failed")}), response.status_code)
        return data, None
    except requests.RequestException:
        return None, (jsonify({"error": "Could not connect to The Movie Database. Please try again."}), 502)


@app.get("/")
def home():
    return jsonify({"message": "Catch A Break movie API is running"})

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "database": "SQLite"})

@app.post("/api/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    if not name or not email or not password:
        return jsonify({"error": "Name, email and password are required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    token = secrets.token_urlsafe(32)
    try:
        with get_db() as db:
            cur = db.execute("INSERT INTO users (name, email, password_hash, token) VALUES (?, ?, ?, ?)",
                             (name, email, generate_password_hash(password), token))
            user_id = cur.lastrowid
    except sqlite3.IntegrityError:
        return jsonify({"error": "An account with this email already exists."}), 409
    return jsonify({"message": "Account created successfully", "token": token,
                    "user": {"id": user_id, "name": name, "email": email}}), 201

@app.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    with get_db() as db:
        user = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not user or not check_password_hash(user["password_hash"], password):
            return jsonify({"error": "Incorrect email or password."}), 401
        token = secrets.token_urlsafe(32)
        db.execute("UPDATE users SET token = ? WHERE id = ?", (token, user["id"]))
    return jsonify({"message": "Logged in successfully", "token": token,
                    "user": {"id": user["id"], "name": user["name"], "email": user["email"]}})

@app.get("/api/auth/me")
@login_required
def me():
    return jsonify({"user": dict(g.user)})

@app.post("/api/auth/logout")
@login_required
def logout():
    with get_db() as db:
        db.execute("UPDATE users SET token = NULL WHERE id = ?", (g.user["id"],))
    return jsonify({"message": "Logged out"})

@app.get("/api/favorites")
@login_required
def list_favorites():
    with get_db() as db:
        rows = db.execute("SELECT movie_id AS id, title, poster_path, vote_average, release_date, overview FROM favorites WHERE user_id = ? ORDER BY created_at DESC", (g.user["id"],)).fetchall()
    return jsonify({"results": [dict(row) for row in rows]})

@app.post("/api/favorites")
@login_required
def add_favorite():
    movie = request.get_json(silent=True) or {}
    try:
        movie_id = int(movie.get("id"))
    except (TypeError, ValueError):
        return jsonify({"error": "A valid movie id is required."}), 400
    title = str(movie.get("title") or movie.get("original_title") or "Untitled movie")[:300]
    with get_db() as db:
        db.execute("""INSERT OR IGNORE INTO favorites
            (user_id, movie_id, title, poster_path, vote_average, release_date, overview)
            VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (g.user["id"], movie_id, title, movie.get("poster_path"),
             movie.get("vote_average"), movie.get("release_date"), movie.get("overview")))
    return jsonify({"message": "Added to favourites"}), 201

@app.delete("/api/favorites/<int:movie_id>")
@login_required
def remove_favorite(movie_id):
    with get_db() as db:
        db.execute("DELETE FROM favorites WHERE user_id = ? AND movie_id = ?", (g.user["id"], movie_id))
    return jsonify({"message": "Removed from favourites"})

@app.get("/api/movies/<category>")
def get_movies(category):
    allowed = {"popular", "top_rated", "upcoming"}
    if category not in allowed:
        return jsonify({"error": "Invalid category"}), 400
    data, error = tmdb_get(f"/movie/{category}", {"language": "en-US", "page": request.args.get("page", 1)})
    if error:
        return error
    return jsonify(data)

@app.get("/api/search")
def search_movies():
    query = request.args.get("query", "").strip()
    if not query:
        return jsonify({"results": []})
    data, error = tmdb_get("/search/movie", {"query": query, "include_adult": "false", "language": "en-US", "page": 1})
    if error:
        return error
    return jsonify(data)

@app.get("/api/movies/<int:movie_id>/recommendations")
def get_recommendations(movie_id):
    data, error = tmdb_get(f"/movie/{movie_id}/recommendations", {"language": "en-US", "page": 1})
    if error:
        return error
    return jsonify(data)

init_db()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=True)
