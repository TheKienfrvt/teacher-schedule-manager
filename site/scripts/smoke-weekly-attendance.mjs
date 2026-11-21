import assert from 'node:assert/strict'

const base = process.env.SITE_URL ?? 'http://127.0.0.1:5173'
const cookie = '__sites_local_auth=1'
async function call(action, data = {}) {
  const response = await fetch(`${base}/api/bong`, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ action, data }) })
  const body = await response.json()
  if (!response.ok) throw new Error(`${action}: ${response.status} ${body.error}`)
  return body.data
}
const tag = `weekly-${Date.now()}`
for (const name of [`A-${tag}`, `B-${tag}`]) await call('students.create', { name, contact: '', notes: '', effectiveFrom: '2026-11-01', rateVndPerHour: 100000 })
const students = await call('students.list')
const a = students.find((item) => item.name === `A-${tag}`)
const b = students.find((item) => item.name === `B-${tag}`)
assert.ok(a && b)

const startAt = '2026-11-16T11:00:00.000Z'
await call('sessions.create', { startAt, minutes: 60, mode: 'in_person', studentIds: [a.id, b.id] })
const window = { startAt: '2026-11-16T00:00:00.000Z', endAt: '2026-11-17T00:00:00.000Z' }
const lesson = (await call('sessions.list', window)).find((item) => item.startAt === startAt && item.studentIds.includes(a.id))
assert.ok(lesson)
await call('attendance.finalize', { sessionId: lesson.id, studentId: a.id, status: 'completed', actualStartAt: startAt, actualMinutes: 60 })
await call('attendance.finalize', { sessionId: lesson.id, studentId: b.id, status: 'absent', actualStartAt: null, actualMinutes: null })
const row = (await call('attendance.listForSession', { sessionId: lesson.id })).find((item) => item.studentId === a.id)
await call('attendance.addAdjustment', { studentId: a.id, sessionStudentId: row.id, amountVnd: -10000, reason: 'Nhập nhầm' })
await call('payments.create', { studentId: a.id, period: '2026-11', kind: 'received', amountVnd: 50000, paidOn: '2026-11-16' })
await call('attendance.clear', { sessionStudentId: row.id })
const after = await call('attendance.listForSession', { sessionId: lesson.id })
assert.equal(after.find((item) => item.studentId === a.id).status, 'scheduled')
assert.equal(after.find((item) => item.studentId === a.id).chargeVnd, 0)
assert.equal(after.find((item) => item.studentId === a.id).adjustments.length, 0)
assert.equal(after.find((item) => item.studentId === b.id).status, 'absent')
const clearedReport = (await call('reports.monthly', { period: '2026-11' })).students.find((item) => item.id === a.id)
assert.equal(clearedReport.totals.dueVnd, 0)
assert.equal(clearedReport.totals.paidVnd, 50000)
assert.equal(clearedReport.totals.reconcileVnd, 50000)
const bRow = after.find((item) => item.studentId === b.id)
await call('sessions.create', { startAt: '2026-11-18T11:00:00.000Z', minutes: 60, mode: 'online', studentIds: [b.id] })
const makeup = (await call('sessions.list', { startAt: '2026-11-18T00:00:00.000Z', endAt: '2026-11-19T00:00:00.000Z' })).find((item) => item.studentIds.includes(b.id))
await call('attendance.finalize', { sessionId: makeup.id, studentId: b.id, status: 'completed', actualStartAt: '2026-11-18T11:00:00.000Z', actualMinutes: 60, makeupForId: bRow.id })
await assert.rejects(() => call('attendance.clear', { sessionStudentId: bRow.id }), /buổi dạy bù/)
await call('attendance.clear', { sessionStudentId: (await call('attendance.listForSession', { sessionId: makeup.id }))[0].id })
await call('attendance.clear', { sessionStudentId: bRow.id })

await call('students.addWeeklyRule', { studentId: a.id, weekday: 1, time: '19:00', minutes: 60, mode: 'in_person', startDate: '2026-11-16' })
const invalidDate = await fetch(`${base}/api/bong`, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ action: 'students.addWeeklyRule', data: { studentId: a.id, weekday: 1, time: '19:00', minutes: 60, mode: 'in_person', startDate: '2026-13-01' } }) })
assert.equal(invalidDate.status, 400)
const monday = { startAt: '2026-11-16T00:00:00.000Z', endAt: '2026-11-17T00:00:00.000Z' }
const recurring = (await call('sessions.list', monday)).find((item) => item.startAt === '2026-11-16T12:00:00.000Z' && item.studentIds.includes(a.id))
assert.ok(recurring)
assert.deepEqual(recurring.statuses, ['scheduled'])
assert.equal((await call('sessions.list', monday)).filter((item) => item.id === recurring.id).length, 1)
await call('sessions.softDelete', { id: recurring.id })
assert.equal((await call('sessions.list', monday)).some((item) => item.id === recurring.id), false)
const nextMonday = { startAt: '2026-11-23T00:00:00.000Z', endAt: '2026-11-24T00:00:00.000Z' }
assert.ok((await call('sessions.list', nextMonday)).some((item) => item.startAt === '2026-11-23T12:00:00.000Z' && item.studentIds.includes(a.id)))
const later = { startAt: '2026-11-30T00:00:00.000Z', endAt: '2026-12-01T00:00:00.000Z' }
assert.ok((await call('sessions.list', later)).some((item) => item.studentIds.includes(a.id)))
const rule = (await call('students.list')).find((item) => item.id === a.id).weeklyRules[0]
await call('students.stopWeeklyRule', { ruleId: rule.id, stopFrom: '2026-11-30' })
assert.equal((await call('sessions.list', later)).some((item) => item.studentIds.includes(a.id)), false)
assert.ok((await call('backup.export')).tables.weekly_rules.some((item) => item.id === rule.id))
await call('students.addWeeklyRule', { studentId: b.id, weekday: 0, time: '23:30', minutes: 60, mode: 'online', startDate: '2026-11-15' })
const localMonday = { startAt: '2026-11-15T17:00:00.000Z', endAt: '2026-11-16T17:00:00.000Z' }
assert.ok((await call('sessions.list', localMonday)).some((item) => item.startAt === '2026-11-15T16:30:00.000Z' && item.studentIds.includes(b.id)))
await call('students.addWeeklyRules', { studentId: b.id, weekdays: [6, 0], time: '09:00', minutes: 90, mode: 'in_person', startDate: '2026-11-21' })
const weekend = await call('sessions.list', { startAt: '2026-11-20T17:00:00.000Z', endAt: '2026-11-22T17:00:00.000Z' })
assert.ok(weekend.some((item) => item.startAt === '2026-11-21T02:00:00.000Z' && item.studentIds.includes(b.id)))
assert.ok(weekend.some((item) => item.startAt === '2026-11-22T02:00:00.000Z' && item.studentIds.includes(b.id)))
const followingWeekend = { startAt: '2026-11-27T17:00:00.000Z', endAt: '2026-11-29T17:00:00.000Z' }
assert.ok((await call('sessions.list', followingWeekend)).some((item) => item.studentIds.includes(b.id)))
await call('students.stopWeeklyRules', { studentId: b.id, stopFrom: '2026-11-28' })
assert.equal((await call('sessions.list', followingWeekend)).some((item) => item.studentIds.includes(b.id)), false)

console.log('weekly attendance smoke passed')
