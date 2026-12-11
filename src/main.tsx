import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import { Dashboard } from './Dashboard'
import { readRecords } from './crm-prototype-store'
import './styles.css'
import './deal-details.css'
import './motion.css'

if (import.meta.env.MODE === 'test') {
  const testCase = new URLSearchParams(location.search).get('crm-test')
  if (testCase === 'send-fail' || testCase === 'pipeline-fail' || testCase === 'pipeline-empty') {
    const baseline = testCase === 'pipeline-empty' ? String(readRecords(localStorage).added.length) : '1'
    sessionStorage.setItem(`travix-test-${testCase}`, baseline)
    const url = new URL(location.href)
    url.searchParams.delete('crm-test')
    history.replaceState(history.state, '', url)
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Dashboard />
  </StrictMode>,
)
