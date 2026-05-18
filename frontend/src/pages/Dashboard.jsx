import { useEffect, useState } from "react";
import {
  FlaskConical, Plus, TrendingUp, CheckCircle2,
  Clock, AlertCircle, ExternalLink, ArrowRight
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { getXrayTests } from "../services/api";

function StatCard({ label, value, icon: Icon, color, sub }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="text-3xl font-display text-white mb-1">{value}</p>
      <p className="text-sm text-ink-500">{label}</p>
      {sub && <p className="text-xs text-ink-600 mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard({ onNavigate }) {
  const { selectedProject } = useApp();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedProject) return;
    setLoading(true);
    getXrayTests(selectedProject.key, 10)
      .then(({ data }) => setTests(Array.isArray(data) ? data : data?.tests || []))
      .catch(() => setTests([]))
      .finally(() => setLoading(false));
  }, [selectedProject]);

  if (!selectedProject) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center py-32">
        <div className="w-20 h-20 bg-ink-800 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-ink-700">
          <FlaskConical size={32} className="text-ink-500" />
        </div>
        <h2 className="font-display text-2xl text-white mb-2">Select a Project</h2>
        <p className="text-ink-500 text-sm max-w-xs">
          Choose a Jira project from the top bar to start building and managing test cases.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-3xl text-white">Dashboard</h2>
          <p className="text-ink-500 text-sm mt-1">
            Project{" "}
            <span className="text-acid-400 font-mono">{selectedProject.key}</span>{" "}
            — {selectedProject.name}
          </p>
        </div>
        <button onClick={() => onNavigate("create")} className="btn-primary">
          <Plus size={15} />
          New Test Case
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Tests" value={loading ? "—" : tests.length} icon={FlaskConical}
          color="bg-acid-500/10 text-acid-500" />
        <StatCard label="Passed" value="—" icon={CheckCircle2}
          color="bg-sky-400/10 text-sky-400" sub="Run tests to see results" />
        <StatCard label="Pending" value="—" icon={Clock}
          color="bg-amber-400/10 text-amber-400" />
        <StatCard label="Failed" value="—" icon={AlertCircle}
          color="bg-rose-400/10 text-rose-400" />
      </div>

      {/* Recent Tests */}
      <div className="card">
        <div className="flex items-center justify-between px-6 py-5 border-b border-ink-700">
          <h3 className="font-semibold text-white">Recent Test Cases</h3>
          <button onClick={() => onNavigate("tests")} className="flex items-center gap-1.5 text-xs text-ink-500 hover:text-acid-400 transition-colors">
            View all <ArrowRight size={12} />
          </button>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton h-14 w-full" />
            ))}
          </div>
        ) : tests.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-ink-500 text-sm">No tests found for this project.</p>
            <button onClick={() => onNavigate("create")} className="mt-4 btn-primary mx-auto">
              <Plus size={14} />
              Create First Test
            </button>
          </div>
        ) : (
          <div className="divide-y divide-ink-700">
            {tests.map((test, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4 hover:bg-ink-700/30 transition-colors group">
                <div className="w-8 h-8 bg-acid-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FlaskConical size={14} className="text-acid-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">
                    {test.summary || test.jira?.summary || "Test Case"}
                  </p>
                  <p className="text-xs text-ink-500 font-mono mt-0.5">
                    {test.jira?.key || test.key || "—"}
                  </p>
                </div>
                <span className={`badge ${
                  test.testType === "Automated"
                    ? "bg-sky-400/10 text-sky-400 border border-sky-400/20"
                    : "bg-acid-500/10 text-acid-400 border border-acid-500/20"
                }`}>
                  {test.testType || "Manual"}
                </span>
                <a
                  href={`${import.meta.env.VITE_JIRA_URL || "#"}/browse/${test.jira?.key || test.key}`}
                  target="_blank" rel="noopener noreferrer"
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-ink-500 hover:text-white"
                >
                  <ExternalLink size={14} />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
