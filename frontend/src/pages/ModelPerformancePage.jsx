import { useEffect, useState } from "react";
import api from "../services/api.js";

export default function ModelPerformancePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/model-performance")
      .then(({ data }) => setData(data))
      .catch((err) => setError(err.response?.data?.error || "Could not load model performance data."));
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-1">Model Performance</h1>
      <p className="text-sm text-slate-400 mb-6">
        Actual experimental results from training/train.py on this deployment's dataset — never
        hardcoded or paper-reference values.
      </p>

      {error && (
        <div className="bg-navy-800 border border-navy-700 rounded-xl p-5 text-sm text-slate-400">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="bg-navy-800 border border-navy-700 rounded-xl overflow-hidden mb-6">
            <table className="w-full text-sm">
              <thead className="bg-navy-700 text-left">
                <tr>
                  {["Model", "Accuracy", "Precision", "Recall", "F1", "ROC-AUC"].map((h) => (
                    <th key={h} className="px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.results.map((r) => (
                  <tr
                    key={r.model}
                    className={`border-t border-navy-700 ${r.model === data.best_model ? "bg-navy-700/40" : ""}`}
                  >
                    <td className="px-4 py-3 font-medium">
                      {r.model} {r.model === data.best_model && <span className="text-amber-400 text-xs ml-1">(best · F1)</span>}
                    </td>
                    <td className="px-4 py-3">{r.accuracy}</td>
                    <td className="px-4 py-3">{r.precision}</td>
                    <td className="px-4 py-3">{r.recall}</td>
                    <td className="px-4 py-3">{r.f1}</td>
                    <td className="px-4 py-3">{r.roc_auc ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500">
            Trained at: {new Date(data.trained_at).toLocaleString()}. Confusion matrices for each model
            are available in the raw evaluation/results.json for inclusion in the project report.
          </p>
        </>
      )}
    </div>
  );
}
