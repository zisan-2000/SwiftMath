export type TeacherSection = "home" | "classes" | "tasks" | "insights" | "more";

export function getTeacherSection(pathname: string): TeacherSection | null {
  if (pathname === "/teacher") return "home";
  if (/^\/teacher\/(homework|exams)(\/|$)/.test(pathname)) return "tasks";
  if (/^\/teacher\/(ranking|reports)(\/|$)/.test(pathname)) return "insights";
  if (/^\/teacher\/(flash-anzan|activity|notifications)(\/|$)/.test(pathname)) return "more";
  if (/^\/teacher\/groups\/[^/]+\/(homework|exams)(\/|$)/.test(pathname)) return "tasks";
  if (/^\/teacher\/groups\/[^/]+\/(analytics|performance\/ranking)(\/|$)/.test(pathname)) return "insights";
  if (/^\/teacher\/(groups|students)(\/|$)/.test(pathname)) return "classes";
  return null;
}
