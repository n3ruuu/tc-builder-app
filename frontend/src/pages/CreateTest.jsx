import { useState } from 'react'
import { FlaskConical, Tag, FileText, Loader2, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../context/AppContext'
import { createTest } from '../services/api'
import StepEditor from '../components/StepEditor'
import ProjectSelector from '../components/ProjectSelector'

const TEST_TYPES = ['Manual', 'Automated', 'Cucumber']
const PRIORITIES = ['Highest', 'High', 'Medium', 'Low', 'Lowest']

const EMPTY_FORM = {
  summary: '',
  description: 'This test aims to:\n- Check if ',
  testType: 'Manual',
  labels: '',
  priority: 'Medium',
  steps: [],
}

export default function CreateTest() {
  const { selectedProject } = useApp()
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [queue, setQueue] = useState([])
  const [submittedResults, setSubmittedResults] = useState([])

  const DEFAULT_DESCRIPTION_TEMPLATE = 'This test aims to:\n- Check if '

  const formatDefaultDescription = (summary) => {
    const trimmed = summary?.trim()
    if (!trimmed) return DEFAULT_DESCRIPTION_TEMPLATE

    const lower = trimmed.toLowerCase()
    const ifIndex = lower.indexOf('if ')
    if (ifIndex === -1) return DEFAULT_DESCRIPTION_TEMPLATE

    const afterIf = trimmed.slice(ifIndex + 3).trim()
    return `This test aims to:\n- Check if ${afterIf}`
  }

  const set = (k, v) =>
    setForm((f) => {
      const next = { ...f, [k]: v }

      if (k === 'summary') {
        const previousDefault = formatDefaultDescription(f.summary)
        if (
          !f.description ||
          f.description === previousDefault ||
          f.description === DEFAULT_DESCRIPTION_TEMPLATE
        ) {
          next.description = formatDefaultDescription(v)
        }
      }

      return next
    })

  const buildQueuedTest = () => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    projectKey: selectedProject?.key,
    summary: form.summary.trim(),
    description: form.description.trim(),
    testType: form.testType,
    steps: form.steps,
    labels: form.labels
      ? form.labels
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean)
      : [],
  })

  const buildPayload = (queuedTest) => ({
    projectKey: queuedTest.projectKey,
    summary: queuedTest.summary,
    description: queuedTest.description,
    testType: queuedTest.testType,
    steps: queuedTest.steps,
    labels: queuedTest.labels,
  })

  const handleAddToQueue = () => {
    if (!selectedProject) return toast.error('Please select a project first')
    if (!form.summary.trim()) return toast.error('Summary is required')
    if (form.steps.length === 0)
      return toast.error('Add at least one test step')

    setQueue((prev) => [...prev, buildQueuedTest()])
    toast.success('Test queued for Jira submission')
  }

  const handleSubmitQueue = async () => {
    if (queue.length === 0) return
    setSubmitting(true)

    const successful = []
    const failed = []

    for (const queuedTest of queue) {
      try {
        const { data } = await createTest(buildPayload(queuedTest))
        successful.push(data)
      } catch (err) {
        failed.push(queuedTest)
      }
    }

    if (successful.length > 0) {
      setSubmittedResults((prev) => [...successful, ...prev])
      toast.success(`${successful.length} test(s) submitted to Jira`)
    }

    if (failed.length > 0) {
      setQueue(failed)
      toast.error(
        `${failed.length} test(s) failed to submit. They remain in the queue.`
      )
    } else {
      setQueue([])
    }

    setSubmitting(false)
  }

  const removeQueuedTest = (id) => {
    setQueue((prev) => prev.filter((item) => item.id !== id))
  }

  const reset = () => {
    setForm(EMPTY_FORM)
  }

  return (
    <>
      <div className="max-w-3xl space-y-6 animate-fade-in">
        {/* Header */}
        <div>
          <h2 className="font-display text-3xl text-white">New Test Case</h2>
          <p className="text-ink-500 text-sm mt-1">
            Build a structured test with Xray-compatible steps
          </p>
        </div>

        {/* Project */}
        <div className="card p-6">
          <ProjectSelector />
        </div>

        {/* Meta */}
        <div className="card p-6 space-y-5">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <FileText size={15} className="text-acid-500" />
            Test Details
          </h3>

          {/* Summary */}
          <div>
            <label className="label">Summary *</label>
            <input
              type="text"
              value={form.summary}
              onChange={(e) => set('summary', e.target.value)}
              placeholder="e.g. Verify user can login with valid credentials"
              className="input-base"
              maxLength={255}
            />
            <p className="text-xs text-ink-600 mt-1 text-right">
              {form.summary.length}/255
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="label">Description</label>
            <textarea
              rows={3}
              value={form.description}
              readOnly
              className="input-base resize-none bg-ink-950"
            />
          </div>

          {/* Type + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Test Type</label>
              <div className="relative">
                <select
                  value={form.testType}
                  onChange={(e) => set('testType', e.target.value)}
                  className="input-base appearance-none pr-8"
                >
                  {TEST_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none"
                />
              </div>
            </div>
            <div>
              <label className="label">Priority</label>
              <div className="relative">
                <select
                  value={form.priority}
                  onChange={(e) => set('priority', e.target.value)}
                  className="input-base appearance-none pr-8"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none"
                />
              </div>
            </div>
          </div>

          {/* Labels */}
          <div>
            <label className="label flex items-center gap-1.5">
              <Tag size={11} />
              Labels
            </label>
            <input
              type="text"
              value={form.labels}
              onChange={(e) => set('labels', e.target.value)}
              placeholder="smoke, regression, login  (comma-separated)"
              className="input-base font-mono text-xs"
            />
          </div>
          <div>
            <label className="label flex items-center gap-1.5">
              <Tag size={11} />
              Labels
            </label>
            <input
              type="text"
              value={form.labels}
              onChange={(e) => set('labels', e.target.value)}
              placeholder="smoke, regression, login  (comma-separated)"
              className="input-base font-mono text-xs"
            />
          </div>
        </div>

        {/* Steps */}
        <div className="card p-6">
          <StepEditor
            steps={form.steps}
            onChange={(steps) => set('steps', steps)}
          />
        </div>

        {/* Summary preview */}
        {form.steps.length > 0 && (
          <div className="card p-5 border-acid-500/20 bg-acid-500/5">
            <div className="flex items-center gap-2 mb-3">
              <FlaskConical size={14} className="text-acid-500" />
              <span className="text-xs font-semibold text-acid-400 uppercase tracking-wider">
                Ready to Submit
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-display text-white">
                  {form.steps.length}
                </p>
                <p className="text-xs text-ink-500">Steps</p>
              </div>
              <div>
                <p className="text-2xl font-display text-white">
                  {form.testType}
                </p>
                <p className="text-xs text-ink-500">Test Type</p>
              </div>
              <div>
                <p className="text-2xl font-display text-white">
                  {selectedProject?.key || '—'}
                </p>
                <p className="text-xs text-ink-500">Project</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4">
          <button
            onClick={handleAddToQueue}
            disabled={submitting || !selectedProject}
            className="btn-primary min-w-40 justify-center"
          >
            Add to Queue
          </button>
          <button
            onClick={handleSubmitQueue}
            disabled={submitting || queue.length === 0}
            className="btn-primary min-w-40 justify-center"
          >
            {submitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Submitting…
              </>
            ) : (
              'Submit Queue to Jira'
            )}
          </button>
        </div>

        {queue.length > 0 && (
          <div className="card p-4 border-ink-700 bg-ink-950/70">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-ink-400">Queued tests to submit:</p>
              <span className="text-xs text-ink-500">
                {queue.length} pending
              </span>
            </div>
            <div className="space-y-3">
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-ink-700 bg-ink-900 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {item.summary || 'Untitled test'}
                      </p>
                      <p className="text-xs text-ink-500">
                        {item.steps.length} step(s) · {item.testType}
                      </p>
                    </div>
                    <button
                      onClick={() => removeQueuedTest(item.id)}
                      className="text-ink-500 hover:text-white text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {submittedResults.length > 0 && (
          <div className="space-y-3">
            {submittedResults.map((item) => (
              <div
                key={item.issueKey}
                className="card p-4 border-acid-500/20 bg-acid-500/5"
              >
                <p className="text-sm text-acid-200">
                  Test created successfully as{' '}
                  <a
                    href={item.issueUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-acid-400 underline"
                  >
                    {item.issueKey}
                  </a>
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-3 pb-8">
          <button onClick={reset} className="btn-ghost">
            Clear All Fields
          </button>
        </div>
      </div>
    </>
  )
}
