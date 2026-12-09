import { useNavigate } from 'react-router-dom';
import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchSupport } from '@/store/features/support/supportSlice';
import { SUPPORT_COLUMNS, SUPPORT_SEARCH_KEYS } from './supportColumns';
import { ROUTES } from '@/app/constants/app-constants';

function SupportInboxPage() {
  const navigate = useNavigate();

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
      onRowClick={(row) => navigate(ROUTES.ADMIN_SUPPORT_TICKET.replace(':uuid', row.uuid || row.id))}
    />
  );
}

export default SupportInboxPage;
