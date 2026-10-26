import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const user = await login(email, password);
      navigate(user.role === "admin" ? "/admin" : "/officer");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed.");
    }
  }

  return (
    <div className="max-w-sm mx-auto px-6 py-20">
      <h1 className="text-2xl font-bold mb-6">Authority Login</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email" required placeholder="Email" value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
        />
        <input
          type="password" required placeholder="Password" value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
        />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <button className="bg-amber-500 hover:bg-amber-400 text-navy-900 font-semibold px-6 py-2 rounded-lg w-full">
          Sign In
        </button>
      </form>
      <p className="text-xs text-slate-500 mt-6">
        This login is for police officers and administrators only. Citizens never need an account to report.
      </p>
    </div>
  );
}
