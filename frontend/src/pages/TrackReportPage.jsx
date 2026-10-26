import { useState } from "react";
import api from "../services/api.js";

export default function TrackReportPage() {
  const [token, setToken] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function handleCheck(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    try {
      const { data } = await api.get(`/reports/track/${encodeURIComponent(token)}`);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || "Could not find a report for that token.");
    }
  }

  return (
    <div className="max-w-lg mx-auto px-6 py-16">
      <h1 className="text-2xl font-bold mb-2">Track a Report</h1>
      <p className="text-sm text-slate-400 mb-8">Enter the tracking token you received when you submitted your report.</p>

      <form onSubmit={handleCheck} className="flex gap-2 mb-6">
        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="CI-xxxxxxxxxxxxxxxxxxxxxxxx"
          className="flex-1 bg-navy-800 border border-navy-700 rounded-lg px-3 py-2 font-mono text-sm"
        />
        <button className="bg-amber-500 hover:bg-amber-400 text-navy-900 font-semibold px-5 py-2 rounded-lg">Check</button>
      </form>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {result && (
        <div className="bg-navy-800 border border-navy-700 rounded-xl p-6 space-y-2">
          <Row label="Category" value={result.category} />
          <Row label="Status" value={result.status} />
          <Row label="Priority" value={result.priority} />
          <Row label="Incident Date" value={new Date(result.incidentDate).toLocaleString()} />
          <Row label="Last Updated" value={new Date(result.lastUpdated).toLocaleString()} />
        </div>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-slate-400">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
