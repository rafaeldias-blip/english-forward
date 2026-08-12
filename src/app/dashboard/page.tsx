import { CourseDashboard } from "@/components/course-dashboard";
import { requireCourseUser } from "@/lib/access";
import { readProgress } from "@/lib/progress";
import { lessonResources, readingBooks } from "@/lib/lesson-resources";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const identity = await requireCourseUser();
  const [immersion, career] = await Promise.all([
    readProgress(identity.userId, "immersion"),
    readProgress(identity.userId, "career")
  ]);
  const hour = Number(new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    hour12: false,
    timeZone: "America/Fortaleza"
  }).format(new Date()).replace(/\D/g, ""));
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

  return (
    <CourseDashboard
      userName={identity.firstName}
      greeting={greeting}
      isAdmin={identity.role === "admin"}
      initialProgress={{ immersion, career }}
      lessonResources={lessonResources}
      readingBooks={readingBooks}
    />
  );
}
