import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchAnnouncements } from '@/store/features/announcements/announcementsSlice';
import { ANNOUNCEMENT_COLUMNS, ANNOUNCEMENT_SEARCH_KEYS } from '@/pages/admin/announcementColumns';

function IbAnnouncementsPage() {
  return (
    <ResourceListPage
      titleKey="nav.announcements"
      subtitle="announcements.ibSubtitle"
      sliceKey="announcements"
      fetchAction={fetchAnnouncements}
      columns={ANNOUNCEMENT_COLUMNS}
      searchKeys={ANNOUNCEMENT_SEARCH_KEYS}
      emptyMessage="announcements.empty"
      hideMark
    />
  );
}

export default IbAnnouncementsPage;
