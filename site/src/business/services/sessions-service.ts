import type { BongRepository, RepositoryWrite } from "../contracts/bong-repository.ts";
import { audit, dayBefore, fail, id, instant, int, now, optional, required, session, statementsForStudents, vnDay, type Data } from "./service-context.ts";
import { createPlannedInterval } from "../domain/session-time.ts";

async function materializeWeekly(repository: BongRepository, user: string, start: string, end: string) {
  if (Date.parse(end) - Date.parse(start) > 62 * 86_400_000) fail("Khoảng xem lịch tối đa 62 ngày");
  const first = dayBefore(vnDay(start)), last = vnDay(end);
  const rules = await repository.listWeeklyRulesInRange(user, last, first);
  const statements: RepositoryWrite[] = [];
  for (const rule of rules.results) {
    for (let stamp = Date.parse(`${first}T00:00:00Z`); stamp <= Date.parse(`${last}T00:00:00Z`); stamp += 86_400_000) {
      const date = new Date(stamp).toISOString().slice(0, 10);
      if (date < String(rule.start_date) || (rule.end_date && date > String(rule.end_date)) || new Date(stamp).getUTCDay() !== Number(rule.weekday)) continue;
      const interval = createPlannedInterval(date, String(rule.local_time), Number(rule.minutes));
      if (interval.startAt >= end || interval.endAt <= start) continue;
      const sessionId = id(), created = now();
      statements.push(repository.insertWeeklySession(sessionId, user, interval.startAt, interval.endAt, rule.minutes, rule.mode, rule.id, date, created, user, interval.startAt, rule.student_id));
      statements.push(repository.insertWeeklyAttendance(id(), user, rule.student_id, created, user, rule.id, date));
    }
  }
  if (statements.length) await repository.commit(statements);
}


export async function sessionsAction(repository: BongRepository, user: string, action: string, data: Data): Promise<unknown> {
if (action === "sessions.list") {
    const start = instant(required(data, "startAt", 40)), end = instant(required(data, "endAt", 40));
    if (start >= end) fail("Khoảng ngày không hợp lệ");
    await materializeWeekly(repository, user, start, end);
    const rows = await repository.listSessionsInRange(user, end, start);
    const byId = new Map<string, { id: string, startAt: string, minutes: number, mode: unknown, location: unknown, meetingUrl: unknown, notes: unknown, studentIds: string[], statuses: unknown[] }>();
    for (const row of rows.results) {
      const key = String(row.id);
      if (!byId.has(key)) byId.set(key, { id: key, startAt: String(row.planned_start_at), minutes: Number(row.planned_minutes), mode: row.mode, location: row.location, meetingUrl: row.meeting_url, notes: row.notes, studentIds: [], statuses: [] });
      byId.get(key)!.studentIds.push(String(row.student_id)); byId.get(key)!.statuses.push(row.status);
    }
    return [...byId.values()];
  }
if (action === "sessions.create" || action === "sessions.update") {
    const start = instant(required(data, "startAt", 40)), minutes = int(data, "minutes", 1, 1440);
    const mode = required(data, "mode", 20); if (mode !== "online" && mode !== "in_person") fail("Hình thức học không hợp lệ");
    const location = optional(data, "location", 500), meetingUrl = optional(data, "meetingUrl", 1000), notes = optional(data, "notes");
    const studentIds = data.studentIds; if (!Array.isArray(studentIds) || !studentIds.every((value) => typeof value === "string")) fail("Danh sách học sinh không hợp lệ");
    await statementsForStudents(repository, user, studentIds as string[]);
    const end = new Date(Date.parse(start) + minutes * 60_000).toISOString();
    const sessionId = action === "sessions.create" ? id() : required(data, "id", 100);
    if (action === "sessions.update") {
      await session(repository, user, sessionId);
      const finalized = await repository.findFinalizedAttendance(user, sessionId);
      if (finalized) fail("Lịch đã chốt, không thể sửa");
    }
    const created = now();
    const statements = action === "sessions.create" ? [
      repository.insertSession(sessionId, user, start, end, minutes, mode, location, meetingUrl, notes, created),
    ] : [
      repository.updateSession(start, end, minutes, mode, location, meetingUrl, notes, sessionId, user),
      repository.deleteScheduledAttendance(sessionId, user),
    ];
    for (const studentId of studentIds as string[]) statements.push(repository.insertAttendance(id(), user, sessionId, studentId, "scheduled", 0, created));
    statements.push(audit(repository, user, "sessions", sessionId, action === "sessions.create" ? "create" : "update", { start, end, minutes, mode, studentIds, location, meetingUrl, notes }));
    await repository.commit(statements);
    return null;
  }
if (action === "sessions.softDelete") {
    const sessionId = required(data, "id", 100); await session(repository, user, sessionId);
    const finalized = await repository.findFinalizedAttendance(user, sessionId);
    if (finalized) fail("Lịch đã chốt, không thể xóa");
    await repository.commit([
      repository.softDeleteSession(now(), sessionId, user),
      audit(repository, user, "sessions", sessionId, "soft_delete", {}),
    ]);
    return null;
  }
  fail("Thao tác không được hỗ trợ", 404);
}
