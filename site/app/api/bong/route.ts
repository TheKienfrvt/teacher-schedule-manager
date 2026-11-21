import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { summarizeTuition, type TuitionLine } from "../../../legacy/domain/tuition-summary";
import { buildMonthlySnapshot, type ReportLine, type ReportAdjustment, type ReportPayment } from "../../../legacy/domain/monthly-snapshot";
import { createPlannedInterval } from "../../../legacy/features/sessions/session-time";

export const dynamic = "force-dynamic";

type Db = D1Database;
type Data = Record<string, unknown>;
type Row = Record<string, unknown>;
class InputError extends Error { constructor(message: string, readonly status = 400) { super(message); } }
function fail(message: string, status = 400): never { throw new InputError(message, status); }
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const record = (value: unknown): Data => value && typeof value === "object" && !Array.isArray(value) ? value as Data : fail("Dữ liệu không hợp lệ");
const str = (data: Data, key: string, max = 2000): string => typeof data[key] === "string" && (data[key] as string).trim().length <= max ? (data[key] as string).trim() : fail(`${key} không hợp lệ`);
const required = (data: Data, key: string, max = 2000): string => str(data, key, max) || fail(`${key} không được để trống`);
const optional = (data: Data, key: string, max = 2000): string | null => data[key] == null ? null : str(data, key, max) || null;
const int = (data: Data, key: string, min: number, max = Number.MAX_SAFE_INTEGER): number => Number.isSafeInteger(data[key]) && Number(data[key]) >= min && Number(data[key]) <= max ? Number(data[key]) : fail(`${key} không hợp lệ`);
const nullableInt = (data: Data, key: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null => data[key] == null ? null : int(data, key, min, max);
const instant = (value: string): string => { const date = new Date(value); return Number.isNaN(date.getTime()) ? fail("Ngày giờ không hợp lệ") : date.toISOString(); };
const vnDay = (iso: string): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
const period = (iso: string): string => `${vnDay(iso).slice(0, 7)}-01`;
const validDay = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value;
};
const dayBefore = (value: string): string => new Date(Date.parse(`${value}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const charge = (rate: number, minutes: number): number => { const result = (BigInt(rate) * BigInt(minutes) + 30n) / 60n; return result <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(result) : fail("Số tiền vượt giới hạn an toàn"); };
const audit = (db: Db, user: string, type: string, entityId: string, action: string, detail: unknown) => db.prepare("INSERT INTO audit_events(id,user_id,entity_type,entity_id,action,detail_json,created_at) VALUES(?,?,?,?,?,?,?)").bind(id(), user, type, entityId, action, JSON.stringify(detail), now());
function requiredRow<T>(row: T | null, message: string): T { if (row === null) throw new InputError(message, 404); return row; }
const student = async (db: Db, user: string, studentId: string) => requiredRow(await db.prepare("SELECT * FROM students WHERE id=? AND user_id=? AND archived_at IS NULL").bind(studentId, user).first<Row>(), "Không tìm thấy học sinh");
const session = async (db: Db, user: string, sessionId: string) => requiredRow(await db.prepare("SELECT * FROM sessions WHERE id=? AND user_id=? AND deleted_at IS NULL").bind(sessionId, user).first<Row>(), "Không tìm thấy lịch");
const attendance = async (db: Db, user: string, rowId: string) => requiredRow(await db.prepare("SELECT * FROM session_students WHERE id=? AND user_id=?").bind(rowId, user).first<Row>(), "Không tìm thấy dòng học");
const statementsForStudents = async (db: Db, user: string, studentIds: string[]) => {
  if (studentIds.length === 0 || new Set(studentIds).size !== studentIds.length) fail("Chọn ít nhất một học sinh, không trùng lặp");
  for (const studentId of studentIds) await student(db, user, studentId);
};

async function materializeWeekly(db: Db, user: string, start: string, end: string) {
  if (Date.parse(end) - Date.parse(start) > 62 * 86_400_000) fail("Khoảng xem lịch tối đa 62 ngày");
  const first = dayBefore(vnDay(start)), last = vnDay(end);
  const rules = await db.prepare("SELECT r.* FROM weekly_rules r JOIN students s ON s.id=r.student_id AND s.user_id=r.user_id WHERE r.user_id=? AND s.archived_at IS NULL AND r.start_date<=? AND (r.end_date IS NULL OR r.end_date>=?)").bind(user, last, first).all<Row>();
  const statements: D1PreparedStatement[] = [];
  for (const rule of rules.results) {
    for (let stamp = Date.parse(`${first}T00:00:00Z`); stamp <= Date.parse(`${last}T00:00:00Z`); stamp += 86_400_000) {
      const date = new Date(stamp).toISOString().slice(0, 10);
      if (date < String(rule.start_date) || (rule.end_date && date > String(rule.end_date)) || new Date(stamp).getUTCDay() !== Number(rule.weekday)) continue;
      const interval = createPlannedInterval(date, String(rule.local_time), Number(rule.minutes));
      if (interval.startAt >= end || interval.endAt <= start) continue;
      const sessionId = id(), created = now();
      statements.push(db.prepare("INSERT OR IGNORE INTO sessions(id,user_id,planned_start_at,planned_end_at,planned_minutes,mode,weekly_rule_id,recurrence_date,created_at) SELECT ?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM sessions s JOIN session_students a ON a.session_id=s.id AND a.user_id=s.user_id WHERE s.user_id=? AND s.deleted_at IS NULL AND s.planned_start_at=? AND a.student_id=?)").bind(sessionId, user, interval.startAt, interval.endAt, rule.minutes, rule.mode, rule.id, date, created, user, interval.startAt, rule.student_id));
      statements.push(db.prepare("INSERT OR IGNORE INTO session_students(id,user_id,session_id,student_id,status,charge_vnd,created_at) SELECT ?,?,s.id,?,'scheduled',0,? FROM sessions s WHERE s.user_id=? AND s.weekly_rule_id=? AND s.recurrence_date=? AND s.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM session_students a WHERE a.session_id=s.id)").bind(id(), user, rule.student_id, created, user, rule.id, date));
    }
  }
  if (statements.length) await db.batch(statements);
}

async function execute(db: Db, user: string, action: string, data: Data): Promise<unknown> {
  if (action === "students.list") {
    const rows = await db.prepare("SELECT id,name,contact,notes FROM students WHERE user_id=? AND archived_at IS NULL ORDER BY name").bind(user).all<Row>();
    const prices = await db.prepare("SELECT id,student_id,effective_from,rate_vnd_per_hour FROM rate_history WHERE user_id=? ORDER BY effective_from DESC").bind(user).all<Row>();
    const rules = await db.prepare("SELECT id,student_id,weekday,local_time,minutes,mode,start_date,end_date FROM weekly_rules WHERE user_id=? ORDER BY weekday,local_time").bind(user).all<Row>();
    return rows.results.map((item) => ({ id: item.id, name: item.name, contact: item.contact, notes: item.notes,
      rates: prices.results.filter((price) => price.student_id === item.id).map((price) => ({ id: price.id, effectiveFrom: price.effective_from, rateVndPerHour: price.rate_vnd_per_hour })),
      weeklyRules: rules.results.filter((rule) => rule.student_id === item.id).map((rule) => ({ id: rule.id, studentId: rule.student_id, weekday: rule.weekday, time: rule.local_time, minutes: rule.minutes, mode: rule.mode, startDate: rule.start_date, endDate: rule.end_date })) }));
  }
  if (action === "students.create") {
    const name = required(data, "name", 120), contact = optional(data, "contact", 500), notes = optional(data, "notes");
    const effectiveFrom = required(data, "effectiveFrom", 10), rate = int(data, "rateVndPerHour", 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) fail("Ngày hiệu lực không hợp lệ");
    const studentId = id(), rateId = id(), created = now();
    await db.batch([
      db.prepare("INSERT INTO students(id,user_id,name,contact,notes,created_at) VALUES(?,?,?,?,?,?)").bind(studentId, user, name, contact, notes, created),
      db.prepare("INSERT INTO rate_history(id,user_id,student_id,effective_from,rate_vnd_per_hour,created_at) VALUES(?,?,?,?,?,?)").bind(rateId, user, studentId, effectiveFrom, rate, created),
      audit(db, user, "students", studentId, "create", { name, effectiveFrom, rate }),
    ]);
    return null;
  }
  if (action === "students.update") {
    const studentId = required(data, "id", 100); await student(db, user, studentId);
    const name = required(data, "name", 120), contact = optional(data, "contact", 500), notes = optional(data, "notes");
    await db.batch([
      db.prepare("UPDATE students SET name=?,contact=?,notes=? WHERE id=? AND user_id=?").bind(name, contact, notes, studentId, user),
      audit(db, user, "students", studentId, "update", { name, contact, notes }),
    ]);
    return null;
  }
  if (action === "students.addRate") {
    const studentId = required(data, "id", 100); await student(db, user, studentId);
    const effectiveFrom = required(data, "effectiveFrom", 10), rate = int(data, "rateVndPerHour", 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) fail("Ngày hiệu lực không hợp lệ");
    const previous = await db.prepare("SELECT id FROM rate_history WHERE user_id=? AND student_id=? AND effective_from=?").bind(user, studentId, effectiveFrom).first();
    if (previous) fail("Ngày hiệu lực này đã có đơn giá");
    const rateId = id();
    await db.batch([
      db.prepare("INSERT INTO rate_history(id,user_id,student_id,effective_from,rate_vnd_per_hour,created_at) VALUES(?,?,?,?,?,?)").bind(rateId, user, studentId, effectiveFrom, rate, now()),
      audit(db, user, "rate_history", rateId, "create", { studentId, effectiveFrom, rate }),
    ]);
    return null;
  }
  if (action === "students.addWeeklyRule" || action === "students.addWeeklyRules") {
    const studentId = required(data, "studentId", 100); await student(db, user, studentId);
    const weekdays = action === "students.addWeeklyRule" ? [int(data, "weekday", 0, 6)] : data.weekdays;
    if (!Array.isArray(weekdays) || weekdays.length === 0 || weekdays.length > 7 || weekdays.some((value) => !Number.isInteger(value) || value < 0 || value > 6) || new Set(weekdays).size !== weekdays.length) fail("Chọn các thứ trong tuần không trùng nhau");
    const time = required(data, "time", 5), minutes = int(data, "minutes", 1, 1440);
    const mode = required(data, "mode", 20), startDate = required(data, "startDate", 10);
    if (!validDay(startDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !["in_person", "online"].includes(mode)) fail("Lịch cố định không hợp lệ");
    try { createPlannedInterval(startDate, time, minutes); } catch { fail("Ngày hoặc giờ không hợp lệ"); }
    const statements: D1PreparedStatement[] = [];
    for (const weekday of weekdays as number[]) {
      const existing = await db.prepare("SELECT id FROM weekly_rules WHERE user_id=? AND student_id=? AND weekday=? AND local_time=? AND start_date=?").bind(user, studentId, weekday, time, startDate).first();
      if (existing) fail("Lịch cố định này đã tồn tại");
      const ruleId = id();
      statements.push(db.prepare("INSERT INTO weekly_rules(id,user_id,student_id,weekday,local_time,minutes,mode,start_date,created_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(ruleId, user, studentId, weekday, time, minutes, mode, startDate, now()));
      statements.push(audit(db, user, "weekly_rules", ruleId, "create", { studentId, weekday, time, minutes, mode, startDate }));
    }
    await db.batch(statements);
    return null;
  }
  if (action === "students.stopWeeklyRule" || action === "students.stopWeeklyRules") {
    const stopFrom = required(data, "stopFrom", 10);
    if (!validDay(stopFrom)) fail("Ngày ngừng không hợp lệ");
    const rules = action === "students.stopWeeklyRule" ?
      [requiredRow(await db.prepare("SELECT * FROM weekly_rules WHERE id=? AND user_id=?").bind(required(data, "ruleId", 100), user).first<Row>(), "Không tìm thấy lịch cố định")] :
      (await db.prepare("SELECT * FROM weekly_rules WHERE student_id=? AND user_id=?").bind(required(data, "studentId", 100), user).all<Row>()).results;
    const ending = dayBefore(stopFrom), statements: D1PreparedStatement[] = [];
    for (const rule of rules) {
      if (rule.end_date && String(rule.end_date) < ending) continue;
      statements.push(db.prepare("UPDATE weekly_rules SET end_date=? WHERE id=? AND user_id=?").bind(ending, rule.id, user));
      statements.push(db.prepare("UPDATE sessions SET deleted_at=? WHERE user_id=? AND weekly_rule_id=? AND recurrence_date>=? AND deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM session_students a WHERE a.session_id=sessions.id AND a.status<>'scheduled')").bind(now(), user, rule.id, stopFrom));
      statements.push(audit(db, user, "weekly_rules", String(rule.id), "stop", { stopFrom, previousEndDate: rule.end_date }));
    }
    if (statements.length) await db.batch(statements);
    return null;
  }
  if (action === "sessions.list") {
    const start = instant(required(data, "startAt", 40)), end = instant(required(data, "endAt", 40));
    if (start >= end) fail("Khoảng ngày không hợp lệ");
    await materializeWeekly(db, user, start, end);
    const rows = await db.prepare("SELECT s.id,s.planned_start_at,s.planned_minutes,s.mode,s.location,s.meeting_url,s.notes,a.student_id,a.status FROM sessions s JOIN session_students a ON a.session_id=s.id AND a.user_id=s.user_id WHERE s.user_id=? AND s.deleted_at IS NULL AND s.planned_start_at<? AND s.planned_end_at>? ORDER BY s.planned_start_at,a.created_at").bind(user, end, start).all<Row>();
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
    await statementsForStudents(db, user, studentIds as string[]);
    const end = new Date(Date.parse(start) + minutes * 60_000).toISOString();
    const sessionId = action === "sessions.create" ? id() : required(data, "id", 100);
    if (action === "sessions.update") {
      await session(db, user, sessionId);
      const finalized = await db.prepare("SELECT id FROM session_students WHERE user_id=? AND session_id=? AND status<>'scheduled' LIMIT 1").bind(user, sessionId).first();
      if (finalized) fail("Lịch đã chốt, không thể sửa");
    }
    const created = now();
    const statements = action === "sessions.create" ? [
      db.prepare("INSERT INTO sessions(id,user_id,planned_start_at,planned_end_at,planned_minutes,mode,location,meeting_url,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(sessionId, user, start, end, minutes, mode, location, meetingUrl, notes, created),
    ] : [
      db.prepare("UPDATE sessions SET planned_start_at=?,planned_end_at=?,planned_minutes=?,mode=?,location=?,meeting_url=?,notes=? WHERE id=? AND user_id=? AND deleted_at IS NULL").bind(start, end, minutes, mode, location, meetingUrl, notes, sessionId, user),
      db.prepare("DELETE FROM session_students WHERE session_id=? AND user_id=? AND status='scheduled'").bind(sessionId, user),
    ];
    for (const studentId of studentIds as string[]) statements.push(db.prepare("INSERT INTO session_students(id,user_id,session_id,student_id,status,charge_vnd,created_at) VALUES(?,?,?,?,?,?,?)").bind(id(), user, sessionId, studentId, "scheduled", 0, created));
    statements.push(audit(db, user, "sessions", sessionId, action === "sessions.create" ? "create" : "update", { start, end, minutes, mode, studentIds, location, meetingUrl, notes }));
    await db.batch(statements);
    return null;
  }
  if (action === "sessions.softDelete") {
    const sessionId = required(data, "id", 100); await session(db, user, sessionId);
    const finalized = await db.prepare("SELECT id FROM session_students WHERE user_id=? AND session_id=? AND status<>'scheduled' LIMIT 1").bind(user, sessionId).first();
    if (finalized) fail("Lịch đã chốt, không thể xóa");
    await db.batch([
      db.prepare("UPDATE sessions SET deleted_at=? WHERE id=? AND user_id=? AND deleted_at IS NULL").bind(now(), sessionId, user),
      audit(db, user, "sessions", sessionId, "soft_delete", {}),
    ]);
    return null;
  }
  if (action === "attendance.listForSession") {
    const sessionId = required(data, "sessionId", 100); await session(db, user, sessionId);
    const rows = await db.prepare("SELECT * FROM session_students WHERE session_id=? AND user_id=? ORDER BY created_at").bind(sessionId, user).all<Row>();
    const adjustments = await db.prepare("SELECT * FROM fee_adjustments WHERE user_id=? AND session_student_id IN (SELECT id FROM session_students WHERE user_id=? AND session_id=?) ORDER BY created_at").bind(user, user, sessionId).all<Row>();
    return rows.results.map((row) => ({ id: row.id, studentId: row.student_id, status: row.status, actualStartAt: row.actual_start_at, actualMinutes: row.actual_minutes,
      rateSnapshotVndPerHour: row.rate_snapshot_vnd_per_hour, chargeVnd: row.charge_vnd, makeupForId: row.makeup_for_id,
      adjustments: adjustments.results.filter((item) => item.session_student_id === row.id).map((item) => ({ id: item.id, amountVnd: item.amount_vnd, reason: item.reason, createdAt: item.created_at, kind: item.kind })) }));
  }
  if (action === "attendance.listMissed") {
    const rows = await db.prepare("SELECT a.id,a.student_id,s.planned_start_at FROM session_students a JOIN sessions s ON s.id=a.session_id WHERE a.user_id=? AND s.user_id=? AND a.status IN ('absent','cancelled') AND NOT EXISTS (SELECT 1 FROM session_students m WHERE m.user_id=? AND m.makeup_for_id=a.id) ORDER BY s.planned_start_at DESC").bind(user, user, user).all<Row>();
    return rows.results.map((row) => ({ id: row.id, studentId: row.student_id, plannedStartAt: row.planned_start_at }));
  }
  if (action === "attendance.summary") {
    const selectedDate = required(data, "selectedDate", 10);
    const studentId = optional(data, "studentId", 100) ?? "";
    if (studentId) await student(db, user, studentId);
    const rows = await db.prepare("SELECT a.student_id,a.status,a.actual_start_at,a.actual_minutes,a.charge_vnd,COALESCE((SELECT SUM(f.amount_vnd) FROM fee_adjustments f WHERE f.user_id=a.user_id AND f.session_student_id=a.id AND f.kind='manual'),0) adjustment_vnd FROM session_students a JOIN sessions s ON s.id=a.session_id AND s.user_id=a.user_id WHERE a.user_id=? AND s.deleted_at IS NULL AND a.status='completed'").bind(user).all<Row>();
    const lines: TuitionLine[] = rows.results.map((row) => ({ studentId: String(row.student_id), status: String(row.status), startAt: String(row.actual_start_at), minutes: Number(row.actual_minutes), chargeVnd: Number(row.charge_vnd), adjustmentVnd: Number(row.adjustment_vnd) }));
    return summarizeTuition(lines, selectedDate, studentId);
  }
  if (action === "reports.monthly") {
    const month = required(data, "period", 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) fail("Kỳ tháng không hợp lệ");
    const [year, number] = month.split("-").map(Number);
    const start = new Date(Date.UTC(year, number - 1, 1, -7)).toISOString();
    const end = new Date(Date.UTC(year, number, 1, -7)).toISOString();
    const [studentRows, lineRows, adjustmentRows, paymentRows] = await Promise.all([
      db.prepare("SELECT id,name FROM students WHERE user_id=? ORDER BY name").bind(user).all<Row>(),
      db.prepare("SELECT a.id,a.student_id,a.actual_start_at,a.actual_minutes,a.rate_snapshot_vnd_per_hour,a.charge_vnd,a.makeup_for_id,s.mode,s.notes FROM session_students a JOIN sessions s ON s.id=a.session_id AND s.user_id=a.user_id WHERE a.user_id=? AND s.deleted_at IS NULL AND a.status='completed' AND a.actual_start_at>=? AND a.actual_start_at<? ORDER BY a.actual_start_at").bind(user, start, end).all<Row>(),
      db.prepare("SELECT id,student_id,period_month,amount_vnd,reason,kind FROM fee_adjustments WHERE user_id=? AND period_month=? ORDER BY created_at").bind(user, `${month}-01`).all<Row>(),
      db.prepare("SELECT id,student_id,period_month,kind,amount_vnd,paid_on,method,note FROM payments WHERE user_id=? AND period_month=? ORDER BY paid_on,created_at").bind(user, `${month}-01`).all<Row>(),
    ]);
    const lines: ReportLine[] = lineRows.results.map((row) => ({ id: String(row.id), studentId: String(row.student_id), startAt: String(row.actual_start_at), minutes: Number(row.actual_minutes), rateVndPerHour: Number(row.rate_snapshot_vnd_per_hour), chargeVnd: Number(row.charge_vnd), mode: row.mode as ReportLine["mode"], notes: row.notes as string | null, makeupForId: row.makeup_for_id as string | null }));
    const adjustments: ReportAdjustment[] = adjustmentRows.results.map((row) => ({ id: String(row.id), studentId: String(row.student_id), period: String(row.period_month).slice(0, 7), amountVnd: Number(row.amount_vnd), reason: String(row.reason ?? ""), kind: row.kind as ReportAdjustment["kind"] }));
    const payments: ReportPayment[] = paymentRows.results.map((row) => ({ id: String(row.id), studentId: String(row.student_id), period: String(row.period_month).slice(0, 7), kind: row.kind as ReportPayment["kind"], amountVnd: Number(row.amount_vnd), paidOn: String(row.paid_on), method: row.method as string | null, note: row.note as string | null }));
    return buildMonthlySnapshot(month, studentRows.results.map((row) => ({ id: String(row.id), name: String(row.name) })), lines, adjustments, payments);
  }
  if (action === "payments.create") {
    const studentId = required(data, "studentId", 100);
    await student(db, user, studentId);
    const month = required(data, "period", 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) fail("Kỳ tháng không hợp lệ");
    const kind = required(data, "kind", 20);
    if (kind !== "received" && kind !== "refund") fail("Loại giao dịch không hợp lệ");
    const amount = int(data, "amountVnd", 1);
    const paidOn = required(data, "paidOn", 10);
    const paymentDate = new Date(`${paidOn}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || Number.isNaN(paymentDate.getTime()) || paymentDate.toISOString().slice(0, 10) !== paidOn) fail("Ngày giao dịch không hợp lệ");
    const method = optional(data, "method", 100), note = optional(data, "note", 500);
    const paymentId = id();
    await db.batch([
      db.prepare("INSERT INTO payments(id,user_id,student_id,period_month,kind,amount_vnd,paid_on,method,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(paymentId, user, studentId, `${month}-01`, kind, amount, paidOn, method, note, now()),
      audit(db, user, "payments", paymentId, "create", { studentId, month, kind, amount, paidOn, method, note }),
    ]);
    return null;
  }
  if (action === "backup.export") {
    const names = ["students", "rate_history", "weekly_rules", "sessions", "session_students", "fee_adjustments", "payments", "audit_events"] as const;
    const entries = await Promise.all(names.map(async (name) => [name, (await db.prepare(`SELECT * FROM ${name} WHERE user_id=?`).bind(user).all<Row>()).results] as const));
    return { format: "bong-backup-v1", exportedAt: now(), tables: Object.fromEntries(entries) };
  }
  if (action === "attendance.finalize" || action === "attendance.revise") {
    const revising = action === "attendance.revise";
    const row = revising ? await attendance(db, user, required(data, "sessionStudentId", 100)) :
      requiredRow(await db.prepare("SELECT * FROM session_students WHERE user_id=? AND session_id=? AND student_id=?").bind(user, required(data, "sessionId", 100), required(data, "studentId", 100)).first<Row>(), "Không tìm thấy dòng học");
    const parent = await session(db, user, String(row.session_id));
    if (revising ? row.status === "scheduled" : row.status !== "scheduled") fail(revising ? "Dòng học chưa chốt" : "Dòng học đã chốt");
    const status = required(data, "status", 20); if (!["completed", "absent", "cancelled"].includes(status)) fail("Trạng thái không hợp lệ");
    const reason = revising ? optional(data, "reason", 500) : optional(data, "overrideReason", 500);
    const actualStartAt = data.actualStartAt == null ? null : instant(str(data, "actualStartAt", 40));
    const actualMinutes = nullableInt(data, "actualMinutes", 1, 1440);
    const overrideRate = nullableInt(data, "overrideRateVndPerHour", 0);
    if (status === "completed" ? !actualStartAt || !actualMinutes : actualStartAt !== null || actualMinutes !== null || overrideRate !== null) fail("Giờ/phút hoặc giá không hợp lệ với trạng thái");
    let rate: number | null = null, amount = 0;
    if (status === "completed") {
      if (overrideRate !== null) rate = overrideRate;
      else if (revising && row.status === "completed" && vnDay(String(row.actual_start_at)) === vnDay(actualStartAt!)) rate = Number(row.rate_snapshot_vnd_per_hour);
      else {
        const found = await db.prepare("SELECT rate_vnd_per_hour FROM rate_history WHERE user_id=? AND student_id=? AND effective_from<=? ORDER BY effective_from DESC LIMIT 1").bind(user, row.student_id, vnDay(actualStartAt!)).first<Row>();
        if (!found) fail("Chưa có đơn giá hiệu lực");
        rate = Number(found.rate_vnd_per_hour);
      }
      amount = charge(rate!, actualMinutes!);
    }
    const makeupForId = revising ? row.makeup_for_id as string | null : optional(data, "makeupForId", 100);
    if (!revising && makeupForId) {
      if (status !== "completed") fail("Buổi bù phải là buổi đã học");
      const missed = await attendance(db, user, makeupForId);
      if (missed.student_id !== row.student_id || !["absent", "cancelled"].includes(String(missed.status))) fail("Buổi bù không đúng học sinh hoặc trạng thái");
      const used = await db.prepare("SELECT id FROM session_students WHERE user_id=? AND makeup_for_id=?").bind(user, makeupForId).first();
      if (used) fail("Buổi nghỉ đã được bù");
    }
    if (revising && status === "completed") {
      const used = await db.prepare("SELECT id FROM session_students WHERE user_id=? AND makeup_for_id=?").bind(user, row.id).first();
      if (used) fail("Buổi nghỉ đã có buổi bù");
    }
    const oldPeriod = period(String(row.actual_start_at ?? parent.planned_start_at));
    const newPeriod = period(String(actualStartAt ?? parent.planned_start_at));
    const manual = await db.prepare("SELECT COALESCE(SUM(amount_vnd),0) amount FROM fee_adjustments WHERE user_id=? AND session_student_id=? AND kind='manual'").bind(user, row.id).first<{ amount: number }>();
    if (revising && oldPeriod !== newPeriod && Number(manual?.amount ?? 0) !== 0) fail("Không chuyển kỳ khi đã có điều chỉnh tiền");
    if (amount + Number(manual?.amount ?? 0) < 0) fail("Tổng tiền của dòng học không được âm");
    const statements = [db.prepare("UPDATE session_students SET status=?,actual_start_at=?,actual_minutes=?,rate_snapshot_vnd_per_hour=?,charge_vnd=?,makeup_for_id=? WHERE id=? AND user_id=? AND status=?").bind(status, status === "completed" ? actualStartAt : null, status === "completed" ? actualMinutes : null, rate, amount, status === "completed" ? makeupForId : null, row.id, user, row.status)];
    if (revising && amount !== Number(row.charge_vnd)) {
      const adjustmentId = id();
      statements.push(db.prepare("INSERT INTO fee_adjustments(id,user_id,student_id,session_student_id,amount_vnd,reason,kind,period_month,created_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(adjustmentId, user, row.student_id, row.id, amount - Number(row.charge_vnd), reason ?? "", "correction", newPeriod, now()));
    }
    statements.push(audit(db, user, "session_students", String(row.id), revising ? "revise" : "finalize", { before: revising ? row : null, status, actualStartAt, actualMinutes, rate, amount, reason, makeupForId }));
    await db.batch(statements);
    return null;
  }
  if (action === "attendance.clear") {
    const row = await attendance(db, user, required(data, "sessionStudentId", 100));
    await session(db, user, String(row.session_id));
    if (row.status === "scheduled") fail("Học sinh này chưa được điểm danh");
    const makeup = await db.prepare("SELECT id FROM session_students WHERE user_id=? AND makeup_for_id=? LIMIT 1").bind(user, row.id).first();
    if (makeup) fail("Buổi nghỉ này đã có buổi dạy bù; hãy sửa buổi bù trước");
    const adjustments = await db.prepare("SELECT * FROM fee_adjustments WHERE user_id=? AND session_student_id=?").bind(user, row.id).all<Row>();
    await db.batch([
      db.prepare("DELETE FROM fee_adjustments WHERE user_id=? AND session_student_id=?").bind(user, row.id),
      db.prepare("UPDATE session_students SET status='scheduled',actual_start_at=NULL,actual_minutes=NULL,rate_snapshot_vnd_per_hour=NULL,charge_vnd=0,makeup_for_id=NULL WHERE id=? AND user_id=? AND status<>'scheduled'").bind(row.id, user),
      audit(db, user, "session_students", String(row.id), "clear", { before: row, adjustments: adjustments.results }),
    ]);
    return null;
  }
  if (action === "attendance.addAdjustment") {
    const studentId = required(data, "studentId", 100), row = await attendance(db, user, required(data, "sessionStudentId", 100));
    if (row.student_id !== studentId || row.status === "scheduled") fail("Dòng học chưa chốt hoặc sai học sinh");
    const amount = int(data, "amountVnd", -Number.MAX_SAFE_INTEGER); if (amount === 0) fail("Khoản điều chỉnh phải khác 0");
    const reason = optional(data, "reason", 500);
    const current = await db.prepare("SELECT COALESCE(SUM(amount_vnd),0) amount FROM fee_adjustments WHERE user_id=? AND session_student_id=? AND kind='manual'").bind(user, row.id).first<{ amount: number }>();
    if (Number(row.charge_vnd) + Number(current?.amount ?? 0) + amount < 0) fail("Tổng tiền của dòng học không được âm");
    const parent = await session(db, user, String(row.session_id)), adjustmentId = id();
    await db.batch([
      db.prepare("INSERT INTO fee_adjustments(id,user_id,student_id,session_student_id,amount_vnd,reason,kind,period_month,created_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(adjustmentId, user, studentId, row.id, amount, reason ?? "", "manual", period(String(row.actual_start_at ?? parent.planned_start_at)), now()),
      audit(db, user, "fee_adjustments", adjustmentId, "create", { studentId, rowId: row.id, amount, reason }),
    ]);
    return null;
  }
  fail("Thao tác không được hỗ trợ", 404);
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Cần đăng nhập ChatGPT" }, { status: 401 });
  if (!env.DB) return Response.json({ error: "Dữ liệu chưa được cấu hình" }, { status: 503 });
  try {
    const body = record(await request.json());
    const action = required(body, "action", 100);
    const data = body.data == null ? {} : record(body.data);
    return Response.json({ data: await execute(env.DB, user.userId, action, data) }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof InputError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Bông API failed", error);
    return Response.json({ error: "Không thể xử lý lúc này. Vui lòng thử lại." }, { status: 500 });
  }
}
