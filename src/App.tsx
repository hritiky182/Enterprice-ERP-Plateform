import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { ErpProvider } from '@/app/providers/ErpProvider'
import { AppRouter } from '@/app/router/AppRouter'

export function App() {
  return (
    <ErrorBoundary>
      <ErpProvider>
        <AppRouter />
      </ErpProvider>
    </ErrorBoundary>
  )
}

export default App
