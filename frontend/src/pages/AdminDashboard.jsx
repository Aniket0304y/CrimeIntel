import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api.js";

const STATUSES = ["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "INVESTIGATION", "RESOLVED", "CLOSED"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [officers, setOfficers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [assigning, setAssigning] = useState({}); // reportId -> officerId

  useEffect(() => {
    api.get("/admin/stats").then(({ data }) => setStats(data)).catch(() => {});
    api.get("/admin/categories").then(({ data }) => setCategories(data.categories)).catch(() => {});
    api.get("/admin/officers").then(({ data }) => setOfficers(data.officers)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = { page, limit: 10 };
    if (statusFilter) params.status = statusFilter;
    api.get("/admin/reports", { params }).then(({ data }) => {
      setReports(data.reports);
      setTotal(data.total);
    });
  }, [page, statusFilter]);

  async function handleAssign(reportId) {
    const officerId = assigning[reportId];
    if (!officerId) return;
    await api.post("/admin/assign-case", { reportId, officerId });
    setReports((rs) => rs.map((r) => (r._id === reportId ? { ...r, status: "ASSIGNED", assignedOfficerId: { _id: officerId } } : r)));
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    if (!newCategory.trim()) return;
    const { data } = await api.post("/admin/categories", { name: newCategory.trim() });
    setCategories((cs) => {
      const exists = cs.some((c) => c._id === data.category._id);
      return exists ? cs.map((c) => (c._id === data.category._id ? data.category : c)) : [...cs, data.category];
    });
    setNewCategory("");
  }

  const cards = stats
    ? [
        ["Total Reports", stats.totalReports],
        ["Pending Cases", stats.pendingCases],
        ["Resolved Cases", stats.resolvedCases],
        ["High Priority", stats.highPriorityCases],
        ["Active Hotspots", stats.activeHotspots],
      ]
    : [];

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <nav className="flex gap-4 text-sm">
          <Link to="/map" className="hover:text-amber-400">Crime Map</Link>
          <Link to="/analytics" className="hover:text-amber-400">Analytics</Link>
          <Link to="/predictions" className="hover:text-amber-400">Predictions</Link>
          <Link to="/model-performance" className="hover:text-amber-400">Model Performance</Link>
        </nav>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-10">
        {cards.map(([label, value]) => (
          <div key={label} className="bg-navy-800 border border-navy-700 rounded-xl p-5">
            <p className="text-xs text-slate-400">{label}</p>
            <p className="text-2xl font-bold mt-1">{value ?? "—"}</p>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center mb-3">
        <h2 className="font-semibold">Case Table</h2>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="bg-navy-800 border border-navy-700 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-navy-800 border border-navy-700 rounded-xl overflow-hidden mb-3">
        <table className="w-full text-sm">
          <thead className="bg-navy-700 text-left">
            <tr>
              {["Case", "Category", "Date/Time", "Priority", "Status", "Officer", "Assign"].map((h) => (
                <th key={h} className="px-4 py-2">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r._id} className="border-t border-navy-700">
                <td className="px-4 py-2 font-mono text-xs">{r._id.slice(-8)}</td>
                <td className="px-4 py-2">{r.category}</td>
                <td className="px-4 py-2">{new Date(r.incidentDate).toLocaleDateString()}</td>
                <td className="px-4 py-2 capitalize">{r.priority}</td>
                <td className="px-4 py-2">{r.status}</td>
                <td className="px-4 py-2">{r.assignedOfficerId?.name || "—"}</td>
                <td className="px-4 py-2">
                  <div className="flex gap-1">
                    <select
                      value={assigning[r._id] || ""}
                      onChange={(e) => setAssigning((a) => ({ ...a, [r._id]: e.target.value }))}
                      className="bg-navy-900 border border-navy-700 rounded px-1.5 py-1 text-xs"
                    >
                      <option value="">Officer…</option>
                      {officers.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
                    </select>
                    <button onClick={() => handleAssign(r._id)} className="text-amber-400 text-xs hover:underline">Assign</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between items-center text-sm mb-10">
        <span className="text-slate-500">{total} total reports</span>
        <div className="flex gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 rounded border border-navy-700 disabled:opacity-40">Prev</button>
          <span className="px-2">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded border border-navy-700 disabled:opacity-40">Next</button>
        </div>
      </div>

      <h2 className="font-semibold mb-3">Crime Categories</h2>
      <div className="bg-navy-800 border border-navy-700 rounded-xl p-5">
        <div className="flex flex-wrap gap-2 mb-4">
          {categories.map((c) => (
            <span key={c._id} className="text-xs bg-navy-700 px-3 py-1 rounded-full">{c.name}</span>
          ))}
        </div>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New category name"
            className="flex-1 bg-navy-900 border border-navy-700 rounded-lg px-3 py-1.5 text-sm"
          />
          <button className="bg-amber-500 hover:bg-amber-400 text-navy-900 font-semibold px-4 py-1.5 rounded-lg text-sm">Add</button>
        </form>
      </div>
    </div>
  );
}
