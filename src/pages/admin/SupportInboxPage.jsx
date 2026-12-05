import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchSupport } from '@/store/features/support/supportSlice';

function SupportInboxPage() {
  return <ResourceListPage titleKey="nav.supportInbox" sliceKey="support" fetchAction={fetchSupport} />;
}

export default SupportInboxPage;
