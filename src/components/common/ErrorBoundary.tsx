import React from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/primitives'

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering error' }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full rounded-lg border border-slate-200 bg-white p-6 shadow-sm text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Application Error Boundary</h2>
            <p className="mt-1.5 text-sm text-slate-600">{this.state.message}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="outline" onClick={() => window.location.reload()}>
                <RotateCcw className="h-4 w-4" />
                Reload Workspace
              </Button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
