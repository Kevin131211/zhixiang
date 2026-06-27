import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo)
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null })
    window.location.href = '/dashboard'
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream flex items-center justify-center p-6">
          <div className="max-w-md w-full card text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-terracotta/10 rounded-full mb-6">
              <AlertTriangle className="w-8 h-8 text-terracotta" />
            </div>
            <h1 className="text-2xl font-serif mb-3">出现了一些问题</h1>
            <p className="text-muted mb-2">应用遇到了意外错误</p>
            {this.state.error && (
              <p className="text-sm text-muted/70 mb-6 font-mono bg-cream px-3 py-2 rounded">
                {this.state.error.message}
              </p>
            )}
            <button onClick={this.handleReset} className="btn-primary">
              返回首页
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
