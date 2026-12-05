import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchSubscriptions } from '@/store/features/subscriptions/subscriptionsSlice';

function SubscriptionsPage() {
  return <ResourceListPage titleKey="nav.subscriptions" sliceKey="subscriptions" fetchAction={fetchSubscriptions} />;
}

export default SubscriptionsPage;
