import assert from 'node:assert/strict'
import { test } from 'node:test'

test('session labels show the stored charge, exact duration and Vietnam start/end time', async () => {
  const { buildStudySessionLabel } = await import('../../../src/web/formatting/study-session-labels.ts')
  const session = buildStudySessionLabel({ startAt: '2026-11-15T11:00:00.000Z', minutes: 90, chargeVnd: 200000 })
  assert.equal(session.timeRange, '18:00–19:30')
  assert.equal(session.duration, '1 giờ 30 phút')
  assert.equal(session.durationCompact, '1h30')
  assert.equal(session.charge, '200.000đ')
  assert.equal(session.chargeCompact, '200k')
})

test('session labels preserve short lessons, midnight ranges and non-round amounts', async () => {
  const { buildStudySessionLabel, formatStudyDuration } = await import('../../../src/web/formatting/study-session-labels.ts')
  const session = buildStudySessionLabel({ startAt: '2026-11-30T16:45:00.000Z', minutes: 30, chargeVnd: 100001 })
  assert.equal(session.timeRange, '23:45–00:15')
  assert.equal(session.duration, '30 phút')
  assert.equal(session.charge, '100.001đ')
  assert.equal(session.chargeCompact, '100.001đ')
  assert.equal(formatStudyDuration(120), '2 giờ')
  assert.equal(formatStudyDuration(0), '0 giờ')
})
