import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function SupportBubble() {
  const { pathname } = useLocation();
  if (pathname.startsWith(ROUTES.SUPPORT)) return null;

  return (
    <div className="support-bubble">
      <Link to={ROUTES.SUPPORT} className="support-bubble__trigger">
        {resolveCopy('support.bubble')}
      </Link>
    </div>
  );
}

export default SupportBubble;
