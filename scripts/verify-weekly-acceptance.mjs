import assert from 'node:assert/strict'

// This check creates synthetic data. Restrict it to an isolated local preview.
const base = new URL(process.env.SITE_URL ?? 'http://127.0.0.1:5187')
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Use an isolated local preview only')
async function call(action, data = {}) {
  const response = await fetch(new URL('/api/bong', base), {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: '__sites_local_auth=1' },
    body: JSON.stringify({ action, data }),
  })
  const body = await response.json()
  assert.equal(response.status, 200, `${action}: ${body.error ?? response.status}`)
  return body.data
}
const tag = `acceptance-${Date.now()}`
async function createStudent(suffix) {
  const name = `${tag}-${suffix}`
  await call('students.create', { name, contact: '', notes: '', effectiveFrom: '2026-11-01', rateVndPerHour: 100000 })
  const student = (await call('students.list')).find(row => row.name === name)
  assert.ok(student)
  return student
}
const monday = await createStudent('monday')
await call('students.addWeeklyRule', { studentId: monday.id, weekday: 1, time: '18:00', minutes: 60, mode: 'in_person', startDate: '2026-11-16' })
const weekOne = { startAt: '2026-11-15T17:00:00.000Z', endAt: '2026-11-16T17:00:00.000Z' }
const atMondayTime = row => row.studentIds.includes(monday.id) && row.startAt === '2026-11-16T11:00:00.000Z'
const first = (await call('sessions.list', weekOne)).filter(atMondayTime)
assert.equal(first.length, 1)
const second = (await call('sessions.list', weekOne)).filter(atMondayTime)
assert.equal(second.length, 1, 'Reopening must not create another ID at the same student/time')
assert.equal(second[0].id, first[0].id)
const attendance = await call('attendance.listForSession', { sessionId: first[0].id })
assert.equal(attendance.length, 1)
assert.equal(attendance[0].studentId, monday.id)
assert.equal(attendance[0].status, 'scheduled')
assert.equal(attendance[0].chargeVnd, 0)
const rule = (await call('students.list')).find(row => row.id === monday.id).weeklyRules[0]
const occurrence = row => row.weekly_rule_id === rule.id && row.recurrence_date === '2026-11-16'
assert.equal((await call('backup.export')).tables.sessions.filter(occurrence).length, 1)

await call('sessions.softDelete', { id: first[0].id })
for (let attempt = 0; attempt < 2; attempt++) {
  assert.equal((await call('sessions.list', weekOne)).filter(atMondayTime).length, 0, 'Deleted occurrence must not return under any ID')
}
const deleted = (await call('backup.export')).tables.sessions.filter(occurrence)
assert.equal(deleted.length, 1)
assert.ok(deleted[0].deleted_at)

const weekTwo = { startAt: '2026-11-22T17:00:00.000Z', endAt: '2026-11-23T17:00:00.000Z' }
assert.equal((await call('sessions.list', weekTwo)).filter(row => row.studentIds.includes(monday.id)).length, 1)
await call('students.stopWeeklyRule', { ruleId: rule.id, stopFrom: '2026-11-23' })
for (const window of [weekTwo, { startAt: '2026-11-29T17:00:00.000Z', endAt: '2026-11-30T17:00:00.000Z' }]) {
  assert.equal((await call('sessions.list', window)).filter(row => row.studentIds.includes(monday.id)).length, 0)
}

const night = await createStudent('night')
await call('students.addWeeklyRule', { studentId: night.id, weekday: 0, time: '23:30', minutes: 60, mode: 'online', startDate: '2026-11-15' })
const overnight = (await call('sessions.list', weekOne)).filter(row => row.studentIds.includes(night.id))
assert.equal(overnight.length, 1)
assert.equal(overnight[0].startAt, '2026-11-15T16:30:00.000Z')
assert.equal(overnight[0].minutes, 60)
const stored = (await call('backup.export')).tables.sessions.find(row => row.id === overnight[0].id)
assert.equal(stored.planned_end_at, '2026-11-15T17:30:00.000Z', 'Sunday 23:30 must end Monday 00:30 in Vietnam')

console.log(JSON.stringify({
  duplicateByStudentAndTime: false,
  duplicateByRuleAndDate: false,
  recreatedAfterDelete: false,
  scheduledChargeVnd: 0,
  stoppedOccurrences: 0,
  overnightDurationMinutes: 60,
  overnightLocalEnd: '2026-11-16 00:30 +07:00',
}))
