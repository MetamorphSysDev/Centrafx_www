import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchBrokers } from '@/store/features/brokers/brokersSlice';

function BrokersPage() {
  return <ResourceListPage titleKey="nav.brokers" sliceKey="brokers" fetchAction={fetchBrokers} />;
}

export default BrokersPage;
