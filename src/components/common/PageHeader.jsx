import { Link } from 'react-router-dom';
import { resolveCopy } from '@/utils/helpers/copy';

function PageHeader({ title, subtitle, actions = null, backTo = null, backLabel = 'common.back' }) {
  const titleText = resolveCopy(title);
  const subtitleText = subtitle ? resolveCopy(subtitle) : null;

  return (
    <header className="page-header">
      <div className="page-header__copy">
        {backTo ? (
          <Link to={backTo} className="page-header__back">
            <span className="tk-arrow" aria-hidden="true">‹</span>
            {resolveCopy(backLabel)}
          </Link>
        ) : null}
        <h1 className="page-header__title">{titleText}</h1>
        {subtitleText ? <p className="page-header__subtitle">{subtitleText}</p> : null}
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </header>
  );
}

export default PageHeader;
