import AuthFrame from "../../../../components/staff/AuthFrame.jsx";
import SignInForm from "../../../../components/staff/SignInForm.jsx";
import { getDictionary } from "../../../i18n.js";

export default async function SignInPage({ params }) {
  const { locale } = await params;
  const dictionary = getDictionary(locale);
  return <AuthFrame locale={locale} dictionary={dictionary}><SignInForm locale={locale} messages={dictionary.auth} /></AuthFrame>;
}
