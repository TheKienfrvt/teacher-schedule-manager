import assert from 'node:assert/strict'
import { test } from 'node:test'
import { summarizeTuition } from '../../../src/business/domain/tuition-summary.ts'

test('counts only attended lessons in the selected month and cumulatively through the selected day', () => {
  const rows = [
    { studentId: 'a', status: 'completed', startAt: '2026-10-31T16:00:00.000Z', minutes: 60, chargeVnd: 100000, adjustmentVnd: 0 },
    { studentId: 'a', status: 'completed', startAt: '2026-11-05T03:00:00.000Z', minutes: 90, chargeVnd: 150000, adjustmentVnd: -10000 },
    { studentId: 'b', status: 'absent', startAt: '2026-11-06T03:00:00.000Z', minutes: 60, chargeVnd: 0, adjustmentVnd: 0 },
    { studentId: 'b', status: 'scheduled', startAt: '2026-11-07T03:00:00.000Z', minutes: 60, chargeVnd: 0, adjustmentVnd: 0 },
    { studentId: 'b', status: 'completed', startAt: '2026-11-20T03:00:00.000Z', minutes: 60, chargeVnd: 200000, adjustmentVnd: 0 },
  ]
  assert.deepEqual(summarizeTuition(rows, '2026-11-15'), {
    month: { lessons: 2, minutes: 150, amountVnd: 340000 },
    throughDate: { lessons: 2, minutes: 150, amountVnd: 240000 },
  })
  assert.deepEqual(summarizeTuition(rows, '2026-11-15', 'a'), {
    month: { lessons: 1, minutes: 90, amountVnd: 140000 },
    throughDate: { lessons: 2, minutes: 150, amountVnd: 240000 },
  })
})
