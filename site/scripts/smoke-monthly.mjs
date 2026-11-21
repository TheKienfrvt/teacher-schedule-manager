import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const base = process.env.SITE_URL ?? 'http://127.0.0.1:5173'
const cookie = '__sites_local_auth=1'
async function call(action, data = {}, authenticated = true) {
  const response = await fetch(`${base}/api/bong`, { method: 'POST', headers: { 'content-type': 'application/json', ...(authenticated ? { cookie } : {}) }, body: JSON.stringify({ action, data }) })
  const body = await response.json()
  if (!response.ok) throw new Error(`${action}: ${response.status} ${body.error}`)
  return body.data
}

const tag = `monthly-${Date.now()}`
await call('students.create', { name: tag, contact: '', notes: '', effectiveFrom: '2026-11-01', rateVndPerHour: 100000 })
const student = (await call('students.list')).find((item) => item.name === tag)
assert.ok(student)
const startAt = '2026-11-30T16:30:00.000Z'
await call('sessions.create', { startAt, minutes: 90, mode: 'online', location: null, meetingUrl: null, notes: tag, studentIds: [student.id] })
const lesson = (await call('sessions.list', { startAt: '2026-11-30T16:00:00.000Z', endAt: '2026-11-30T18:30:00.000Z' })).find((item) => item.notes === tag)
assert.ok(lesson)
await call('attendance.finalize', { sessionId: lesson.id, studentId: student.id, status: 'completed', actualStartAt: startAt, actualMinutes: 90, overrideRateVndPerHour: null, overrideReason: null, makeupForId: null })
let report = await call('reports.monthly', { period: '2026-11' })
let own = report.students.find((item) => item.id === student.id)
assert.equal(own.totals.dueVnd, 150000)
assert.equal(own.lines.length, 1)
assert.equal((await call('reports.monthly', { period: '2026-12' })).students.find((item) => item.id === student.id).totals.dueVnd, 0)
await call('payments.create', { studentId: student.id, period: '2026-11', kind: 'received', amountVnd: 100000, paidOn: '2026-11-30', method: 'Chuyển khoản', note: null })
await call('payments.create', { studentId: student.id, period: '2026-11', kind: 'refund', amountVnd: 20000, paidOn: '2026-11-30', method: null, note: null })
await assert.rejects(() => call('payments.create', { studentId: student.id, period: '2026-11', kind: 'received', amountVnd: 1, paidOn: '2026-02-31' }))
const row = (await call('attendance.listForSession', { sessionId: lesson.id }))[0]
await call('attendance.addAdjustment', { studentId: student.id, sessionStudentId: row.id, amountVnd: -10000, reason: '' })
report = await call('reports.monthly', { period: '2026-11' })
own = report.students.find((item) => item.id === student.id)
assert.equal(own.totals.dueVnd, 140000)
assert.equal(own.totals.paidVnd, 80000)
assert.equal(own.totals.remainingVnd, 60000)
const backup = await call('backup.export')
assert.equal(backup.format, 'bong-backup-v1')
assert.ok(backup.tables.payments.some((item) => item.student_id === student.id))
const otherId = `other-${Date.now()}`
function localSql(sql) {
  const result = spawnSync(process.execPath, ['--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', '--local', '--config', 'dist/server/wrangler.json', '--persist-to', '.wrangler/state', '--command', sql, '--json'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
}
localSql(`INSERT INTO students(id,user_id,name,created_at) VALUES('${otherId}','other-owner','Other owner','2026-11-01T00:00:00.000Z')`)
localSql(`INSERT INTO payments(id,user_id,student_id,period_month,kind,amount_vnd,paid_on,created_at) VALUES('${otherId}-payment','other-owner','${otherId}','2026-11-01','received',999999,'2026-11-30','2026-11-30T00:00:00.000Z')`)
assert.equal((await call('reports.monthly', { period: '2026-11' })).students.some((item) => item.id === otherId), false)
assert.equal((await call('backup.export')).tables.payments.some((item) => item.student_id === otherId), false)
await assert.rejects(() => call('payments.create', { studentId: otherId, period: '2026-11', kind: 'received', amountVnd: 1, paidOn: '2026-11-30' }))
const unauthorized = await fetch(`${base}/api/bong`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'reports.monthly', data: { period: '2026-11' } }) })
assert.equal(unauthorized.status, 401)
console.log('monthly smoke passed: month boundary, partial payment, refund, later adjustment, backup, cross-owner access checks')
