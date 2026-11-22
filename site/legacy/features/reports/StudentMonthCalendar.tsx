import { useMemo } from 'react'
import { buildStudentMonthCalendar, STUDENT_CALENDAR_WEEKDAYS } from '../../domain/student-month-calendar.ts'
import type { MonthlyStudentReport } from '../../domain/monthly-snapshot'
import { formatVietnamTime } from '../sessions/session-time'

export function StudentMonthCalendar({ period, student }: { period: string, student: MonthlyStudentReport }) {
  const calendar = useMemo(() => buildStudentMonthCalendar(period, student), [period, student])
  return <section className="student-month-calendar">
    <h3>Lịch học tháng {period.slice(5, 7)}/{period.slice(0, 4)}</h3>
    <p className="student-calendar-legend">Ngày tô hồng là ngày {student.name} đã học · {calendar.attendedDayCount} ngày · {calendar.lessonCount} buổi.</p>
    <table className="student-calendar-table" aria-label={`Lịch đã học của ${student.name} tháng ${period}`}>
      <thead><tr>{STUDENT_CALENDAR_WEEKDAYS.map(day => <th scope="col" key={day}>{day}</th>)}</tr></thead>
      <tbody>{calendar.weeks.map((week, weekIndex) => <tr key={weekIndex}>{week.map((day, index) => day ? <td
        key={day.date} data-date={day.date} className={day.lines.length ? 'has-lessons' : undefined}
        aria-label={`${day.date.split('-').reverse().join('/')}: ${day.lines.length} buổi đã học của ${student.name}`}
      ><div className="student-calendar-cell">
        <span className="student-calendar-date">{day.day}</span>
        {day.lines.length > 0 && <>
          <span className="student-calendar-count">✓ {day.lines.length}<span className="student-calendar-unit"> buổi</span></span>
          <span className="student-calendar-preview">{day.lines.slice(0, 2).map(line => <span key={line.id} title={`${formatVietnamTime(line.startAt)} · ${student.name}`}>{formatVietnamTime(line.startAt)} · {student.name}</span>)}
            {day.lines.length > 2 && <span>+{day.lines.length - 2} buổi nữa</span>}
          </span>
        </>}
      </div></td> : <td key={`empty-${index}`} className="outside" aria-hidden="true" />)}</tr>)}</tbody>
    </table>
  </section>
}
