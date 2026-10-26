import { Link } from "react-router-dom";

const FEATURES = [
  { title: "Anonymous Reporting", desc: "No account or personal details required to report an incident." },
  { title: "Secure Tracking", desc: "A private token lets you check your report's status — nothing else is stored." },
  { title: "Real-Time GIS Visualization", desc: "Interactive heatmaps and hotspot clustering across the city." },
  { title: "Predictive Analytics", desc: "Area/time risk estimates support smarter patrol planning." },
  { title: "Data-Driven Resource Planning", desc: "Aggregated, explainable insights for law-enforcement decision-makers." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-navy-700">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <span className="text-xl font-bold tracking-tight">CrimeIntel</span>
          <nav className="flex gap-4 text-sm">
            <Link to="/about" className="hover:text-amber-400">About</Link>
            <Link to="/login" className="hover:text-amber-400">Authority Login</Link>
          </nav>
        </div>
      </header>

      <section className="max-w-4xl mx-auto text-center px-6 py-24">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">CrimeIntel</h1>
        <p className="text-lg text-slate-300 mb-10">
          Anonymous Reporting. Intelligent Crime Analytics. Proactive Prevention.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/report" className="bg-amber-500 hover:bg-amber-400 text-navy-900 font-semibold px-6 py-3 rounded-lg">
            Report a Crime
          </Link>
          <Link to="/track" className="border border-slate-500 hover:border-amber-400 px-6 py-3 rounded-lg">
            Track a Report
          </Link>
          <Link to="/login" className="border border-slate-500 hover:border-amber-400 px-6 py-3 rounded-lg">
            Authority Login
          </Link>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-24 grid md:grid-cols-3 gap-6">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-navy-800 border border-navy-700 rounded-xl p-6">
            <h3 className="font-semibold mb-2">{f.title}</h3>
            <p className="text-sm text-slate-400">{f.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
