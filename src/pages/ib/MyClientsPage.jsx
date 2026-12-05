import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchIbClients } from '@/store/features/clients/clientsSlice';

function MyClientsPage() {
  return <ResourceListPage titleKey="nav.myClients" sliceKey="clients" fetchAction={fetchIbClients} />;
}

export default MyClientsPage;
