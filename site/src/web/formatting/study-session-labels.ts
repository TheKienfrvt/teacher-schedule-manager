import type { ReportLine } from '../../business/domain/monthly-snapshot.ts'

const number = new Intl.NumberFormat('vi-VN')
const time = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

export function formatStudyDuration(minutes: number, compact = false): string {
  if (!Number.isSafeInteger(minutes) || minutes < 0) throw new Error('Thời lượng không hợp lệ')
  if (minutes === 0) return compact ? '0h' : '0 giờ'
  const hours = Math.floor(minutes / 60), remaining = minutes % 60
  if (compact) return hours ? `${hours}h${remaining ? String(remaining).padStart(2, '0') : ''}` : `${remaining}p`
  return [hours ? `${hours} giờ` : '', remaining ? `${remaining} phút` : ''].filter(Boolean).join(' ')
}

export function buildStudySessionLabel(line: Pick<ReportLine, 'startAt' | 'minutes' | 'chargeVnd'>) {
  if (!Number.isSafeInteger(line.chargeVnd) || line.chargeVnd < 0) throw new Error('Tiền ca học không hợp lệ')
  const start = new Date(line.startAt)
  const end = new Date(start.getTime() + line.minutes * 60_000)
  const startTime = time.format(start), endTime = time.format(end)
  const charge = `${number.format(line.chargeVnd)}đ`
  const chargeCompact = line.chargeVnd >= 1000000 && line.chargeVnd % 100000 === 0 ? `${number.format(line.chargeVnd / 1000000)}tr`
    : line.chargeVnd >= 1000 && line.chargeVnd % 1000 === 0 ? `${number.format(line.chargeVnd / 1000)}k` : charge
  return { startTime, endTime, timeRange: `${startTime}–${endTime}`, duration: formatStudyDuration(line.minutes), durationCompact: formatStudyDuration(line.minutes, true), charge, chargeCompact }
}
