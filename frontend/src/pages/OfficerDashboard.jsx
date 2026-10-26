import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api.js";

export default function OfficerDashboard() {
  const [cases, setCases] = useState([]);

  useEffect(() => {
    api.get("/officer/cases").then(({ data }) => setCases(data.cases)).catch(() => {});
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-6">My Cases</h1>
      <div className="space-y-3">
        {cases.map((c) => (
          <Link
            key={c._id}
            to={`/case/${c._id}`}
            className="block bg-navy-800 border border-navy-700 rounded-lg px-4 py-3 hover:border-amber-400"
          >
            <div className="flex justify-between text-sm">
              <span className="font-medium">{c.category}</span>
              <span className="text-slate-400">{c.status}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">{new Date(c.incidentDate).toLocaleString()}</p>
          </Link>
        ))}
        {cases.length === 0 && <p className="text-slate-500 text-sm">No cases assigned yet.</p>}
      </div>
    </div>
  );
}
