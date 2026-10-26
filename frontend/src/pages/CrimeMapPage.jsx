import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../services/api.js";

const RISK_COLOR = { LOW: "#22c55e", MEDIUM: "#f59e0b", HIGH: "#ef4444" };

export default function CrimeMapPage() {
  const [hotspots, setHotspots] = useState([]);
  const [riskCells, setRiskCells] = useState([]);
  const [riskError, setRiskError] = useState("");
  const [layer, setLayer] = useState("historical"); // "historical" | "predictive"

  useEffect(() => {
    api.get("/analytics/hotspots").then(({ data }) => setHotspots(data.ranking)).catch(() => {});
  }, []);

  useEffect(() => {
    if (layer !== "predictive" || riskCells.length) return;
    api
      .get("/predict/risk-grid")
      .then(({ data }) => setRiskCells(data.cells))
      .catch((err) => setRiskError(err.response?.data?.error || "Predictive layer unavailable."));
  }, [layer]);

  const center = hotspots[0] ? [hotspots[0].lat, hotspots[0].lng] : [28.6139, 77.209];

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex justify-between items-end mb-4">
        <div>
          <h1 className="text-2xl font-bold mb-1">Crime Map</h1>
          <p className="text-sm text-slate-400">
            {layer === "historical"
              ? "Historical incident density by area. Marker size reflects reported incident count."
              : "Model-generated risk scores by area for the 20:00–22:00 window. This is a statistical estimate, not a record of actual incidents."}
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          <button
            onClick={() => setLayer("historical")}
            className={`px-3 py-1.5 rounded-lg border ${layer === "historical" ? "border-amber-400 text-amber-400" : "border-navy-700 text-slate-400"}`}
          >
            Historical
          </button>
          <button
            onClick={() => setLayer("predictive")}
            className={`px-3 py-1.5 rounded-lg border ${layer === "predictive" ? "border-amber-400 text-amber-400" : "border-navy-700 text-slate-400"}`}
          >
            Predictive Risk
          </button>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-navy-700" style={{ height: 520 }}>
        <MapContainer center={center} zoom={12} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />

          {layer === "historical" &&
            hotspots.map((h) => (
              <CircleMarker
                key={h._id}
                center={[h.lat, h.lng]}
                radius={Math.min(6 + h.count / 2, 30)}
                pathOptions={{ color: "#f59e0b", fillOpacity: 0.5 }}
              >
                <Popup>
                  Grid cell {h._id}<br />
                  {h.count} historical incidents
                </Popup>
              </CircleMarker>
            ))}

          {layer === "predictive" &&
            riskCells.map((c) => (
              <CircleMarker
                key={c.grid_cell_id}
                center={[c.lat, c.lng]}
                radius={10}
                pathOptions={{
                  color: RISK_COLOR[c.risk_level],
                  fillColor: RISK_COLOR[c.risk_level],
                  fillOpacity: 0.4,
                  dashArray: "4 3", // dashed outline visually distinguishes predicted layer from historical
                }}
              >
                <Popup>
                  Zone {c.grid_cell_id}<br />
                  Risk: {c.risk_level} ({c.risk_score.toFixed(2)})<br />
                  <span className="text-xs">Statistical estimate — not a confirmed incident.</span>
                </Popup>
              </CircleMarker>
            ))}
        </MapContainer>
      </div>

      {layer === "predictive" && riskError && (
        <p className="text-xs text-red-400 mt-3">{riskError}</p>
      )}
      <p className="text-xs text-slate-500 mt-3">
        Historical and predictive layers are shown separately, with distinct styling (solid vs. dashed
        markers), so actual reported incidents are never visually confused with model-generated estimates.
      </p>
    </div>
  );
}
