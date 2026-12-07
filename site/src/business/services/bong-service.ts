import type { BongRepository } from "../contracts/bong-repository.ts";
import type { Data } from "./service-context.ts";
import { fail } from "./service-context.ts";
import { studentsAction } from "./students-service.ts";
import { sessionsAction } from "./sessions-service.ts";
import { attendanceAction } from "./attendance-service.ts";
import { reportsAction } from "./reports-service.ts";
import { settingsAction } from "./settings-service.ts";

export async function executeAction(repository: BongRepository, user: string, action: string, data: Data): Promise<unknown> {
  if (!user) fail("Cần đăng nhập ChatGPT", 401);
  if (action.startsWith("settings.")) return settingsAction(repository, user, action, data);
  if (action.startsWith("students.")) return studentsAction(repository, user, action, data);
  if (action.startsWith("sessions.")) return sessionsAction(repository, user, action, data);
  if (action.startsWith("attendance.")) return attendanceAction(repository, user, action, data);
  if (action.startsWith("reports.") || action === "payments.create" || action === "backup.export") return reportsAction(repository, user, action, data);
  fail("Thao tác không được hỗ trợ", 404);
}
