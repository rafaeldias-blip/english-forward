import { CourseDashboard } from "@/components/course-dashboard";
import { requireCourseUser } from "@/lib/access";
import { readProgress } from "@/lib/progress";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const identity = await requireCourseUser();
  const [immersion, career] = await Promise.all([
    readProgress(identity.userId, "immersion"),
    readProgress(identity.userId, "career")
  ]);

  return (
    <CourseDashboard
      userName={identity.firstName}
      isAdmin={identity.role === "admin"}
      initialProgress={{ immersion, career }}
    />
  );
}
