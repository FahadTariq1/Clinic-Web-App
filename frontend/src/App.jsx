import { useEffect, useState } from 'react'
import { getHealth } from './api'
import './App.css'

function App() {
  const [apiStatus, setApiStatus] = useState('Checking backend...')
  const [apiError, setApiError] = useState(false)

  useEffect(() => {
    getHealth()
      .then((data) => {
        setApiError(false)
        setApiStatus(`Backend connected: ${data.service} (${data.status})`)
      })
      .catch(() => {
        setApiError(true)
        setApiStatus(
          'Cannot reach the backend. Start Django on port 8000, then refresh.'
        )
      })
  }, [])

  return (
    <main className="page">
      <p className="eyebrow">Clinic Web App</p>
      <h1>Frontend is running</h1>
      <p className="lead">
        React on port 5173 talks to Django REST Framework on port 8000 only
        through HTTP APIs.
      </p>
      <p className={apiError ? 'status error' : 'status ok'}>{apiStatus}</p>
    </main>
  )
}

export default App
