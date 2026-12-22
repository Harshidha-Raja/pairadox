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
        <div className="min-h-svh flex items-center justify-center p-6 bg-softwhite dark:bg-navy text-slate-900 dark:text-slate-100">
          <div className="max-w-md w-full rounded-3xl p-6 bg-white dark:bg-navy-soft border border-sunset/30 shadow-xl space-y-4">
            <h1 className="font-display text-2xl font-extrabold text-sunset">
              {this.context.tr('Something went wrong')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {this.context.tr(this.state.errorMessage)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-xl text-sm font-bold btn-fire cursor-pointer"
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
