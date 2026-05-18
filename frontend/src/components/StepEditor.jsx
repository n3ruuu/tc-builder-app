import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp } from "lucide-react";

function StepRow({ step, index, total, onChange, onRemove, onMove }) {
  return (
    <div className="step-row group animate-slide-up">
      <div className="flex items-start gap-3">
        {/* Index + drag handle */}
        <div className="flex flex-col items-center gap-1 pt-1">
          <GripVertical size={14} className="text-ink-600 cursor-grab" />
          <span className="font-mono text-xs font-bold text-acid-500 w-5 text-center">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>

        {/* Fields */}
        <div className="flex-1 grid grid-cols-1 gap-3">
          <div>
            <label className="label">Action / Step</label>
            <textarea
              rows={2}
              value={step.action}
              onChange={(e) => onChange(index, "action", e.target.value)}
              placeholder="Describe what the tester should do…"
              className="input-base resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Test Data</label>
              <input
                type="text"
                value={step.data}
                onChange={(e) => onChange(index, "data", e.target.value)}
                placeholder="e.g. username=test@mail.com"
                className="input-base font-mono text-xs"
              />
            </div>
            <div>
              <label className="label">Expected Result</label>
              <input
                type="text"
                value={step.expectedResult}
                onChange={(e) => onChange(index, "expectedResult", e.target.value)}
                placeholder="What should happen?"
                className="input-base"
              />
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity pt-1">
          <button
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            className="p-1.5 rounded-lg hover:bg-ink-700 text-ink-500 hover:text-white disabled:opacity-30 transition-all"
          >
            <ChevronUp size={14} />
          </button>
          <button
            onClick={() => onMove(index, 1)}
            disabled={index === total - 1}
            className="p-1.5 rounded-lg hover:bg-ink-700 text-ink-500 hover:text-white disabled:opacity-30 transition-all"
          >
            <ChevronDown size={14} />
          </button>
          <button
            onClick={() => onRemove(index)}
            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-ink-500 hover:text-rose-400 transition-all"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

const EMPTY_STEP = () => ({ action: "", data: "", expectedResult: "" });

export default function StepEditor({ steps, onChange }) {
  const addStep = () => onChange([...steps, EMPTY_STEP()]);

  const updateStep = (idx, field, value) => {
    const updated = steps.map((s, i) => (i === idx ? { ...s, [field]: value } : s));
    onChange(updated);
  };

  const removeStep = (idx) => onChange(steps.filter((_, i) => i !== idx));

  const moveStep = (idx, dir) => {
    const next = idx + dir;
    if (next < 0 || next >= steps.length) return;
    const arr = [...steps];
    [arr[idx], arr[next]] = [arr[next], arr[idx]];
    onChange(arr);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <label className="label mb-0">Test Steps</label>
          <p className="text-xs text-ink-500">{steps.length} step{steps.length !== 1 ? "s" : ""} defined</p>
        </div>
        <button onClick={addStep} className="btn-ghost text-xs py-2 px-3">
          <Plus size={13} />
          Add Step
        </button>
      </div>

      {steps.length === 0 ? (
        <div
          onClick={addStep}
          className="border-2 border-dashed border-ink-700 rounded-2xl p-10 text-center cursor-pointer
            hover:border-acid-500/40 hover:bg-acid-500/5 transition-all duration-300 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-ink-800 flex items-center justify-center mx-auto mb-3
            group-hover:bg-acid-500/10 transition-all">
            <Plus size={20} className="text-ink-500 group-hover:text-acid-500 transition-colors" />
          </div>
          <p className="text-ink-500 text-sm">Click to add your first test step</p>
          <p className="text-ink-600 text-xs mt-1">Each step has an action, test data, and expected result</p>
        </div>
      ) : (
        <div className="space-y-3">
          {steps.map((step, idx) => (
            <StepRow
              key={idx}
              step={step}
              index={idx}
              total={steps.length}
              onChange={updateStep}
              onRemove={removeStep}
              onMove={moveStep}
            />
          ))}
          <button
            onClick={addStep}
            className="w-full py-3 rounded-xl border-2 border-dashed border-ink-700 text-ink-500
              hover:border-acid-500/40 hover:text-acid-500 hover:bg-acid-500/5 transition-all
              duration-200 text-sm flex items-center justify-center gap-2"
          >
            <Plus size={14} />
            Add another step
          </button>
        </div>
      )}
    </div>
  );
}
