import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/constants/app-constants';
import BrandMark from '@/components/brand/BrandMark';
import { resolveCopy } from '@/utils/helpers/copy';

function ErrorScreen({ codeKey, titleKey, bodyKey }) {
  const navigate = useNavigate();
  return (
    <main className="tk-errorpage">
      <BrandMark className="tk-errorpage__brand" />
      <section className="tk-state">
        <p className="tk-state__code" aria-hidden="true">{resolveCopy(codeKey)}</p>
        <h1 className="tk-state__title">{resolveCopy(titleKey)}</h1>
        <p className="tk-state__body">{resolveCopy(bodyKey)}</p>
        <div className="tk-state__actions">
          <Link to={ROUTES.MAIN} className="tk-btn tk-btn--primary">
            {resolveCopy('errors.backToMain')}
          </Link>
          <button type="button" className="tk-btn tk-btn--outline" onClick={() => navigate(-1)}>
            {resolveCopy('tk.state.goBack')}
          </button>
        </div>
      </section>
    </main>
  );
}

export default ErrorScreen;
