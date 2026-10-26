import { useState } from "react";
import api from "../services/api.js";

export default function PredictionDashboard() {
  const [gridCellId, setGridCellId] = useState("");
  const [start, setStart] = useState("20:00");
  const [end, setEnd] = useState("22:00");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function handlePredict(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    try {
      const { data } = await api.post("/predict", {
        gridCellId, timeWindowStart: start, timeWindowEnd: end,
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || "Prediction failed.");
    }
  }

  const riskColor = { LOW: "text-risk-low", MEDIUM: "text-risk-medium", HIGH: "text-risk-high" };

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-1">Predictive Risk Dashboard</h1>
      <p className="text-sm text-slate-400 mb-6">
        Area/time risk estimates based on historical patterns — a decision-support signal only.
      </p>

      <form onSubmit={handlePredict} className="bg-navy-800 border border-navy-700 rounded-xl p-5 space-y-3 mb-6">
        <input
          placeholder="Grid cell ID (e.g. 5723_15442)"
          value={gridCellId} onChange={(e) => setGridCellId(e.target.value)}
          className="w-full bg-navy-900 border border-navy-700 rounded-lg px-3 py-2"
        />
        <div className="flex gap-2">
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="flex-1 bg-navy-900 border border-navy-700 rounded-lg px-3 py-2" />
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="flex-1 bg-navy-900 border border-navy-700 rounded-lg px-3 py-2" />
        </div>
        <button className="bg-amber-500 hover:bg-amber-400 text-navy-900 font-semibold px-5 py-2 rounded-lg w-full">
          Get Risk Estimate
        </button>
      </form>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {result && (
        <div className="bg-navy-800 border border-navy-700 rounded-xl p-5">
          <p className="text-sm text-slate-400">Zone {result.gridCellId} · {start}–{end}</p>
          <p className={`text-3xl font-bold my-2 ${riskColor[result.riskLevel]}`}>{result.riskLevel} RISK</p>
          <p className="text-sm mb-4">Score: {result.riskScore.toFixed(2)}</p>

          <p className="text-xs text-slate-400 mb-2">Contributing factors:</p>
          <ul className="text-xs space-y-1 mb-4">
            {result.topFeatures?.map((f) => (
              <li key={f.feature} className="flex justify-between">
                <span>{f.feature}</span>
                <span>{(f.contribution * 100).toFixed(0)}%</span>
              </li>
            ))}
          </ul>

          <p className="text-xs text-slate-500 border-t border-navy-700 pt-3">{result.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
