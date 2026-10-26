import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api.js";

export default function CaseDetailsPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    api.get(`/officer/case/${id}`).then(({ data }) => {
      setData(data);
      setStatus(data.report.status);
    });
  }, [id]);

  async function handleUpdate(e) {
    e.preventDefault();
    const { data: res } = await api.patch(`/officer/case/${id}`, { status, note });
    setData((d) => ({ ...d, report: res.report }));
    setNote("");
  }

  if (!data) return <div className="p-10">Loading…</div>;

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-1">{data.report.category}</h1>
      <p className="text-sm text-slate-400 mb-6">{new Date(data.report.incidentDate).toLocaleString()}</p>
      <p className="mb-6">{data.report.description}</p>

      <form onSubmit={handleUpdate} className="bg-navy-800 border border-navy-700 rounded-xl p-5 space-y-3">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-navy-900 border border-navy-700 rounded-lg px-3 py-2">
          {["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "INVESTIGATION", "RESOLVED", "CLOSED"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Investigation note…" className="w-full bg-navy-900 border border-navy-700 rounded-lg px-3 py-2" rows={3} />
        <button className="bg-amber-500 hover:bg-amber-400 text-navy-900 font-semibold px-5 py-2 rounded-lg">Update Case</button>
      </form>
    </div>
  );
}
