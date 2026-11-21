export type ReportStudent = { id: string, name: string }
export type ReportLine = {
  id: string, studentId: string, startAt: string, minutes: number,
  rateVndPerHour: number, chargeVnd: number, mode: 'online' | 'in_person',
  notes: string | null, makeupForId: string | null,
}
export type ReportAdjustment = { id: string, studentId: string, period: string, amountVnd: number, reason: string, kind: 'manual' | 'correction' }
export type ReportPayment = { id: string, studentId: string, period: string, kind: 'received' | 'refund', amountVnd: number, paidOn: string, method: string | null, note: string | null }
export type ReportTotals = { lessonCount: number, totalMinutes: number, tuitionVnd: number, adjustmentsVnd: number, dueVnd: number, paidVnd: number, remainingVnd: number, reconcileVnd: number }
export type MonthlyStudentReport = { id: string, name: string, lines: ReportLine[], adjustments: ReportAdjustment[], payments: ReportPayment[], totals: ReportTotals }
export type MonthlySnapshot = { period: string, students: MonthlyStudentReport[], totals: ReportTotals }

const blank = (): ReportTotals => ({ lessonCount: 0, totalMinutes: 0, tuitionVnd: 0, adjustmentsVnd: 0, dueVnd: 0, paidVnd: 0, remainingVnd: 0, reconcileVnd: 0 })
function add(left: number, right: number): number {
  if (!Number.isSafeInteger(left) || !Number.isSafeInteger(right) || !Number.isSafeInteger(left + right)) throw new Error('Số tiền hoặc phút vượt giới hạn an toàn')
  return left + right
}
function vietnamDay(instant: string): string {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) throw new Error('Ngày học không hợp lệ')
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  return `${parts.find((part) => part.type === 'year')?.value}-${parts.find((part) => part.type === 'month')?.value}-${parts.find((part) => part.type === 'day')?.value}`
}

export function buildMonthlySnapshot(period: string, students: ReportStudent[], lines: ReportLine[], adjustments: ReportAdjustment[], payments: ReportPayment[]): MonthlySnapshot {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('Kỳ tháng không hợp lệ')
  const reports: MonthlyStudentReport[] = students.map((student) => {
    const ownLines = lines.filter((line) => line.studentId === student.id && vietnamDay(line.startAt).slice(0, 7) === period).sort((a, b) => a.startAt.localeCompare(b.startAt))
    const ownAdjustments = adjustments.filter((item) => item.studentId === student.id && item.period === period && item.kind === 'manual')
    const ownPayments = payments.filter((item) => item.studentId === student.id && item.period === period).sort((a, b) => a.paidOn.localeCompare(b.paidOn))
    const totals = blank()
    totals.lessonCount = ownLines.length
    for (const line of ownLines) {
      if (line.minutes <= 0 || line.chargeVnd < 0 || line.rateVndPerHour < 0) throw new Error('Dòng học không hợp lệ')
      totals.totalMinutes = add(totals.totalMinutes, line.minutes)
      totals.tuitionVnd = add(totals.tuitionVnd, line.chargeVnd)
    }
    for (const item of ownAdjustments) totals.adjustmentsVnd = add(totals.adjustmentsVnd, item.amountVnd)
    totals.dueVnd = add(totals.tuitionVnd, totals.adjustmentsVnd)
    for (const item of ownPayments) {
      if (item.amountVnd <= 0) throw new Error('Giao dịch không hợp lệ')
      totals.paidVnd = add(totals.paidVnd, item.kind === 'refund' ? -item.amountVnd : item.amountVnd)
    }
    const balance = add(totals.dueVnd, -totals.paidVnd)
    totals.remainingVnd = Math.max(balance, 0)
    totals.reconcileVnd = Math.max(-balance, 0)
    return { ...student, lines: ownLines, adjustments: ownAdjustments, payments: ownPayments, totals }
  })
  const totals = blank()
  for (const report of reports) for (const key of Object.keys(totals) as Array<keyof ReportTotals>) totals[key] = add(totals[key], report.totals[key])
  return { period, students: reports, totals }
}
