import type { BongRepository } from "../contracts/bong-repository.ts";
import { audit, attendance, charge, fail, id, instant, int, now, nullableInt, optional, period, required, requiredRow, session, str, student, vnDay, type Data } from "./service-context.ts";
import { summarizeTuition, type TuitionLine } from "../domain/tuition-summary.ts";

export async function attendanceAction(repository: BongRepository, user: string, action: string, data: Data): Promise<unknown> {
if (action === "attendance.listForSession") {
    const sessionId = required(data, "sessionId", 100); await session(repository, user, sessionId);
    const rows = await repository.listSessionAttendance(sessionId, user);
    const adjustments = await repository.listSessionAdjustments(user, user, sessionId);
    return rows.results.map((row) => ({ id: row.id, studentId: row.student_id, status: row.status, actualStartAt: row.actual_start_at, actualMinutes: row.actual_minutes,
      rateSnapshotVndPerHour: row.rate_snapshot_vnd_per_hour, chargeVnd: row.charge_vnd, makeupForId: row.makeup_for_id,
      adjustments: adjustments.results.filter((item) => item.session_student_id === row.id).map((item) => ({ id: item.id, amountVnd: item.amount_vnd, reason: item.reason, createdAt: item.created_at, kind: item.kind })) }));
  }
if (action === "attendance.listMissed") {
    const rows = await repository.listMissedAttendance(user, user, user);
    return rows.results.map((row) => ({ id: row.id, studentId: row.student_id, plannedStartAt: row.planned_start_at }));
  }
if (action === "attendance.summary") {
    const selectedDate = required(data, "selectedDate", 10);
    const studentId = optional(data, "studentId", 100) ?? "";
    if (studentId) await student(repository, user, studentId);
    const rows = await repository.listTuitionLines(user);
    const lines: TuitionLine[] = rows.results.map((row) => ({ studentId: String(row.student_id), status: String(row.status), startAt: String(row.actual_start_at), minutes: Number(row.actual_minutes), chargeVnd: Number(row.charge_vnd), adjustmentVnd: Number(row.adjustment_vnd) }));
    return summarizeTuition(lines, selectedDate, studentId);
  }
if (action === "attendance.finalize" || action === "attendance.revise") {
    const revising = action === "attendance.revise";
    const row = revising ? await attendance(repository, user, required(data, "sessionStudentId", 100)) :
      requiredRow(await repository.findSessionStudent(user, required(data, "sessionId", 100), required(data, "studentId", 100)), "Không tìm thấy dòng học");
    const parent = await session(repository, user, String(row.session_id));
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
        const found = await repository.findEffectiveRate(user, row.student_id, vnDay(actualStartAt!));
        if (!found) fail("Chưa có đơn giá hiệu lực");
        rate = Number(found.rate_vnd_per_hour);
      }
      amount = charge(rate!, actualMinutes!);
    }
    const makeupForId = revising ? row.makeup_for_id as string | null : optional(data, "makeupForId", 100);
    if (!revising && makeupForId) {
      if (status !== "completed") fail("Buổi bù phải là buổi đã học");
      const missed = await attendance(repository, user, makeupForId);
      if (missed.student_id !== row.student_id || !["absent", "cancelled"].includes(String(missed.status))) fail("Buổi bù không đúng học sinh hoặc trạng thái");
      const used = await repository.findMakeup(user, makeupForId);
      if (used) fail("Buổi nghỉ đã được bù");
    }
    if (revising && status === "completed") {
      const used = await repository.findMakeup(user, row.id);
      if (used) fail("Buổi nghỉ đã có buổi bù");
    }
    const oldPeriod = period(String(row.actual_start_at ?? parent.planned_start_at));
    const newPeriod = period(String(actualStartAt ?? parent.planned_start_at));
    const manual = await repository.sumManualAdjustments(user, row.id);
    if (revising && oldPeriod !== newPeriod && Number(manual?.amount ?? 0) !== 0) fail("Không chuyển kỳ khi đã có điều chỉnh tiền");
    if (amount + Number(manual?.amount ?? 0) < 0) fail("Tổng tiền của dòng học không được âm");
    const statements = [repository.updateAttendance(status, status === "completed" ? actualStartAt : null, status === "completed" ? actualMinutes : null, rate, amount, status === "completed" ? makeupForId : null, row.id, user, row.status)];
    if (revising && amount !== Number(row.charge_vnd)) {
      const adjustmentId = id();
      statements.push(repository.insertAdjustment(adjustmentId, user, row.student_id, row.id, amount - Number(row.charge_vnd), reason ?? "", "correction", newPeriod, now()));
    }
    statements.push(audit(repository, user, "session_students", String(row.id), revising ? "revise" : "finalize", { before: revising ? row : null, status, actualStartAt, actualMinutes, rate, amount, reason, makeupForId }));
    await repository.commit(statements);
    return null;
  }
if (action === "attendance.clear") {
    const row = await attendance(repository, user, required(data, "sessionStudentId", 100));
    await session(repository, user, String(row.session_id));
    if (row.status === "scheduled") fail("Học sinh này chưa được điểm danh");
    const makeup = await repository.findMakeupForClear(user, row.id);
    if (makeup) fail("Buổi nghỉ này đã có buổi dạy bù; hãy sửa buổi bù trước");
    const adjustments = await repository.listRowAdjustments(user, row.id);
    await repository.commit([
      repository.deleteRowAdjustments(user, row.id),
      repository.clearAttendance(row.id, user),
      audit(repository, user, "session_students", String(row.id), "clear", { before: row, adjustments: adjustments.results }),
    ]);
    return null;
  }
if (action === "attendance.addAdjustment") {
    const studentId = required(data, "studentId", 100), row = await attendance(repository, user, required(data, "sessionStudentId", 100));
    if (row.student_id !== studentId || row.status === "scheduled") fail("Dòng học chưa chốt hoặc sai học sinh");
    const amount = int(data, "amountVnd", -Number.MAX_SAFE_INTEGER); if (amount === 0) fail("Khoản điều chỉnh phải khác 0");
    const reason = optional(data, "reason", 500);
    const current = await repository.sumManualAdjustments(user, row.id);
    if (Number(row.charge_vnd) + Number(current?.amount ?? 0) + amount < 0) fail("Tổng tiền của dòng học không được âm");
    const parent = await session(repository, user, String(row.session_id)), adjustmentId = id();
    await repository.commit([
      repository.insertAdjustment(adjustmentId, user, studentId, row.id, amount, reason ?? "", "manual", period(String(row.actual_start_at ?? parent.planned_start_at)), now()),
      audit(repository, user, "fee_adjustments", adjustmentId, "create", { studentId, rowId: row.id, amount, reason }),
    ]);
    return null;
  }
  fail("Thao tác không được hỗ trợ", 404);
}
