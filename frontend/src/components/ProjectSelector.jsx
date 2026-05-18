import { useEffect } from "react";
import { ChevronDown, Folder, Loader2 } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function ProjectSelector() {
  const { projects, fetchProjects, loadingProjects, selectedProject, setSelectedProject } = useApp();

  useEffect(() => { fetchProjects(); }, []);

  return (
    <div className="relative">
      <label className="label">Active Project</label>
      <div className="relative">
        <Folder size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
        <select
          value={selectedProject?.key || ""}
          onChange={(e) => {
            const p = projects.find((x) => x.key === e.target.value);
            setSelectedProject(p || null);
          }}
          className="input-base pl-9 pr-8 appearance-none cursor-pointer"
          disabled={loadingProjects}
        >
          <option value="">
            {loadingProjects ? "Loading projects…" : "Select a project"}
          </option>
          {projects.map((p) => (
            <option key={p.key} value={p.key}>
              [{p.key}] {p.name}
            </option>
          ))}
        </select>
        {loadingProjects ? (
          <Loader2 size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-500 animate-spin" />
        ) : (
          <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
        )}
      </div>
    </div>
  );
}
