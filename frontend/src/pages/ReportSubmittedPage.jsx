import { useLocation, Link } from "react-router-dom";

export default function ReportSubmittedPage() {
  const { state } = useLocation();
  const token = state?.token;

  return (
    <div className="max-w-xl mx-auto px-6 py-16 text-center">
      <h1 className="text-2xl font-bold mb-4">Report Submitted</h1>
      {token ? (
        <>
          <p className="text-slate-400 mb-4">Save this tracking token now. It will not be shown again.</p>
          <div className="bg-navy-800 border border-amber-500 rounded-lg px-4 py-4 font-mono text-lg mb-4 break-all">
            {token}
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(token)}
            className="text-sm text-amber-400 hover:underline mb-8"
          >
            Copy token
          </button>
        </>
      ) : (
        <p className="text-slate-400 mb-8">Your report was submitted. If you navigated here directly, your token was not preserved — please check any copy you saved.</p>
      )}
      <div className="flex justify-center gap-4">
        <Link to="/track" className="border border-slate-500 hover:border-amber-400 px-5 py-2 rounded-lg">Track this report</Link>
        <Link to="/" className="border border-slate-500 hover:border-amber-400 px-5 py-2 rounded-lg">Return home</Link>
      </div>
    </div>
  );
}
