import { CheckCircle, ExternalLink, X, Copy } from "lucide-react";
import { useState } from "react";

export default function SuccessModal({ result, onClose, onCreateAnother }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(result.issueKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-md mx-4 p-8 animate-slide-up shadow-2xl">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-ink-700 text-ink-500 hover:text-white transition-all"
        >
          <X size={16} />
        </button>

        {/* Icon */}
        <div className="w-16 h-16 bg-acid-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-acid-500/20">
          <CheckCircle size={32} className="text-acid-500" />
        </div>

        <h2 className="font-display text-2xl text-white text-center mb-2">Test Created!</h2>
        <p className="text-ink-500 text-sm text-center mb-6">
          Your test case has been created in Jira and synced with Xray.
        </p>

        {/* Issue Key */}
        <div className="bg-ink-900 rounded-xl p-4 flex items-center justify-between mb-6 border border-ink-700">
          <div>
            <p className="text-xs text-ink-500 mb-1">Issue Key</p>
            <p className="font-mono text-lg font-bold text-acid-400">{result.issueKey}</p>
          </div>
          <button onClick={copy} className="btn-ghost text-xs py-2 px-3">
            <Copy size={13} />
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button onClick={onCreateAnother} className="btn-ghost flex-1 justify-center">
            Create Another
          </button>
          <a
            href={result.issueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary flex-1 justify-center"
          >
            <ExternalLink size={14} />
            Open in Jira
          </a>
        </div>
      </div>
    </div>
  );
}
