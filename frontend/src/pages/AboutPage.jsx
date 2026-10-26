export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 space-y-6">
      <h1 className="text-2xl font-bold">About & Methodology</h1>
      <p className="text-slate-300">
        CrimeIntel is a decision-support platform. It combines anonymous crowdsourced crime
        reporting with spatio-temporal machine learning to help law-enforcement agencies
        visualize historical crime patterns and estimate area/time risk for proactive resource
        planning.
      </p>
      <h2 className="font-semibold text-lg">What the system is not</h2>
      <ul className="list-disc list-inside text-slate-400 text-sm space-y-1">
        <li>It does not predict whether a specific individual will commit a crime.</li>
        <li>It does not autonomously dispatch police or take enforcement action.</li>
        <li>Predictions are probabilistic estimates, not certainties.</li>
      </ul>
      <h2 className="font-semibold text-lg">Ethics & Limitations</h2>
      <p className="text-slate-400 text-sm">
        Historical crime data can reflect social and systemic biases in reporting and policing;
        predictive models trained on it can reproduce those biases. Model performance may vary
        across cities and periods, and under-reported crime types will be under-represented.
        Predictions are intended to support — not replace — human judgment, and all
        law-enforcement decisions require human oversight.
      </p>
    </div>
  );
}
