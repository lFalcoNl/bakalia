// frontend/src/components/ErrorBoundary.jsx
// If a page crashes while rendering, show a short message with a reload
// button instead of a blank white screen. Resets when the route changes.
import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('Page crashed:', error, info?.componentStack)
  }

  componentDidUpdate(prev) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) {
      this.setState({ failed: false })
    }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex flex-col items-center text-center py-20 px-6">
        <p className="text-title3 text-label">Сторінку не вдалося відкрити</p>
        <p className="mt-1.5 text-subhead text-label-secondary">Оновіть сторінку. Якщо помилка повториться, напишіть нам.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 h-11 px-5 rounded-full bg-tint text-white text-subhead font-semibold hover:bg-tint-pressed transition-colors"
        >
          Оновити сторінку
        </button>
      </div>
    )
  }
}
