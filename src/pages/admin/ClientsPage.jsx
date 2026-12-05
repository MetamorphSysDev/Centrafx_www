import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchClients } from '@/store/features/clients/clientsSlice';

function ClientsPage() {
  return <ResourceListPage titleKey="nav.clients" sliceKey="clients" fetchAction={fetchClients} />;
}

export default ClientsPage;
