import { useMemo } from 'react'
import { buildStudentMonthCalendar, STUDENT_CALENDAR_WEEKDAYS } from '../../formatting/student-month-calendar.ts'
import type { MonthlyStudentReport } from '../../../business/domain/monthly-snapshot.ts'
import { buildStudySessionLabel, formatStudyDuration } from '../../formatting/study-session-labels.ts'

export function StudentMonthCalendar({ period, student }: { period: string, student: MonthlyStudentReport }) {
  const calendar = useMemo(() => buildStudentMonthCalendar(period, student), [period, student])
  return <section className="student-month-calendar">
    <h3>Lịch học tháng {period.slice(5, 7)}/{period.slice(0, 4)}</h3>
    <p className="student-calendar-legend">Các ca đã học của {student.name} · {calendar.attendedDayCount} ngày.</p>
    <table className="student-calendar-table" aria-label={`Lịch đã học của ${student.name} tháng ${period}`}>
      <thead><tr>{STUDENT_CALENDAR_WEEKDAYS.map(day => <th scope="col" key={day}>{day}</th>)}</tr></thead>
      <tbody>{calendar.weeks.map((week, weekIndex) => <tr key={weekIndex}>{week.map((day, index) => day ? <td
        key={day.date} data-date={day.date} className={day.lines.length ? 'has-lessons' : undefined}
        aria-label={`${day.date.split('-').reverse().join('/')}: ${day.lines.length} buổi đã học của ${student.name}`}
      ><div className="student-calendar-cell">
        <span className="student-calendar-date">{day.day}</span>
        {day.lines.length > 0 && <>
          <span className="student-calendar-count">✓ {day.lines.length}<span className="student-calendar-unit"> ca</span></span>
          <div className="student-calendar-preview">{day.lines.map(line => {
            const session = buildStudySessionLabel(line)
            return <div className="student-calendar-session" key={line.id} data-session-id={line.id} data-charge-vnd={line.chargeVnd} data-minutes={line.minutes}
              title={`${session.timeRange} · ${session.duration} · ${session.charge} · ${student.name}`}>
              <span className="student-calendar-time"><span>{session.startTime}</span><span className="student-calendar-end">–{session.endTime}</span></span>
              <span className="student-calendar-duration-full">{session.duration}</span><span className="student-calendar-duration-compact">{session.durationCompact}</span>
              <span className="student-calendar-charge-full">{session.charge}</span><span className="student-calendar-charge-compact">{session.chargeCompact}</span>
            </div>
          })}</div>
        </>}
      </div></td> : <td key={`empty-${index}`} className="outside" aria-hidden="true" />)}</tr>)}</tbody>
    </table>
    <div className="student-calendar-summary"><span>{calendar.lessonCount} ca · {formatStudyDuration(student.totals.totalMinutes)}</span><strong>Học phí: {new Intl.NumberFormat('vi-VN').format(student.totals.dueVnd)}đ</strong></div>
    {student.totals.adjustmentsVnd !== 0 && <p className="student-calendar-legend">Điều chỉnh tháng: {new Intl.NumberFormat('vi-VN').format(student.totals.adjustmentsVnd)}đ. Tiền mỗi ca ở trên là tiền đã chốt trước điều chỉnh.</p>}
  </section>
}
