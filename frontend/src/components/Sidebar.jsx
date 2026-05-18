import { FlaskConical, LayoutDashboard, Plus, List, Settings, Zap } from "lucide-react";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "create", label: "New Test", icon: Plus },
  { id: "tests", label: "Test Library", icon: List },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ active, onChange }) {
  return (
    <aside className="w-64 min-h-screen bg-ink-900 border-r border-ink-700 flex flex-col">
      {/* Logo */}
      <div className="px-6 py-7 border-b border-ink-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-acid-500 rounded-xl flex items-center justify-center shadow-lg shadow-acid-500/30">
            <FlaskConical size={18} className="text-ink-950" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="font-display text-lg text-white leading-none">TestForge</h1>
            <p className="text-[10px] text-ink-500 mt-0.5 font-mono tracking-wider">JIRA × XRAY</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 text-left
              ${active === id
                ? "bg-acid-500/10 text-acid-400 border border-acid-500/20"
                : "text-ink-500 hover:text-white hover:bg-ink-800"
              }`}
          >
            <Icon size={16} />
            {label}
            {id === "create" && (
              <span className="ml-auto w-5 h-5 bg-acid-500 rounded-full flex items-center justify-center">
                <span className="text-ink-950 text-[10px] font-bold">+</span>
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-ink-700">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-ink-800 border border-ink-700">
          <Zap size={12} className="text-acid-500" />
          <span className="text-[11px] text-ink-500">Connected to Xray Cloud</span>
        </div>
      </div>
    </aside>
  );
}
