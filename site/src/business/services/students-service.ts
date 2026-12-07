import type { BongRepository, RepositoryWrite } from "../contracts/bong-repository.ts";
import { audit, dayBefore, fail, id, int, now, optional, required, requiredRow, student, validDay, type Data } from "./service-context.ts";
import { createPlannedInterval } from "../domain/session-time.ts";

export async function studentsAction(repository: BongRepository, user: string, action: string, data: Data): Promise<unknown> {
if (action === "students.list") {
    const rows = await repository.listStudents(user);
    const prices = await repository.listRates(user);
    const rules = await repository.listWeeklyRules(user);
    return rows.results.map((item) => ({ id: item.id, name: item.name, contact: item.contact, notes: item.notes,
      rates: prices.results.filter((price) => price.student_id === item.id).map((price) => ({ id: price.id, effectiveFrom: price.effective_from, rateVndPerHour: price.rate_vnd_per_hour })),
      weeklyRules: rules.results.filter((rule) => rule.student_id === item.id).map((rule) => ({ id: rule.id, studentId: rule.student_id, weekday: rule.weekday, time: rule.local_time, minutes: rule.minutes, mode: rule.mode, startDate: rule.start_date, endDate: rule.end_date })) }));
  }
if (action === "students.create") {
    const name = required(data, "name", 120), contact = optional(data, "contact", 500), notes = optional(data, "notes");
    const effectiveFrom = required(data, "effectiveFrom", 10), rate = int(data, "rateVndPerHour", 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) fail("Ngày hiệu lực không hợp lệ");
    const studentId = id(), rateId = id(), created = now();
    await repository.commit([
      repository.insertStudent(studentId, user, name, contact, notes, created),
      repository.insertRate(rateId, user, studentId, effectiveFrom, rate, created),
      audit(repository, user, "students", studentId, "create", { name, effectiveFrom, rate }),
    ]);
    return null;
  }
if (action === "students.update") {
    const studentId = required(data, "id", 100); await student(repository, user, studentId);
    const name = required(data, "name", 120), contact = optional(data, "contact", 500), notes = optional(data, "notes");
    await repository.commit([
      repository.updateStudent(name, contact, notes, studentId, user),
      audit(repository, user, "students", studentId, "update", { name, contact, notes }),
    ]);
    return null;
  }
if (action === "students.addRate") {
    const studentId = required(data, "id", 100); await student(repository, user, studentId);
    const effectiveFrom = required(data, "effectiveFrom", 10), rate = int(data, "rateVndPerHour", 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) fail("Ngày hiệu lực không hợp lệ");
    const previous = await repository.findRateOnDay(user, studentId, effectiveFrom);
    if (previous) fail("Ngày hiệu lực này đã có đơn giá");
    const rateId = id();
    await repository.commit([
      repository.insertRate(rateId, user, studentId, effectiveFrom, rate, now()),
      audit(repository, user, "rate_history", rateId, "create", { studentId, effectiveFrom, rate }),
    ]);
    return null;
  }
if (action === "students.addWeeklyRule" || action === "students.addWeeklyRules") {
    const studentId = required(data, "studentId", 100); await student(repository, user, studentId);
    const weekdays = action === "students.addWeeklyRule" ? [int(data, "weekday", 0, 6)] : data.weekdays;
    if (!Array.isArray(weekdays) || weekdays.length === 0 || weekdays.length > 7 || weekdays.some((value) => !Number.isInteger(value) || value < 0 || value > 6) || new Set(weekdays).size !== weekdays.length) fail("Chọn các thứ trong tuần không trùng nhau");
    const time = required(data, "time", 5), minutes = int(data, "minutes", 1, 1440);
    const mode = required(data, "mode", 20), startDate = required(data, "startDate", 10);
    if (!validDay(startDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !["in_person", "online"].includes(mode)) fail("Lịch cố định không hợp lệ");
    try { createPlannedInterval(startDate, time, minutes); } catch { fail("Ngày hoặc giờ không hợp lệ"); }
    const statements: RepositoryWrite[] = [];
    for (const weekday of weekdays as number[]) {
      const existing = await repository.findWeeklyRuleAt(user, studentId, weekday, time, startDate);
      if (existing) fail("Lịch cố định này đã tồn tại");
      const ruleId = id();
      statements.push(repository.insertWeeklyRule(ruleId, user, studentId, weekday, time, minutes, mode, startDate, now()));
      statements.push(audit(repository, user, "weekly_rules", ruleId, "create", { studentId, weekday, time, minutes, mode, startDate }));
    }
    await repository.commit(statements);
    return null;
  }
if (action === "students.stopWeeklyRule" || action === "students.stopWeeklyRules") {
    const stopFrom = required(data, "stopFrom", 10);
    if (!validDay(stopFrom)) fail("Ngày ngừng không hợp lệ");
    const rules = action === "students.stopWeeklyRule" ?
      [requiredRow(await repository.findWeeklyRule(required(data, "ruleId", 100), user), "Không tìm thấy lịch cố định")] :
      (await repository.listStudentWeeklyRules(required(data, "studentId", 100), user)).results;
    const ending = dayBefore(stopFrom), statements: RepositoryWrite[] = [];
    for (const rule of rules) {
      if (rule.end_date && String(rule.end_date) < ending) continue;
      statements.push(repository.endWeeklyRule(ending, rule.id, user));
      statements.push(repository.deleteFutureWeeklySessions(now(), user, rule.id, stopFrom));
      statements.push(audit(repository, user, "weekly_rules", String(rule.id), "stop", { stopFrom, previousEndDate: rule.end_date }));
    }
    if (statements.length) await repository.commit(statements);
    return null;
  }
  fail("Thao tác không được hỗ trợ", 404);
}
