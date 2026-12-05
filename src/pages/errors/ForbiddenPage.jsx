import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function ForbiddenPage() {
  return (
    <div className="page page--center">
      <PageHeader title="errors.forbidden.title" subtitle="errors.forbidden.body" />
      <Link to={ROUTES.MAIN}>
        <Button variant="primary">{resolveCopy('common.back')}</Button>
      </Link>
    </div>
  );
}

export default ForbiddenPage;