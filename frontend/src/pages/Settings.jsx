import { useState } from "react";
import {
  CheckCircle2, XCircle, Loader2, Settings2,
  Server, Key, Globe, Eye, EyeOff
} from "lucide-react";
import { validateConfig } from "../services/api";

function EnvRow({ name, description, example }) {
  return (
    <div className="flex items-start gap-4 py-4 border-b border-ink-700 last:border-0">
      <code className="text-xs bg-ink-900 border border-ink-700 rounded-lg px-3 py-1.5 text-acid-400 whitespace-nowrap font-mono mt-0.5">
        {name}
      </code>
      <div>
        <p className="text-sm text-white">{description}</p>
        <p className="text-xs text-ink-500 mt-0.5 font-mono">{example}</p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [validating, setValidating] = useState(false);
  const [status, setStatus] = useState(null); // null | {valid, issues}

  const validate = async () => {
    setValidating(true);
    setStatus(null);
    try {
      const { data } = await validateConfig();
      setStatus(data);
    } catch (err) {
      setStatus({ valid: false, issues: [err.message] });
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-8 animate-fade-in">
      <div>
        <h2 className="font-display text-3xl text-white">Settings</h2>
        <p className="text-ink-500 text-sm mt-1">
          Configure your Jira and Xray integration via environment variables
        </p>
      </div>

      {/* Connection Check */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Server size={15} className="text-acid-500" />
            <h3 className="font-semibold text-white">Connection Status</h3>
          </div>
          <button onClick={validate} disabled={validating} className="btn-primary">
            {validating ? (
              <><Loader2 size={13} className="animate-spin" /> Validating…</>
            ) : (
              <><Settings2 size={13} /> Test Connection</>
            )}
          </button>
        </div>

        {status === null && !validating && (
          <p className="text-ink-500 text-sm">
            Click "Test Connection" to verify your Jira and Xray credentials.
          </p>
        )}

        {status?.valid && (
          <div className="flex items-center gap-3 bg-acid-500/10 border border-acid-500/20 rounded-xl px-4 py-3">
            <CheckCircle2 size={18} className="text-acid-500 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-white">All systems connected</p>
              <p className="text-xs text-ink-500 mt-0.5">Jira and Xray Cloud are reachable and authenticated.</p>
            </div>
          </div>
        )}

        {status && !status.valid && (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 mb-2">
              <XCircle size={16} className="text-rose-400 flex-shrink-0" />
              <p className="text-sm font-semibold text-white">Connection failed</p>
            </div>
            <ul className="space-y-1">
              {status.issues?.map((issue, i) => (
                <li key={i} className="text-xs text-rose-400 font-mono">• {issue}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Environment Variables Reference */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-2">
          <Key size={15} className="text-acid-500" />
          <h3 className="font-semibold text-white">Backend Environment Variables</h3>
        </div>
        <p className="text-xs text-ink-500 mb-4">
          Configure these in <code className="text-acid-400 font-mono">backend/.env</code>
        </p>

        <div className="divide-y divide-ink-700">
          <EnvRow name="JIRA_BASE_URL" description="Your Atlassian domain URL" example="https://your-org.atlassian.net" />
          <EnvRow name="JIRA_EMAIL" description="Email used to log into Jira" example="dev@yourcompany.com" />
          <EnvRow name="JIRA_API_TOKEN" description="Jira API token (from id.atlassian.com)" example="ATATT3xFfGF0..." />
          <EnvRow name="XRAY_CLIENT_ID" description="Xray Cloud App client ID" example="AABBCCDD..." />
          <EnvRow name="XRAY_CLIENT_SECRET" description="Xray Cloud App client secret" example="xxxxxxxx..." />
          <EnvRow name="PORT" description="Backend server port (default: 4000)" example="4000" />
          <EnvRow name="FRONTEND_URL" description="Allowed CORS origin for frontend" example="http://localhost:5173" />
        </div>
      </div>

      {/* Frontend ENV */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-2">
          <Globe size={15} className="text-acid-500" />
          <h3 className="font-semibold text-white">Frontend Environment Variables</h3>
        </div>
        <p className="text-xs text-ink-500 mb-4">
          Configure these in <code className="text-acid-400 font-mono">frontend/.env</code>
        </p>
        <div>
          <EnvRow name="VITE_API_BASE_URL" description="URL of the backend API" example="http://localhost:4000/api" />
        </div>
      </div>

      {/* How to get tokens */}
      <div className="card p-6 border-sky-400/20 bg-sky-400/5">
        <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
          <Globe size={15} className="text-sky-400" />
          Where to get your credentials
        </h3>
        <ul className="space-y-2 text-sm text-ink-400">
          <li>
            <span className="text-white font-medium">Jira API Token:</span>{" "}
            <a href="https://id.atlassian.com/manage-profile/security/api-tokens"
              target="_blank" rel="noopener noreferrer"
              className="text-sky-400 hover:text-sky-300 underline">
              id.atlassian.com → Security → API tokens
            </a>
          </li>
          <li>
            <span className="text-white font-medium">Xray Cloud Credentials:</span>{" "}
            <a href="https://docs.getxray.app/display/XRAYCLOUD/Global+Settings%3A+API+Keys"
              target="_blank" rel="noopener noreferrer"
              className="text-sky-400 hover:text-sky-300 underline">
              Xray App Settings → API Keys
            </a>
          </li>
        </ul>
      </div>
    </div>
  );
}
