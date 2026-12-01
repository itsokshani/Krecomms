import { useState } from "react";
import "./Auth.css";

const API = "https://krecomms.onrender.com";

export default function Auth({ onClose, onSuccess }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch(`${API}/api/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      localStorage.setItem("cab_token", data.token);
      onSuccess(data.user, data.token);
      onClose();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <div className="auth_backdrop" onClick={onClose}>
    <form className="auth_box" onSubmit={submit} onClick={e => e.stopPropagation()}>
      <button type="button" className="auth_close" onClick={onClose}>×</button>
      <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      <p>Save your favourite movies with Catch A Break.</p>
      {mode === "register" && <input placeholder="Your name" value={name} onChange={e => setName(e.target.value)} required />}
      <input type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required />
      <input type="password" placeholder="Password (at least 6 characters)" value={password} onChange={e => setPassword(e.target.value)} minLength="6" required />
      {error && <div className="auth_error">{error}</div>}
      <button className="auth_submit" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}</button>
      <div className="auth_switch">{mode === "login" ? "New here?" : "Already have an account?"} <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "Sign up" : "Log in"}</button></div>
    </form>
  </div>;
}
