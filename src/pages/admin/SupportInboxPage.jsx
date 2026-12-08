import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchSupport } from '@/store/features/support/supportSlice';
import { SUPPORT_COLUMNS, SUPPORT_SEARCH_KEYS } from './supportColumns';

function SupportInboxPage() {
  return (
    <ResourceListPage
      titleKey="nav.supportInbox"
      subtitle="supportInbox.subtitle"
      sliceKey="support"
      fetchAction={fetchSupport}
      columns={SUPPORT_COLUMNS}
      searchKeys={SUPPORT_SEARCH_KEYS}
      emptyMessage="supportInbox.empty"
      hideMark
    />
  );
}

export default SupportInboxPage;
