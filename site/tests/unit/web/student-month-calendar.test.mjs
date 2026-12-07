import assert from 'node:assert/strict'
import { test } from 'node:test'

const build = async (period, student) => (await import('../../../src/web/formatting/student-month-calendar.ts')).buildStudentMonthCalendar(period, student)
const line = (id, studentId, startAt) => ({ id, studentId, startAt, minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'in_person', notes: null, makeupForId: null })

test('November calendar starts on Monday, places day one on Sunday, and retains the last row', async () => {
  const calendar = await build('2026-11', { id: 'an', name: 'An', lines: [] })
  assert.equal(calendar.weeks.length, 6)
  assert.ok(calendar.weeks.every(week => week.length === 7))
  assert.deepEqual(calendar.weeks[0].slice(0, 6), Array(6).fill(null))
  assert.equal(calendar.weeks[0][6].date, '2026-11-01')
  assert.equal(calendar.weeks[5][0].date, '2026-11-30')
  assert.deepEqual(calendar.weeks[5].slice(1), Array(6).fill(null))
})

test('marks only this student and Vietnam start dates, retaining multiple lessons on one day', async () => {
  const calendar = await build('2026-11', { id: 'an', name: 'An', lines: [
    line('late', 'an', '2026-11-15T16:00:00.000Z'),
    line('early', 'an', '2026-11-15T11:00:00.000Z'),
    line('other-student', 'binh', '2026-11-16T10:00:00.000Z'),
    line('crosses-midnight', 'an', '2026-11-30T16:30:00.000Z'),
    line('next-month-in-vietnam', 'an', '2026-11-30T17:00:00.000Z'),
  ] })
  const days = calendar.weeks.flat().filter(Boolean)
  assert.deepEqual(days.filter(day => day.lines.length).map(day => day.date), ['2026-11-15', '2026-11-30'])
  assert.deepEqual(days.find(day => day.day === 15).lines.map(item => item.id), ['early', 'late'])
  assert.equal(days.find(day => day.day === 16).lines.length, 0)
  assert.equal(calendar.attendedDayCount, 2)
  assert.equal(calendar.lessonCount, 3)
})

test('empty leap February includes day 29 without marking any day', async () => {
  const calendar = await build('2024-02', { id: 'an', name: 'An', lines: [] })
  const days = calendar.weeks.flat().filter(Boolean)
  assert.equal(days.length, 29)
  assert.equal(days.at(-1).date, '2024-02-29')
  assert.equal(calendar.weeks[0][3].day, 1)
  assert.equal(calendar.attendedDayCount, 0)
  assert.equal(calendar.lessonCount, 0)
})

test('rejects invalid months', async () => {
  await assert.rejects(() => build('2026-13', { id: 'an', name: 'An', lines: [] }), /Kỳ tháng/)
})
