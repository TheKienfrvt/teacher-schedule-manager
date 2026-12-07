import type { StudentsGateway } from "../../business/contracts/students-gateway.ts";
import type { SessionsGateway } from "../../business/contracts/sessions-gateway.ts";
import type { AttendanceGateway } from "../../business/contracts/attendance-gateway.ts";
import type { ReportsGateway } from "../../business/contracts/reports-gateway.ts";
import type { SettingsGateway } from "../../business/contracts/settings-gateway.ts";
import { createSiteApi, type SiteApiOptions } from "./site-api.ts";

export function createSiteGateways(userId: string, options?: SiteApiOptions) {
  const api = createSiteApi(userId, options);
  const { call } = api;
  const settings: SettingsGateway = {
    get: () => call("settings.get"),
    update: (draft) => call("settings.update", draft),
  };

  const students: StudentsGateway = {
    list: () => call("students.list"),
    create: (draft) => call("students.create", draft),
    update: (id, details) => call("students.update", { id, ...details }),
    addRate: (id, effectiveFrom, rateVndPerHour) => call("students.addRate", { id, effectiveFrom, rateVndPerHour }),
    addWeeklyRule: (draft) => call("students.addWeeklyRule", draft),
    addWeeklyRules: (draft) => call("students.addWeeklyRules", draft),
    stopWeeklyRule: (ruleId, stopFrom) => call("students.stopWeeklyRule", { ruleId, stopFrom }),
    stopWeeklyRules: (studentId, stopFrom) => call("students.stopWeeklyRules", { studentId, stopFrom }),
  };

  const sessions: SessionsGateway = {
    list: (window) => call("sessions.list", window),
    create: (draft) => call("sessions.create", draft),
    update: (id, draft) => call("sessions.update", { id, ...draft }),
    softDelete: (id) => call("sessions.softDelete", { id }),
  };

  const attendance: AttendanceGateway = {
    listForSession: (sessionId) => call("attendance.listForSession", { sessionId }),
    listMissed: () => call("attendance.listMissed"),
    finalize: (draft) => call("attendance.finalize", draft),
    revise: (draft) => call("attendance.revise", draft),
    clear: (sessionStudentId) => call("attendance.clear", { sessionStudentId }),
    addAdjustment: (studentId, sessionStudentId, amountVnd, reason) => call("attendance.addAdjustment", { studentId, sessionStudentId, amountVnd, reason }),
    summary: (selectedDate, studentId) => call("attendance.summary", { selectedDate, studentId: studentId || null }),
  };

  const reports: ReportsGateway = {
    monthly: (period) => call("reports.monthly", { period }),
    addPayment: (draft) => call("payments.create", draft),
  };
  return { userId, students, sessions, attendance, reports, settings, api, dispose: api.dispose };
}
