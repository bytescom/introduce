import ProjectStudio from "@/features/project-studio/ProjectStudio";

export const metadata = { title: "Project" };

export default async function Page({ params }) {
  const { id } = await params;
  return <ProjectStudio id={id} />;
}
