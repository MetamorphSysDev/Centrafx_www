import SupportDesk from '@/components/support/SupportDesk';
import { ROUTES } from '@/app/constants/app-constants';

/** Client support: your own requests, searchable, with the conversation beside the list. */
function SupportPage() {
  return (
    <SupportDesk
      listPath={ROUTES.SUPPORT}
      ticketPath={ROUTES.SUPPORT_TICKET}
      titleKey="support.title"
      subtitleKey="support.pageSubtitle"
    />
  );
}

export default SupportPage;
