import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildMonthlySnapshot } from '../../../src/business/domain/monthly-snapshot.ts'

test('separates students, assigns a midnight-crossing lesson to its start month, and reconciles partial payments', () => {
  const snapshot = buildMonthlySnapshot('2026-11', [
    { id: 'an', name: 'An' }, { id: 'binh', name: 'Bình' },
  ], [
    { id: 'a1', studentId: 'an', startAt: '2026-11-30T16:30:00.000Z', minutes: 90, rateVndPerHour: 100000, chargeVnd: 150000, mode: 'online', notes: null, makeupForId: null },
    { id: 'b1', studentId: 'binh', startAt: '2026-11-05T11:00:00.000Z', minutes: 60, rateVndPerHour: 120000, chargeVnd: 120000, mode: 'in_person', notes: null, makeupForId: null },
    { id: 'a2', studentId: 'an', startAt: '2026-12-01T03:00:00.000Z', minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null },
  ], [
    { id: 'adj1', studentId: 'an', period: '2026-11', amountVnd: 20000, reason: '', kind: 'manual' },
    { id: 'cor1', studentId: 'an', period: '2026-11', amountVnd: 5000, reason: '', kind: 'correction' },
  ], [
    { id: 'p1', studentId: 'an', period: '2026-11', kind: 'received', amountVnd: 100000, paidOn: '2026-11-10', method: null, note: null },
    { id: 'p2', studentId: 'an', period: '2026-11', kind: 'received', amountVnd: 50000, paidOn: '2026-11-20', method: null, note: null },
    { id: 'p3', studentId: 'an', period: '2026-11', kind: 'refund', amountVnd: 10000, paidOn: '2026-11-25', method: null, note: null },
  ])
  assert.equal(snapshot.students[0].totals.lessonCount, 1)
  assert.equal(snapshot.students[0].totals.totalMinutes, 90)
  assert.equal(snapshot.students[0].totals.tuitionVnd, 150000)
  assert.equal(snapshot.students[0].totals.dueVnd, 170000)
  assert.equal(snapshot.students[0].totals.paidVnd, 140000)
  assert.equal(snapshot.students[0].totals.remainingVnd, 30000)
  assert.equal(snapshot.students[1].totals.dueVnd, 120000)
  assert.equal(snapshot.totals.dueVnd, 290000)
  assert.equal(snapshot.totals.remainingVnd, 150000)
  assert.equal(snapshot.students[0].lines[0].id, 'a1')
})
