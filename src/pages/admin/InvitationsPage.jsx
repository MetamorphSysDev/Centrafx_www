import ResourceListPage from '@/components/pages/ResourceListPage';
import { fetchInvitations } from '@/store/features/invitations/invitationsSlice';
import { INVITATION_COLUMNS } from './invitationColumns';

function InvitationsPage() {
  return (
    <ResourceListPage
      titleKey="nav.invitations"
      subtitle="invitations.subtitle"
      sliceKey="invitations"
      fetchAction={fetchInvitations}
      columns={INVITATION_COLUMNS}
      searchKeys={['email', 'invite_role', 'status']}
      emptyMessage="invitations.empty"
      emptyDescription="invitations.emptyBody"
    />
  );
}

export default InvitationsPage;
