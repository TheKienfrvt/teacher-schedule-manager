import { vietnamDateForInstant } from '../../business/domain/period.ts'
import type { MonthlyStudentReport, ReportLine } from '../../business/domain/monthly-snapshot.ts'

export const STUDENT_CALENDAR_WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const
export type StudentCalendarDay = { date: string, day: number, lines: ReportLine[] }
export type StudentMonthCalendar = {
  period: string, studentId: string, studentName: string,
  weeks: Array<Array<StudentCalendarDay | null>>,
  attendedDayCount: number, lessonCount: number,
}

export function buildStudentMonthCalendar(period: string, student: Pick<MonthlyStudentReport, 'id' | 'name' | 'lines'>): StudentMonthCalendar {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('Kỳ tháng không hợp lệ')
  const first = new Date(`${period}-01T00:00:00.000Z`)
  const last = new Date(first)
  last.setUTCMonth(last.getUTCMonth() + 1)
  last.setUTCDate(0)
  const leading = (first.getUTCDay() + 6) % 7
  const byDate = new Map<string, ReportLine[]>()
  for (const line of student.lines) {
    if (line.studentId !== student.id) continue
    const date = vietnamDateForInstant(line.startAt)
    if (date.slice(0, 7) !== period) continue
    const lines = byDate.get(date) ?? []
    lines.push(line)
    byDate.set(date, lines)
  }
  for (const lines of byDate.values()) lines.sort((a, b) => a.startAt.localeCompare(b.startAt))
  const cells = Array.from({ length: Math.ceil((leading + last.getUTCDate()) / 7) * 7 }, (_, index): StudentCalendarDay | null => {
    const day = index - leading + 1
    if (day < 1 || day > last.getUTCDate()) return null
    const date = `${period}-${String(day).padStart(2, '0')}`
    return { date, day, lines: byDate.get(date) ?? [] }
  })
  const weeks = Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7))
  return {
    period, studentId: student.id, studentName: student.name, weeks,
    attendedDayCount: byDate.size,
    lessonCount: [...byDate.values()].reduce((count, lines) => count + lines.length, 0),
  }
}
