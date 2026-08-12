import "server-only";
import { getDatabase } from "@/lib/db";

export async function syncCourseUser(user: {
  userId: string;
  email: string;
  firstName: string;
  role: "admin" | "student";
}) {
  const sql = getDatabase();
  await sql`
    INSERT INTO users (id, email, first_name, role, updated_at)
    VALUES (${user.userId}, ${user.email}, ${user.firstName}, ${user.role}, NOW())
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      first_name = EXCLUDED.first_name,
      role = EXCLUDED.role,
      updated_at = NOW()
  `;
}
