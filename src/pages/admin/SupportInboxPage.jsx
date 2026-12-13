import SupportDesk from '@/components/support/SupportDesk';
import { ROUTES } from '@/app/constants/app-constants';

/** Staff inbox: every ticket, with "Needs reply" first in line. */
function SupportInboxPage() {
  return (
    <SupportDesk
      staff
      listPath={ROUTES.ADMIN_SUPPORT}
      ticketPath={ROUTES.ADMIN_SUPPORT_TICKET}
      titleKey="nav.supportInbox"
      subtitleKey="supportInbox.subtitle"
    />
  );
}

export default SupportInboxPage;
