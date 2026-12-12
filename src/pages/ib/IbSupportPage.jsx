import SupportDesk from '@/components/support/SupportDesk';
import { ROUTES } from '@/app/constants/app-constants';

/** IB support: the IB's own requests to the tikker team. */
function IbSupportPage() {
  return (
    <SupportDesk
      listPath={ROUTES.IB_SUPPORT}
      ticketPath={ROUTES.IB_SUPPORT_TICKET}
      titleKey="nav.ibSupport"
      subtitleKey="ibSupport.subtitle"
    />
  );
}

export default IbSupportPage;
