import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTestDatabase } from '../helpers/sqlite-d1.mjs'
import { createD1BongRepository } from '../../src/data-access/d1/bong-repository.ts'
import { executeAction } from '../../src/business/services/bong-service.ts'
import { createSiteGateways } from '../../src/web/gateways/bong-api.ts'

function setup(t) {
  const database = createTestDatabase()
  t.after(() => database.close())
  const repository = createD1BongRepository(database)
  const call = (action, data = {}, user = 'teacher-a') => executeAction(repository, user, action, data)
  return { database, call }
}

async function addStudent(call, name = 'Nguyễn Ánh', rateVndPerHour = 100001) {
  await call('students.create', { name, contact: '', notes: '', effectiveFrom: '2026-11-01', rateVndPerHour })
  return (await call('students.list')).find(student => student.name === name)
}

async function addSession(call, studentIds, startAt = '2026-11-16T11:00:00.000Z') {
  await call('sessions.create', { startAt, minutes: 90, mode: 'in_person', studentIds })
  return (await call('sessions.list', { startAt: '2026-11-01T00:00:00.000Z', endAt: '2026-12-01T00:00:00.000Z' }))
    .find(session => session.startAt === startAt && session.studentIds.includes(studentIds[0]))
}

test('group attendance stores each student charge, historical rate and payment separately', async t => {
  const { call } = setup(t)
  const a = await addStudent(call)
  const b = await addStudent(call, 'Trần Bình', 200000)
  const session = await addSession(call, [a.id, b.id])
  await call('attendance.finalize', { sessionId: session.id, studentId: a.id, status: 'completed', actualStartAt: session.startAt, actualMinutes: 90 })
  await call('attendance.finalize', { sessionId: session.id, studentId: b.id, status: 'absent' })
  await call('students.addRate', { id: a.id, effectiveFrom: '2026-11-16', rateVndPerHour: 300000 })
  await call('payments.create', { studentId: a.id, period: '2026-11', kind: 'received', amountVnd: 50000, paidOn: '2026-11-16' })
  const report = await call('reports.monthly', { period: '2026-11' })
  const first = report.students.find(student => student.id === a.id)
  assert.equal(first.name, 'Nguyễn Ánh')
  assert.equal(first.lines[0].rateVndPerHour, 100001)
  assert.equal(first.totals.tuitionVnd, 150002)
  assert.equal(first.totals.remainingVnd, 100002)
  assert.equal(report.students.find(student => student.id === b.id).totals.tuitionVnd, 0)
})

test('foreign account cannot list, mutate, charge or export another teacher records', async t => {
  const { call } = setup(t)
  const student = await addStudent(call)
  const session = await addSession(call, [student.id])
  assert.deepEqual(await call('students.list', {}, 'teacher-b'), [])
  const forbidden = [
    ['students.update', { id: student.id, name: 'Changed' }],
    ['sessions.softDelete', { id: session.id }],
    ['attendance.listForSession', { sessionId: session.id }],
    ['payments.create', { studentId: student.id }],
  ]
  for (const [action, data] of forbidden) await assert.rejects(call(action, data, 'teacher-b'), error => error.status === 404)
  const backup = await call('backup.export', {}, 'teacher-b')
  for (const rows of Object.values(backup.tables)) assert.equal(rows.length, 0)
  assert.equal((await call('students.list'))[0].name, 'Nguyễn Ánh')
})

test('weekly materialization is repeatable and preserves deleted and stopped occurrences', async t => {
  const { call } = setup(t)
  const student = await addStudent(call)
  await call('students.addWeeklyRules', { studentId: student.id, weekdays: [1, 3], time: '19:00', minutes: 60, mode: 'online', startDate: '2026-11-16' })
  const window = { startAt: '2026-11-16T00:00:00.000Z', endAt: '2026-11-24T00:00:00.000Z' }
  const sessions = await call('sessions.list', window)
  assert.equal(sessions.length, 3)
  assert.deepEqual((await call('sessions.list', window)).map(row => row.id), sessions.map(row => row.id))
  await call('sessions.softDelete', { id: sessions[0].id })
  assert.equal((await call('sessions.list', window)).length, 2)
  await call('students.stopWeeklyRules', { studentId: student.id, stopFrom: '2026-11-23' })
  assert.equal((await call('sessions.list', window)).length, 1)
})

test('clear attendance resets only that student and retains payment and audit history', async t => {
  const { call, database } = setup(t)
  const student = await addStudent(call)
  const session = await addSession(call, [student.id])
  await call('attendance.finalize', { sessionId: session.id, studentId: student.id, status: 'completed', actualStartAt: session.startAt, actualMinutes: 60 })
  const [row] = await call('attendance.listForSession', { sessionId: session.id })
  await call('attendance.addAdjustment', { studentId: student.id, sessionStudentId: row.id, amountVnd: -10000 })
  await call('payments.create', { studentId: student.id, period: '2026-11', kind: 'received', amountVnd: 50000, paidOn: '2026-11-16' })
  await call('attendance.clear', { sessionStudentId: row.id })
  const [cleared] = await call('attendance.listForSession', { sessionId: session.id })
  assert.equal(cleared.status, 'scheduled')
  assert.equal(cleared.chargeVnd, 0)
  assert.equal(cleared.actualStartAt, null)
  assert.deepEqual(cleared.adjustments, [])
  const report = (await call('reports.monthly', { period: '2026-11' })).students[0]
  assert.equal(report.totals.reconcileVnd, 50000)
  assert.equal(database.sqlite.prepare("SELECT count(*) n FROM audit_events WHERE action='clear'").get().n, 1)
})

test('monthly boundary uses Vietnam actual start, and corrections are not counted twice', async t => {
  const { call } = setup(t)
  const student = await addStudent(call, 'Ranh giới', 60000)
  const session = await addSession(call, [student.id], '2026-11-30T17:00:00.000Z')
  await call('attendance.finalize', { sessionId: session.id, studentId: student.id, status: 'completed', actualStartAt: session.startAt, actualMinutes: 60 })
  const [row] = await call('attendance.listForSession', { sessionId: session.id })
  await call('attendance.revise', { sessionStudentId: row.id, status: 'completed', actualStartAt: session.startAt, actualMinutes: 90, reason: 'Học thêm' })
  assert.equal((await call('reports.monthly', { period: '2026-11' })).totals.tuitionVnd, 0)
  assert.equal((await call('reports.monthly', { period: '2026-12' })).totals.dueVnd, 90000)
})

test('database failure rolls back related writes and audit in the same batch', async t => {
  const { call, database } = setup(t)
  database.sqlite.exec("CREATE TRIGGER reject_audit BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'test audit failure'); END")
  await assert.rejects(addStudent(call), /test audit failure/)
  for (const name of ['students', 'rate_history', 'audit_events']) {
    assert.equal(database.sqlite.prepare(`SELECT count(*) n FROM ${name}`).get().n, 0)
  }
})

test('invalid drafts and unsupported actions do not write data', async t => {
  const { call } = setup(t)
  await assert.rejects(call('students.create', { name: '  ' }), error => error.status === 400)
  await assert.rejects(call('reports.monthly', { period: '2026-13' }), error => error.status === 400)
  await assert.rejects(call('unknown.action'), error => error.status === 404)
  assert.deepEqual(await call('students.list'), [])
})

for (const stopAll of [false, true]) test(`a pending weekly read cannot resurrect a rule stopped by ${stopAll ? 'stopWeeklyRules' : 'stopWeeklyRule'}`, async t => {
  const database = createTestDatabase()
  t.after(() => database.close())
  const live = createD1BongRepository(database)
  let entered, release
  const snapshotTaken = new Promise(resolve => { entered = resolve })
  const resume = new Promise(resolve => { release = resolve })
  let pause = true
  const repository = { ...live, listWeeklyRulesInRange: async (...args) => {
    const result = await live.listWeeklyRulesInRange(...args)
    if (pause) { pause = false; entered(); await resume }
    return result
  } }
  const api = createSiteGateways('teacher-a', { fetcher: async (_url, init) => {
    const { action, data } = JSON.parse(init.body)
    return Response.json({ data: await executeAction(repository, 'teacher-a', action, data) }, { headers: { 'x-bong-user-id': 'teacher-a' } })
  } })
  const student = await addStudent((action, data) => api.api.call(action, data))
  await api.students.addWeeklyRule({ studentId: student.id, weekday: 1, time: '19:00', minutes: 60, mode: 'online', startDate: '2026-11-16' })
  const [rule] = (await api.students.list())[0].weeklyRules
  const window = { startAt: '2026-11-15T17:00:00.000Z', endAt: '2026-11-16T17:00:00.000Z' }
  const read = api.sessions.list(window)
  await snapshotTaken
  if (stopAll) await api.students.stopWeeklyRules(student.id, '2026-11-16')
  else await api.students.stopWeeklyRule(rule.id, '2026-11-16')
  release()
  assert.deepEqual(await read, [])
  assert.deepEqual(await executeAction(live, 'teacher-a', 'sessions.list', window), [])
  assert.equal(database.sqlite.prepare('SELECT count(*) n FROM sessions').get().n, 0)
  assert.equal(database.sqlite.prepare('SELECT count(*) n FROM session_students').get().n, 0)
})
