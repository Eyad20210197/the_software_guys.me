import ProjectCaseStudy from "../../../../../../components/projects/ProjectCaseStudy.jsx";
import { getDictionary } from "../../../../../i18n.js";

export default async function ProjectPreviewPage({ params }) {
  const { locale, projectId } = await params;
  const messages = getDictionary(locale).projects;
  return (
    <ProjectCaseStudy
      locale={locale}
      messages={messages}
      endpoint={`/staff/projects/${projectId}`}
      backHref={`/${locale}/staff#projects`}
      backLabel={messages.backToProjects}
      showInquiryCta={false}
    />
  );
}
