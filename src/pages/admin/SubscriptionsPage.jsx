import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchSubscriptions } from '@/store/features/subscriptions/subscriptionsSlice';

function SubscriptionsPage() {
  return (
    <ResourceListPage
      titleKey="nav.subscriptions"
      subtitle="subscriptions.subtitle"
      sliceKey="subscriptions"
      fetchAction={fetchSubscriptions}
      emptyMessage="subscriptions.empty"
      emptyDescription="subscriptions.emptyBody"
    />
  );
}

export default SubscriptionsPage;
