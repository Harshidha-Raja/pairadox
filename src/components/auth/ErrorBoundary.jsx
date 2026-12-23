import { LanguageContext } from '../../i18n/useLanguage'
import { Component } from 'react'

/**
 * Catches unexpected React rendering errors so the site shows a helpful
 * message instead of a completely blank screen.
 */
export class ErrorBoundary extends Component {
  static contextType = LanguageContext
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled React render error:', error, info?.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-svh flex items-center justify-center p-6" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
          <div className="paper-card max-w-md w-full p-6 space-y-4" style={{ borderColor: 'var(--pink-deep)' }}>
            <h1 className="display-title text-2xl sm:text-3xl" style={{ color: 'var(--pink-deep)' }}>
              {this.context.tr('Something went wrong')}
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {this.context.tr(this.state.errorMessage)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-seal w-full py-2.5 text-sm cursor-pointer"
            >
              {this.context.tr('Reload page')}
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
