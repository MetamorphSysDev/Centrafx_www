import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchAnnouncements } from '@/store/features/announcements/announcementsSlice';

function IbAnnouncementsPage() {
  return <ResourceListPage titleKey="nav.announcements" sliceKey="announcements" fetchAction={fetchAnnouncements} />;
}

export default IbAnnouncementsPage;
