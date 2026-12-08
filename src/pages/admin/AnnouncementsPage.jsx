import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchAnnouncements } from '@/store/features/announcements/announcementsSlice';
import { ANNOUNCEMENT_COLUMNS, ANNOUNCEMENT_SEARCH_KEYS } from './announcementColumns';

function AnnouncementsPage() {
  return (
    <ResourceListPage
      titleKey="nav.announcements"
      subtitle="announcements.subtitle"
      sliceKey="announcements"
      fetchAction={fetchAnnouncements}
      columns={ANNOUNCEMENT_COLUMNS}
      searchKeys={ANNOUNCEMENT_SEARCH_KEYS}
      emptyMessage="announcements.empty"
      hideMark
    />
  );
}

export default AnnouncementsPage;
