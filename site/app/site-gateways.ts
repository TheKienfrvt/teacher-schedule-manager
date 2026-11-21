import type { StudentsGateway } from "../legacy/features/students/students-gateway";
import type { SessionsGateway } from "../legacy/features/sessions/sessions-gateway";
import type { AttendanceGateway } from "../legacy/features/attendance/attendance-gateway";
import type { ReportsGateway } from "../legacy/features/reports/reports-gateway";

async function call<T>(action: string, data: unknown = {}): Promise<T> {
  const response = await fetch("/api/bong", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, data }), cache: "no-store",
  });
  const result = await response.json() as { data?: T, error?: string };
  if (!response.ok) throw new Error(result.error ?? "Không thể tải dữ liệu. Vui lòng thử lại.");
  return result.data as T;
}

export const siteStudents: StudentsGateway = {
  list: () => call("students.list"),
  create: (draft) => call("students.create", draft),
  update: (id, details) => call("students.update", { id, ...details }),
  addRate: (id, effectiveFrom, rateVndPerHour) => call("students.addRate", { id, effectiveFrom, rateVndPerHour }),
  addWeeklyRule: (draft) => call("students.addWeeklyRule", draft),
  addWeeklyRules: (draft) => call("students.addWeeklyRules", draft),
  stopWeeklyRule: (ruleId, stopFrom) => call("students.stopWeeklyRule", { ruleId, stopFrom }),
  stopWeeklyRules: (studentId, stopFrom) => call("students.stopWeeklyRules", { studentId, stopFrom }),
};

export const siteSessions: SessionsGateway = {
  list: (window) => call("sessions.list", window),
  create: (draft) => call("sessions.create", draft),
  update: (id, draft) => call("sessions.update", { id, ...draft }),
  softDelete: (id) => call("sessions.softDelete", { id }),
};

export const siteAttendance: AttendanceGateway = {
  listForSession: (sessionId) => call("attendance.listForSession", { sessionId }),
  listMissed: () => call("attendance.listMissed"),
  finalize: (draft) => call("attendance.finalize", draft),
  revise: (draft) => call("attendance.revise", draft),
  clear: (sessionStudentId) => call("attendance.clear", { sessionStudentId }),
  addAdjustment: (studentId, sessionStudentId, amountVnd, reason) => call("attendance.addAdjustment", { studentId, sessionStudentId, amountVnd, reason }),
  summary: (selectedDate, studentId) => call("attendance.summary", { selectedDate, studentId: studentId || null }),
};

export const siteReports: ReportsGateway = {
  monthly: (period) => call("reports.monthly", { period }),
  addPayment: (draft) => call("payments.create", draft),
  exportBackup: () => call("backup.export"),
};
