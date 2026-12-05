import { resolveCopy } from '@/utils/helpers/copy';

function Loader({ fullPage = false, label = 'common.loading' }) {
  const text = resolveCopy(label);
  const rootClass = fullPage ? 'loader loader--full' : 'loader';

  return (
    <div className={rootClass} role="status" aria-live="polite">
      <span className="loader__spinner" aria-hidden="true" />
      <span className="loader__text">{text}</span>
    </div>
  );
}

export default Loader;