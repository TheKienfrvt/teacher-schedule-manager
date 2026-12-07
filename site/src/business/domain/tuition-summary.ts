export type TuitionLine = {
  studentId: string
  status: string
  startAt: string
  minutes: number
  chargeVnd: number
  adjustmentVnd: number
}

type Total = { lessons: number, minutes: number, amountVnd: number }

export function summarizeTuition(rows: TuitionLine[], selectedDate: string, studentId = ''): { month: Total, throughDate: Total } {
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(selectedDate)) throw new Error('Ngày xem không hợp lệ')
  const month: Total = { lessons: 0, minutes: 0, amountVnd: 0 }
  const throughDate: Total = { lessons: 0, minutes: 0, amountVnd: 0 }
  const dateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' })
  for (const row of rows) {
    if (row.status !== 'completed' || (studentId && row.studentId !== studentId)) continue
    const day = dateFormatter.format(new Date(row.startAt))
    const amount = row.chargeVnd + row.adjustmentVnd
    for (const total of [day.slice(0, 7) === selectedDate.slice(0, 7) ? month : null, day <= selectedDate ? throughDate : null]) {
      if (!total) continue
      total.lessons++
      total.minutes += row.minutes
      total.amountVnd += amount
      if (!Number.isSafeInteger(total.minutes) || !Number.isSafeInteger(total.amountVnd)) throw new Error('Tổng vượt giới hạn an toàn')
    }
  }
  return { month, throughDate }
}
