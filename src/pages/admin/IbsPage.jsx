import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchAdminIbs } from '@/store/features/adminIbs/adminIbsSlice';

function IbsPage() {
  return <ResourceListPage titleKey="nav.ibs" sliceKey="adminIbs" fetchAction={fetchAdminIbs} />;
}

export default IbsPage;
