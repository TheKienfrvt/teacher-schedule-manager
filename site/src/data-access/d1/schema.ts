import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const teacherSettings = sqliteTable("teacher_settings", {
  userId: text("user_id").primaryKey().notNull(),
  teacherName: text("teacher_name").notNull(),
  themeId: text("theme_id").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const students = sqliteTable("students", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  name: text("name").notNull(), contact: text("contact"), notes: text("notes"),
  archivedAt: text("archived_at"), createdAt: text("created_at").notNull(),
}, (table) => [index("students_owner_name").on(table.userId, table.name)]);

export const rates = sqliteTable("rate_history", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  studentId: text("student_id").notNull().references(() => students.id),
  effectiveFrom: text("effective_from").notNull(),
  rateVndPerHour: integer("rate_vnd_per_hour").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [uniqueIndex("rate_student_day").on(table.studentId, table.effectiveFrom)]);

export const weeklyRules = sqliteTable("weekly_rules", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  studentId: text("student_id").notNull().references(() => students.id),
  weekday: integer("weekday").notNull(), localTime: text("local_time").notNull(),
  minutes: integer("minutes").notNull(), mode: text("mode").notNull(),
  startDate: text("start_date").notNull(), endDate: text("end_date"),
  createdAt: text("created_at").notNull(),
}, (table) => [
  index("weekly_rules_owner_student").on(table.userId, table.studentId),
  uniqueIndex("weekly_rules_unique_start").on(table.userId, table.studentId, table.weekday, table.localTime, table.startDate),
]);

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  plannedStartAt: text("planned_start_at").notNull(), plannedEndAt: text("planned_end_at").notNull(),
  plannedMinutes: integer("planned_minutes").notNull(), mode: text("mode").notNull(),
  location: text("location"), meetingUrl: text("meeting_url"), notes: text("notes"),
  weeklyRuleId: text("weekly_rule_id").references(() => weeklyRules.id),
  recurrenceDate: text("recurrence_date"),
  deletedAt: text("deleted_at"), createdAt: text("created_at").notNull(),
}, (table) => [
  index("sessions_owner_window").on(table.userId, table.plannedStartAt, table.plannedEndAt),
  uniqueIndex("sessions_weekly_occurrence").on(table.weeklyRuleId, table.recurrenceDate),
]);

export const attendance = sqliteTable("session_students", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  sessionId: text("session_id").notNull().references(() => sessions.id),
  studentId: text("student_id").notNull().references(() => students.id),
  status: text("status").notNull(), actualStartAt: text("actual_start_at"),
  actualMinutes: integer("actual_minutes"), rateSnapshotVndPerHour: integer("rate_snapshot_vnd_per_hour"),
  chargeVnd: integer("charge_vnd").notNull().default(0),
  makeupForId: text("makeup_for_id"), createdAt: text("created_at").notNull(),
}, (table) => [
  uniqueIndex("attendance_session_student").on(table.sessionId, table.studentId),
  index("attendance_owner_student").on(table.userId, table.studentId),
  uniqueIndex("attendance_makeup_once").on(table.makeupForId),
]);

export const adjustments = sqliteTable("fee_adjustments", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  studentId: text("student_id").notNull().references(() => students.id),
  sessionStudentId: text("session_student_id").notNull().references(() => attendance.id),
  amountVnd: integer("amount_vnd").notNull(), reason: text("reason").notNull(),
  kind: text("kind").notNull(), periodMonth: text("period_month").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("adjustments_owner_attendance").on(table.userId, table.sessionStudentId)]);

export const payments = sqliteTable("payments", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  studentId: text("student_id").notNull().references(() => students.id),
  periodMonth: text("period_month").notNull(), kind: text("kind").notNull(),
  amountVnd: integer("amount_vnd").notNull(), paidOn: text("paid_on").notNull(),
  method: text("method"), note: text("note"), createdAt: text("created_at").notNull(),
}, (table) => [index("payments_owner_student_period").on(table.userId, table.studentId, table.periodMonth)]);

export const audit = sqliteTable("audit_events", {
  id: text("id").primaryKey(), userId: text("user_id").notNull(),
  entityType: text("entity_type").notNull(), entityId: text("entity_id").notNull(),
  action: text("action").notNull(), detailJson: text("detail_json").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("audit_owner_time").on(table.userId, table.createdAt)]);
