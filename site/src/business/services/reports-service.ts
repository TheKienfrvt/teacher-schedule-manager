import type { BongRepository } from "../contracts/bong-repository.ts";
import { audit, fail, id, int, now, optional, required, student, type Data } from "./service-context.ts";
import { buildMonthlySnapshot, type ReportLine, type ReportAdjustment, type ReportPayment } from "../domain/monthly-snapshot.ts";

export async function reportsAction(repository: BongRepository, user: string, action: string, data: Data): Promise<unknown> {
if (action === "reports.monthly") {
    const month = required(data, "period", 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) fail("Kỳ tháng không hợp lệ");
    const [year, number] = month.split("-").map(Number);
    const start = new Date(Date.UTC(year, number - 1, 1, -7)).toISOString();
    const end = new Date(Date.UTC(year, number, 1, -7)).toISOString();
    const [studentRows, lineRows, adjustmentRows, paymentRows] = await Promise.all([
      repository.listReportStudents(user),
      repository.listReportLines(user, start, end),
      repository.listReportAdjustments(user, `${month}-01`),
      repository.listReportPayments(user, `${month}-01`),
    ]);
    const lines: ReportLine[] = lineRows.results.map((row) => ({ id: String(row.id), studentId: String(row.student_id), startAt: String(row.actual_start_at), minutes: Number(row.actual_minutes), rateVndPerHour: Number(row.rate_snapshot_vnd_per_hour), chargeVnd: Number(row.charge_vnd), mode: row.mode as ReportLine["mode"], notes: row.notes as string | null, makeupForId: row.makeup_for_id as string | null }));
    const adjustments: ReportAdjustment[] = adjustmentRows.results.map((row) => ({ id: String(row.id), studentId: String(row.student_id), period: String(row.period_month).slice(0, 7), amountVnd: Number(row.amount_vnd), reason: String(row.reason ?? ""), kind: row.kind as ReportAdjustment["kind"] }));
    const payments: ReportPayment[] = paymentRows.results.map((row) => ({ id: String(row.id), studentId: String(row.student_id), period: String(row.period_month).slice(0, 7), kind: row.kind as ReportPayment["kind"], amountVnd: Number(row.amount_vnd), paidOn: String(row.paid_on), method: row.method as string | null, note: row.note as string | null }));
    return buildMonthlySnapshot(month, studentRows.results.map((row) => ({ id: String(row.id), name: String(row.name) })), lines, adjustments, payments);
  }
if (action === "payments.create") {
    const studentId = required(data, "studentId", 100);
    await student(repository, user, studentId);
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
    await repository.commit([
      repository.insertPayment(paymentId, user, studentId, `${month}-01`, kind, amount, paidOn, method, note, now()),
      audit(repository, user, "payments", paymentId, "create", { studentId, month, kind, amount, paidOn, method, note }),
    ]);
    return null;
  }
if (action === "backup.export") {
    const names = ["students", "rate_history", "weekly_rules", "sessions", "session_students", "fee_adjustments", "payments", "audit_events"] as const;
    const entries = await Promise.all(names.map(async (name) => [name, (await repository.exportTable(name, user)).results] as const));
    return { format: "bong-backup-v1", exportedAt: now(), tables: Object.fromEntries(entries) };
  }
  fail("Thao tác không được hỗ trợ", 404);
}
