import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchInvitations } from '@/store/features/invitations/invitationsSlice';

function IbInvitationsPage() {
  return <ResourceListPage titleKey="nav.invitations" sliceKey="invitations" fetchAction={fetchInvitations} />;
}

export default IbInvitationsPage;
