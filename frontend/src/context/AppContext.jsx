import { createContext, useContext, useState, useCallback } from 'react'
import { getProjects } from '../services/api'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [projects, setProjects] = useState([])
  const [selectedProject, setSelectedProject] = useState(null)
  const [loadingProjects, setLoadingProjects] = useState(false)

  const fetchProjects = useCallback(async () => {
    setLoadingProjects(true)
    try {
      const { data } = await getProjects()
      setProjects(data)
      if (!selectedProject) {
        const defaultProject = data.find(
          (project) => String(project.id) === '10001'
        )
        if (defaultProject) {
          setSelectedProject(defaultProject)
        }
      }
    } finally {
      setLoadingProjects(false)
    }
  }, [selectedProject])

  return (
    <AppContext.Provider
      value={{
        projects,
        fetchProjects,
        loadingProjects,
        selectedProject,
        setSelectedProject,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
