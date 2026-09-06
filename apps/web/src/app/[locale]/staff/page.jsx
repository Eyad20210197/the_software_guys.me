import DashboardShell from "../../../components/staff/DashboardShell.jsx";
import { getDictionary } from "../../i18n.js";

export default async function StaffPage({ params }) {
  const { locale } = await params;
  return <DashboardShell locale={locale} dictionary={getDictionary(locale)} />;
}
