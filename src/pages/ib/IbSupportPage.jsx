import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchSupport } from '@/store/features/support/supportSlice';

function IbSupportPage() {
  return <ResourceListPage titleKey="nav.support" sliceKey="support" fetchAction={fetchSupport} />;
}

export default IbSupportPage;
