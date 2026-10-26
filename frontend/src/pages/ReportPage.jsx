import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api.js";

const CATEGORIES = ["Theft", "Robbery", "Assault", "Burglary", "Fraud", "Cyber Crime", "Vandalism", "Harassment", "Missing Person", "Other"];

export default function ReportPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    category: "Theft",
    description: "",
    incidentDate: "",
    lat: "",
    lng: "",
    severity: "medium",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function useMyLocation() {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        update("lat", pos.coords.latitude.toFixed(6));
        update("lng", pos.coords.longitude.toFixed(6));
      },
      () => setError("Could not get location automatically — please enter it manually.")
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/reports", {
        ...form,
        lat: parseFloat(form.lat),
        lng: parseFloat(form.lng),
      });
      navigate("/report/submitted", { state: { token: data.trackingToken } });
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-2">Report a Crime — Anonymously</h1>
      <p className="text-sm text-slate-400 mb-8">
        No account, name, phone number, or email is required. You'll receive a private
        tracking token at the end — save it, as it's the only way to check your report's status.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm mb-1">Crime Category</label>
          <select
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
            className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
          >
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm mb-1">Description</label>
          <textarea
            required
            minLength={10}
            rows={5}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
            placeholder="Describe what happened, in as much detail as you're comfortable sharing."
          />
        </div>

        <div>
          <label className="block text-sm mb-1">Date & Time of Incident</label>
          <input
            required
            type="datetime-local"
            value={form.incidentDate}
            onChange={(e) => update("incidentDate", e.target.value)}
            className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm mb-1">Approximate Location</label>
          <div className="flex gap-2 mb-2">
            <input
              required type="number" step="any" placeholder="Latitude"
              value={form.lat} onChange={(e) => update("lat", e.target.value)}
              className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
            />
            <input
              required type="number" step="any" placeholder="Longitude"
              value={form.lng} onChange={(e) => update("lng", e.target.value)}
              className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
            />
          </div>
          <button type="button" onClick={useMyLocation} className="text-xs text-amber-400 hover:underline">
            Use my current location
          </button>
          <p className="text-xs text-slate-500 mt-1">
            Location is generalized to a wide area block, not your exact address.
          </p>
        </div>

        <div>
          <label className="block text-sm mb-1">Severity</label>
          <select
            value={form.severity}
            onChange={(e) => update("severity", e.target.value)}
            className="w-full bg-navy-800 border border-navy-700 rounded-lg px-3 py-2"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-navy-900 font-semibold px-6 py-3 rounded-lg w-full"
        >
          {submitting ? "Submitting…" : "Submit Report"}
        </button>
      </form>
    </div>
  );
}
