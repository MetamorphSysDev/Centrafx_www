import AnnouncementsManager from '@/components/admin/AnnouncementsManager';

/** An IB's announcements go only to their own clients (§04). */
function IbAnnouncementsPage() {
  return <AnnouncementsManager titleKey="nav.announcements" subtitle="announcements.ibManageSubtitle" />;
}

export default IbAnnouncementsPage;
