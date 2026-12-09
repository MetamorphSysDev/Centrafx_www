import { Link } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchSupport } from '@/store/features/support/supportSlice';
import { ROUTES } from '@/app/constants/app-constants';
import { resolveCopy } from '@/utils/helpers/copy';
import { SUPPORT_COLUMNS, SUPPORT_SEARCH_KEYS } from '@/pages/admin/supportColumns';

function IbSupportPage() {
  return (
    <ResourceListPage
      titleKey="nav.support"
      subtitle="ibSupport.subtitle"
      sliceKey="support"
      fetchAction={fetchSupport}
      columns={SUPPORT_COLUMNS}
      searchKeys={SUPPORT_SEARCH_KEYS}
      emptyMessage="ibSupport.empty"
      emptyDescription="ibSupport.emptyBody"
      emptyAction={
        <Link to={ROUTES.SUPPORT} className="btn btn-primary btn-sm">
          {resolveCopy('ibSupport.newRequest')}
        </Link>
      }
      hideMark
    />
  );
}

export default IbSupportPage;
