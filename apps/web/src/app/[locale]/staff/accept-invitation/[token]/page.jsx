import AuthFrame from "../../../../../components/staff/AuthFrame.jsx";
import AcceptInvitationForm from "../../../../../components/staff/AcceptInvitationForm.jsx";
import { getDictionary } from "../../../../i18n.js";

export default async function AcceptInvitationPage({ params }) {
  const { locale, token } = await params;
  const dictionary = getDictionary(locale);
  return <AuthFrame locale={locale} dictionary={dictionary}><AcceptInvitationForm locale={locale} messages={dictionary.auth} token={token} /></AuthFrame>;
}
