import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';

function NotFoundPage() {
  return (
    <div className="page page--center">
      <PageHeader title="errors.notFound.title" subtitle="errors.notFound.body" />
      <Link to={ROUTES.MAIN}>
        <Button variant="primary">{resolveCopy('common.back')}</Button>
      </Link>
    </div>
  );
}

export default NotFoundPage;