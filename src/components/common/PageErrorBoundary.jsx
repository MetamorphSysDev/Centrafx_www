import { Component } from 'react';
import { resolveCopy } from '@/utils/helpers/copy';

/**
 * Keeps the shell (navigation, status) alive when a page fails to render, and offers a retry.
 * `resetKey` (the route) clears the error when the user navigates away.
 */
class PageErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  componentDidCatch(error, info) {
    // Surface in the console for support; no user data is sent anywhere.
    console.error('[tikker] page render failed', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="tk-state tk-state--error" role="alert">
        <span className="tk-state__ico" aria-hidden="true">!</span>
        <h1 className="tk-state__title">{resolveCopy('tk.state.crashTitle')}</h1>
        <p className="tk-state__body">{resolveCopy('tk.state.crashBody')}</p>
        <div className="tk-state__actions">
          <button type="button" className="tk-btn tk-btn--primary" onClick={() => this.setState({ error: null })}>
            {resolveCopy('tk.state.retry')}
          </button>
          <button type="button" className="tk-btn tk-btn--outline" onClick={() => window.location.reload()}>
            {resolveCopy('tk.state.reload')}
          </button>
        </div>
      </section>
    );
  }
}

export default PageErrorBoundary;
