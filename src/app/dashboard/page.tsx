import { currentUser } from "@clerk/nextjs/server";
import { CourseDashboard } from "@/components/course-dashboard";
import { requireCourseUser } from "@/lib/access";
import { readProgress } from "@/lib/progress";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const userId = await requireCourseUser();
  const [user, immersion, career] = await Promise.all([
    currentUser(),
    readProgress(userId, "immersion"),
    readProgress(userId, "career")
  ]);

  return (
    <CourseDashboard
      userName={user?.firstName || "Aluno"}
      initialProgress={{ immersion, career }}
    />
  );
}
