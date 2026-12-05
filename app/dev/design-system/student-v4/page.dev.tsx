import { notFound } from "next/navigation";

export const metadata = {
  title: "Student V4 Design Workbench",
  robots: { index: false, follow: false },
};

export default async function StudentV4Workbench() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { Workbench } = await import("@/components/student/v4/showcase/workbench");
  return <Workbench />;
}
