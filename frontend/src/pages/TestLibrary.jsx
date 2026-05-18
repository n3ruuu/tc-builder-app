import { useState, useEffect } from 'react'
import {
  FlaskConical,
  Search,
  ExternalLink,
  RefreshCw,
  SlidersHorizontal,
  Plus,
  Filter,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { getXrayTests, getXrayTestDetail } from '../services/api'

const TYPE_COLORS = {
  Manual: 'bg-acid-500/10 text-acid-400 border-acid-500/20',
  Automated: 'bg-sky-400/10 text-sky-400 border-sky-400/20',
  Cucumber: 'bg-violet-400/10 text-violet-400 border-violet-400/20',
}

export default function TestLibrary({ onNavigate }) {
  const { selectedProject } = useApp()
  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('All')
  const [stepDetails, setStepDetails] = useState({})
  const [activeTestKey, setActiveTestKey] = useState(null)

  const load = () => {
    if (!selectedProject) return
    setLoading(true)
    getXrayTests(selectedProject.key, 50)
      .then(({ data }) =>
        setTests(Array.isArray(data) ? data : data?.tests || [])
      )
      .catch(() => setTests([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [selectedProject])

  const loadTestSteps = async (testKey) => {
    if (activeTestKey === testKey) {
      setActiveTestKey(null)
      return
    }

    setActiveTestKey(testKey)
    if (stepDetails[testKey]?.data || stepDetails[testKey]?.error) return

    setStepDetails((prev) => ({
      ...prev,
      [testKey]: { ...(prev[testKey] || {}), loading: true, error: null },
    }))

    try {
      const { data } = await getXrayTestDetail(testKey)
      setStepDetails((prev) => ({
        ...prev,
        [testKey]: { data, loading: false, error: null },
      }))
    } catch (err) {
      setStepDetails((prev) => ({
        ...prev,
        [testKey]: {
          data: null,
          loading: false,
          error: err.message || 'Unable to load step details',
        },
      }))
    }
  }

  const filtered = tests.filter((t) => {
    const summary = t.summary || t.jira?.summary || ''
    const key = t.jira?.key || t.key || ''
    const matchSearch =
      !search ||
      summary.toLowerCase().includes(search.toLowerCase()) ||
      key.toLowerCase().includes(search.toLowerCase())
    const matchType = filterType === 'All' || t.testType === filterType
    return matchSearch && matchType
  })

  if (!selectedProject) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center">
        <p className="text-ink-500">
          Select a project to view its test library.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-3xl text-white">Test Library</h2>
          <p className="text-ink-500 text-sm mt-1">
            {tests.length} tests in{' '}
            <span className="text-acid-400 font-mono">
              {selectedProject.key}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-ghost">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button onClick={() => onNavigate('create')} className="btn-primary">
            <Plus size={14} />
            New Test
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tests by name or key…"
            className="input-base pl-9"
          />
        </div>
        <div className="flex items-center gap-2 bg-ink-800 border border-ink-700 rounded-xl px-3">
          <Filter size={13} className="text-ink-500" />
          {['All', 'Manual', 'Automated', 'Cucumber'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filterType === t
                  ? 'bg-acid-500/10 text-acid-400'
                  : 'text-ink-500 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="skeleton h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <FlaskConical size={32} className="text-ink-600 mx-auto mb-4" />
          <p className="text-ink-500">No tests match your filters.</p>
          {search && (
            <button
              onClick={() => setSearch('')}
              className="mt-3 text-acid-400 text-sm hover:text-acid-300 transition-colors"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((test, i) => {
            const key = test.jira?.key || test.key || `TEST-${i}`
            const identifier = test.id || key
            const summary =
              test.summary || test.jira?.summary || 'Untitled Test'
            const type = test.testType || 'Manual'
            const detail = stepDetails[identifier]
            const stepCount =
              detail?.data?.steps?.length ??
              (test.steps !== undefined ? test.steps.length : null)
            const loadedSteps = detail?.data?.steps || []
            const isActive = activeTestKey === identifier
            const stepSummary =
              stepCount === null
                ? 'Steps not loaded'
                : stepCount > 0
                  ? `${stepCount} step${stepCount !== 1 ? 's' : ''}`
                  : 'No steps defined'

            return (
              <div key={identifier} className="space-y-2">
                <div
                  className="card px-5 py-4 flex flex-col gap-4 hover:border-ink-600 transition-all duration-200 group animate-slide-up"
                  style={{ animationDelay: `${i * 30}ms` }}
                >
                  <div className="flex items-center gap-4 w-full">
                    <div className="w-10 h-10 bg-acid-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FlaskConical size={16} className="text-acid-500" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-mono text-xs text-acid-400 font-bold">
                          {key}
                        </span>
                        <span
                          className={`badge border ${TYPE_COLORS[type] || TYPE_COLORS.Manual}`}
                        >
                          {type}
                        </span>
                        <span className="text-ink-500 text-xs rounded-full border border-ink-700 bg-ink-900 px-2 py-1">
                          {test.status || test.jira?.status || 'Unknown'}
                        </span>
                      </div>
                      <p className="text-sm text-white truncate">{summary}</p>
                      <p className="text-xs text-ink-500 mt-0.5">
                        {stepSummary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => loadTestSteps(identifier)}
                        className="btn-ghost py-2 px-3 text-xs"
                      >
                        {isActive ? 'Hide steps' : 'View steps'}
                      </button>
                      <a
                        href={`${import.meta.env.VITE_JIRA_URL || '#'}/browse/${key}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="opacity-0 group-hover:opacity-100 transition-opacity btn-ghost py-2 px-3 text-xs"
                      >
                        <ExternalLink size={13} />
                        Jira
                      </a>
                    </div>
                  </div>
                </div>

                {isActive && (
                  <div className="card border-ink-700 bg-ink-950 p-5">
                    {detail?.loading ? (
                      <p className="text-sm text-ink-500">Loading steps…</p>
                    ) : detail?.error ? (
                      <p className="text-sm text-rose-400">{detail.error}</p>
                    ) : loadedSteps.length === 0 ? (
                      <p className="text-sm text-ink-500">
                        No step details available for this test.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {loadedSteps.map((step, idx) => {
                          const action = step.action || step.description || ''
                          const data = step.data || step.testData || ''
                          const expectedResult =
                            step.expectedResult || step.result || ''
                          return (
                            <div
                              key={idx}
                              className="rounded-2xl border border-ink-700 p-4 bg-ink-900"
                            >
                              <div className="flex items-center justify-between gap-3 mb-2">
                                <span className="font-mono text-xs text-acid-400">
                                  Step {idx + 1}
                                </span>
                                {data ? (
                                  <span className="text-ink-500 text-xs font-mono">
                                    {data}
                                  </span>
                                ) : null}
                              </div>
                              <p className="text-sm text-white mb-2">
                                {action || 'No action provided'}
                              </p>
                              {expectedResult ? (
                                <p className="text-xs text-ink-500">
                                  Expected result: {expectedResult}
                                </p>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
