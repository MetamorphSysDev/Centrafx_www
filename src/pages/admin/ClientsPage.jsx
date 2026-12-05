import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchClients } from '@/store/features/clients/clientsSlice';

function ClientsPage() {
  return (
    <ResourceListPage
      titleKey="nav.clients"
      subtitle="Platform client book."
      sliceKey="clients"
      fetchAction={fetchClients}
      secondaryAction={
        <button type="button" className="btn--ghost btn--sm">
          Reassign IB
        </button>
      }
    />
  );
}

export default ClientsPage;
