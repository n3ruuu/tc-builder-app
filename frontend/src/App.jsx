import { useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { AppProvider } from './context/AppContext'
import Sidebar from './components/Sidebar'
import ProjectSelector from './components/ProjectSelector'
import Dashboard from './pages/Dashboard'
import CreateTest from './pages/CreateTest'
import TestLibrary from './pages/TestLibrary'
import Settings from './pages/Settings'

const PAGES = {
  dashboard: Dashboard,
  create: CreateTest,
  tests: TestLibrary,
  settings: Settings,
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const Page = PAGES[page]

  return (
    <AppProvider>
      <div className="light-theme flex min-h-screen bg-ink-950">
        <Sidebar active={page} onChange={setPage} />

        <main className="flex-1 flex flex-col">
          {/* Top bar */}
          <header className="h-16 border-b border-ink-700 bg-ink-900/50 backdrop-blur flex items-center px-8 gap-6">
            <div className="flex-1" />
            <div className="w-72">
              <ProjectSelector />
            </div>
          </header>

          {/* Content */}
          <div className="flex-1 p-8 overflow-y-auto">
            <Page onNavigate={setPage} />
          </div>
        </main>
      </div>

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#ffffff',
            color: '#0f172a',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            fontFamily: "'DM Sans', sans-serif",
            fontSize: '13px',
          },
          success: { iconTheme: { primary: '#9de02a', secondary: '#0f172a' } },
          error: { iconTheme: { primary: '#f04d6e', secondary: '#0f172a' } },
        }}
      />
    </AppProvider>
  )
}
