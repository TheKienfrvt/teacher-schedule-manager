import assert from "node:assert/strict";

const base = process.env.SITE_URL ?? "http://127.0.0.1:5173";
const cookie = "__sites_local_auth=1";
async function call(action, data = {}) {
  const response = await fetch(`${base}/api/bong`, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify({ action, data }) });
  const body = await response.json();
  if (!response.ok) throw new Error(`${action}: ${response.status} ${body.error}`);
  return body.data;
}
async function expectError(action, data) { await assert.rejects(() => call(action, data)); }

const denied = await fetch(`${base}/api/bong`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "students.list" }) });
assert.equal(denied.status, 401);

const tag = `pilot-${Date.now()}`;
await call("students.create", { name: `An ${tag}`, contact: "", notes: "", effectiveFrom: "2026-11-15", rateVndPerHour: 100000 });
await call("students.create", { name: `Bình ${tag}`, contact: "", notes: "", effectiveFrom: "2026-11-15", rateVndPerHour: 120000 });
const students = await call("students.list");
const an = students.find((item) => item.name === `An ${tag}`);
const binh = students.find((item) => item.name === `Bình ${tag}`);
assert.ok(an && binh);

const startAt = "2026-11-16T11:00:00.000Z";
await call("sessions.create", { startAt, minutes: 90, mode: "in_person", location: "Nhà", meetingUrl: "", notes: tag, studentIds: [an.id, binh.id] });
const window = { startAt: "2026-11-16T00:00:00.000Z", endAt: "2026-11-17T00:00:00.000Z" };
const sessions = await call("sessions.list", window);
const lesson = sessions.find((item) => item.notes === tag);
assert.equal(lesson.studentIds.length, 2);
await call("attendance.finalize", { sessionId: lesson.id, studentId: an.id, status: "completed", actualStartAt: startAt, actualMinutes: 90, overrideRateVndPerHour: null, overrideReason: null, makeupForId: null });
await call("attendance.finalize", { sessionId: lesson.id, studentId: binh.id, status: "absent", actualStartAt: null, actualMinutes: null, overrideRateVndPerHour: null, overrideReason: null, makeupForId: null });
await expectError("attendance.finalize", { sessionId: lesson.id, studentId: an.id, status: "completed", actualStartAt: startAt, actualMinutes: 90, overrideRateVndPerHour: null, overrideReason: null, makeupForId: null });
await expectError("sessions.softDelete", { id: lesson.id });
const rows = await call("attendance.listForSession", { sessionId: lesson.id });
const anRow = rows.find((item) => item.studentId === an.id);
const binhRow = rows.find((item) => item.studentId === binh.id);
assert.equal(anRow.chargeVnd, 150000);
assert.equal(binhRow.chargeVnd, 0);
assert.ok((await call("attendance.listMissed")).some((item) => item.id === binhRow.id));
await call("attendance.addAdjustment", { studentId: an.id, sessionStudentId: anRow.id, amountVnd: -10000, reason: "Giảm theo thỏa thuận" });
const adjusted = await call("attendance.listForSession", { sessionId: lesson.id });
assert.equal(adjusted.find((item) => item.studentId === an.id).adjustments[0].amountVnd, -10000);
await call("students.addRate", { id: an.id, effectiveFrom: "2026-11-16", rateVndPerHour: 200000 });
assert.equal((await call("attendance.listForSession", { sessionId: lesson.id })).find((item) => item.studentId === an.id).chargeVnd, 150000);

await call("sessions.create", { startAt: "2026-11-18T11:00:00.000Z", minutes: 60, mode: "online", location: "", meetingUrl: "https://example.com/class", notes: `${tag}-makeup`, studentIds: [binh.id] });
const makeup = (await call("sessions.list", { startAt: "2026-11-18T00:00:00.000Z", endAt: "2026-11-19T00:00:00.000Z" })).find((item) => item.notes === `${tag}-makeup`);
await call("attendance.finalize", { sessionId: makeup.id, studentId: binh.id, status: "completed", actualStartAt: "2026-11-18T11:00:00.000Z", actualMinutes: 60, overrideRateVndPerHour: null, overrideReason: null, makeupForId: binhRow.id });
assert.equal((await call("attendance.listForSession", { sessionId: makeup.id }))[0].chargeVnd, 120000);
assert.equal((await call("attendance.listMissed")).some((item) => item.id === binhRow.id), false);

await call("attendance.revise", { sessionStudentId: anRow.id, status: "completed", actualStartAt: startAt, actualMinutes: 60, overrideRateVndPerHour: null, reason: "Sửa thời lượng thực tế" });
const revised = (await call("attendance.listForSession", { sessionId: lesson.id })).find((item) => item.studentId === an.id);
assert.equal(revised.chargeVnd, 100000);
assert.ok(revised.adjustments.some((item) => item.kind === "correction" && item.amountVnd === -50000));
await expectError("attendance.addAdjustment", { studentId: an.id, sessionStudentId: anRow.id, amountVnd: -100001, reason: "Vượt số tiền" });

console.log("pilot smoke passed: auth, students, group session, finalization, price snapshot, makeup, revision, adjustment");
