import ExcelJS from 'exceljs'
import { PDFDocument, rgb } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import type { MonthlySnapshot, MonthlyStudentReport } from '../../../business/domain/monthly-snapshot.ts'
import { buildStudentMonthCalendar, STUDENT_CALENDAR_WEEKDAYS } from '../../formatting/student-month-calendar.ts'
import { buildStudySessionLabel, formatStudyDuration } from '../../formatting/study-session-labels.ts'

const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)} đ`
const vnDate = (value: string) => new Date(value).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
const vnTime = (value: string) => new Date(value).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false })

function addCalendarSheet(workbook: ExcelJS.Workbook, snapshot: MonthlySnapshot, student: MonthlyStudentReport, teacherName: string) {
  const calendar = buildStudentMonthCalendar(snapshot.period, student)
  const sheet = workbook.addWorksheet('Lịch tháng', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    views: [{ showGridLines: false }],
  })
  sheet.columns = Array.from({ length: 7 }, () => ({ width: 21 }))
  for (const value of [`LỊCH HỌC THÁNG ${snapshot.period.slice(5, 7)}/${snapshot.period.slice(0, 4)}`, `Học sinh: ${student.name}`, `Giáo viên: ${teacherName}`]) {
    const row = sheet.addRow([value])
    sheet.mergeCells(row.number, 1, row.number, 7)
    row.height = Math.max(27, Math.ceil(value.length / 70) * 15 + 10)
    row.alignment = { vertical: 'middle', wrapText: true }
  }
  sheet.getRow(1).font = { size: 16, bold: true, color: { argb: 'FF883052' } }
  const headings = sheet.addRow([...STUDENT_CALENDAR_WEEKDAYS])
  headings.font = { bold: true, color: { argb: 'FF883052' } }
  headings.alignment = { horizontal: 'center', vertical: 'middle' }
  headings.height = 25
  const nameChars = [...student.name]
  const previewName = nameChars.length > 36 ? `${nameChars.slice(0, 35).join('')}…` : student.name
  for (const week of calendar.weeks) {
    const values = week.map(day => day ? [String(day.day), ...(day.lines.length ? [
      `Đã học · ${day.lines.length} buổi`, ...day.lines.slice(0, 2).map(line => `${vnTime(line.startAt)} · ${previewName}`),
      ...(day.lines.length > 2 ? [`+${day.lines.length - 2} buổi nữa`] : []),
    ] : [])].join('\n') : '')
    const row = sheet.addRow(values)
    row.height = Math.max(76, ...values.map(value => value.split('\n').reduce((height, line) => height + Math.max(1, Math.ceil(line.length / 10)) * 13, 8)))
    week.forEach((day, index) => {
      if (!day) return
      const cell = row.getCell(index + 1)
      cell.alignment = { vertical: 'top', wrapText: true }
      cell.font = { size: 10, color: { argb: day.lines.length ? 'FF883052' : 'FF3D2D37' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: day.lines.length ? 'FFFFEAF2' : 'FFFFFFFF' } }
      cell.border = Object.fromEntries(['top', 'bottom', 'left', 'right'].map(side => [side, { style: 'thin', color: { argb: 'FFEED8E2' } }]))
    })
  }
  sheet.addRow([])
  sheet.addRow(['Số ngày đã học', calendar.attendedDayCount, 'Số buổi', calendar.lessonCount])
  const totals = sheet.addRow(['Phải thu', student.totals.dueVnd, 'Đã thu ròng', student.totals.paidVnd, 'Còn thu', student.totals.remainingVnd])
  totals.font = { bold: true, color: { argb: 'FF883052' } }
  for (const index of [2, 4, 6]) totals.getCell(index).numFmt = '#,##0 "đ"'
  sheet.pageSetup.printArea = `A1:G${sheet.rowCount}`
}

export async function createXlsx(snapshot: MonthlySnapshot, student: MonthlyStudentReport, teacherName: string): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Bông'
  addCalendarSheet(workbook, snapshot, student, teacherName)
  const sheet = workbook.addWorksheet('Bảng kê', { views: [{ state: 'frozen', ySplit: 5 }] })
  sheet.columns = [
    { header: 'Ngày học', key: 'date', width: 16 }, { header: 'Giờ', key: 'time', width: 17 },
    { header: 'Phút', key: 'minutes', width: 12 }, { header: 'Hình thức', key: 'mode', width: 16 },
    { header: 'Đơn giá/giờ', key: 'rate', width: 20 }, { header: 'Thành tiền', key: 'charge', width: 20 },
    { header: 'Ghi chú', key: 'note', width: 42 },
  ]
  sheet.spliceRows(1, 1)
  sheet.addRow(['BẢNG KÊ HỌC PHÍ', `Tháng ${snapshot.period.slice(5, 7)}/${snapshot.period.slice(0, 4)}`])
  sheet.addRow(['Giáo viên', teacherName])
  sheet.addRow(['Học sinh', student.name])
  sheet.addRow(['Ngày xuất', vnDate(new Date().toISOString())])
  sheet.addRow(['Ngày học', 'Giờ', 'Phút', 'Hình thức', 'Đơn giá/giờ', 'Thành tiền', 'Ghi chú'])
  sheet.getRow(1).font = { bold: true, size: 16, color: { argb: 'FF883052' } }
  sheet.getRow(5).font = { bold: true, color: { argb: 'FF883052' } }
  sheet.getRow(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEAF2' } }
  for (const line of student.lines) {
    const endAt = new Date(Date.parse(line.startAt) + line.minutes * 60_000).toISOString()
    const row = sheet.addRow([vnDate(line.startAt), `${vnTime(line.startAt)}–${vnTime(endAt)}`, line.minutes,
      line.mode === 'online' ? 'Online' : 'Trực tiếp', line.rateVndPerHour, line.chargeVnd,
      [line.makeupForId ? 'Buổi bù' : '', line.notes ?? ''].filter(Boolean).join(' · ')])
    row.getCell(5).numFmt = '#,##0 "đ"'
    row.getCell(6).numFmt = '#,##0 "đ"'
  }
  sheet.addRow([])
  for (const item of student.adjustments) sheet.addRow(['Điều chỉnh', '', '', '', '', item.amountVnd, item.reason]).getCell(6).numFmt = '#,##0 "đ"'
  for (const item of student.payments) sheet.addRow([item.kind === 'received' ? 'Đã nhận' : 'Đã hoàn', vnDate(item.paidOn), '', item.method ?? '', '', item.amountVnd, item.note ?? '']).getCell(6).numFmt = '#,##0 "đ"'
  sheet.addRow([])
  const summary: Array<[string, number]> = [
    ['Số buổi', student.totals.lessonCount], ['Tổng phút', student.totals.totalMinutes],
    ['Tiền học', student.totals.tuitionVnd], ['Điều chỉnh', student.totals.adjustmentsVnd],
    ['Phải thu', student.totals.dueVnd], ['Đã thu ròng', student.totals.paidVnd],
    ['Còn thu', student.totals.remainingVnd], ['Cần đối soát', student.totals.reconcileVnd],
  ]
  for (const [label, value] of summary) {
    const row = sheet.addRow([label, '', '', '', '', value])
    row.getCell(6).numFmt = '#,##0 "đ"'
    if (['Phải thu', 'Còn thu'].includes(label)) row.font = { bold: true }
  }
  sheet.autoFilter = 'A5:G5'
  const result = await workbook.xlsx.writeBuffer()
  return new Uint8Array(result)
}

export async function createPdf(snapshot: MonthlySnapshot, student: MonthlyStudentReport, fontBytes: Uint8Array): Promise<Uint8Array> {
  const document = await PDFDocument.create()
  const studentName = student.name.replace(/\s+/g, ' ').trim()
  const month = `${snapshot.period.slice(5, 7)}/${snapshot.period.slice(0, 4)}`
  document.setTitle(`Học phí ${studentName} - ${month}`)
  document.registerFontkit(fontkit)
  const font = await document.embedFont(fontBytes, { subset: true })
  const ink = rgb(0.23, 0.17, 0.21)
  const accent = rgb(0.53, 0.19, 0.32)
  const muted = rgb(0.49, 0.39, 0.44)
  const pale = rgb(1, 0.95, 0.97)
  const calendar = buildStudentMonthCalendar(snapshot.period, student)
  const width = 595.28, height = 841.89, left = 40, right = 40
  const contentWidth = width - left - right
  const page = document.addPage([width, height])
  function wrap(value: string, size: number): string[] {
    const maxWidth = contentWidth
    const lines: string[] = []
    let current = ''
    for (const word of value.split(/\s+/)) {
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        if (current) { lines.push(current); current = '' }
        for (const character of word) {
          if (current && font.widthOfTextAtSize(current + character, size) > maxWidth) { lines.push(current); current = '' }
          current += character
        }
        continue
      }
      const candidate = current ? `${current} ${word}` : word
      if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) { lines.push(current); current = word }
      else current = candidate
    }
    if (current) lines.push(current)
    return lines.length ? lines : ['']
  }
  function fit(value: string, size: number, maxWidth: number) {
    if (font.widthOfTextAtSize(value, size) <= maxWidth) return value
    const chars = [...value]
    while (chars.length && font.widthOfTextAtSize(`${chars.join('')}…`, size) > maxWidth) chars.pop()
    return `${chars.join('')}…`
  }
  page.drawLine({ start: { x: left, y: height - 42 }, end: { x: width - right, y: height - 42 }, thickness: 1.5, color: accent })
  page.drawText('HỌC PHÍ', { x: left, y: height - 80, size: 26, font, color: accent })
  const monthLabel = `THÁNG ${month}`
  const badgeWidth = font.widthOfTextAtSize(monthLabel, 10) + 28
  const badgeX = width - right - badgeWidth
  page.drawRectangle({ x: badgeX, y: height - 87, width: badgeWidth, height: 31, color: pale })
  page.drawText(monthLabel, { x: badgeX + 14, y: height - 76, size: 10, font, color: accent })
  page.drawText('HỌC SINH', { x: left, y: height - 115, size: 9, font, color: muted })
  let nameSize = 16
  let nameLines = wrap(studentName, nameSize)
  while (nameLines.length > 4 && nameSize > 10) {
    nameSize -= 0.5
    nameLines = wrap(studentName, nameSize)
  }
  const nameLeading = nameSize + 5
  nameLines.forEach((line, index) => page.drawText(line, { x: left, y: height - 140 - index * nameLeading, size: nameSize, font, color: ink }))

  const weekdayY = height - 140 - (nameLines.length - 1) * nameLeading - 32
  const columnWidth = (contentWidth + 6) / 7
  const cellWidth = columnWidth - 6
  const gridTop = weekdayY - 16
  const gridHeight = gridTop - 185
  const weekLoads = calendar.weeks.map(week => Math.max(1, ...week.map(day => day?.lines.length ?? 0)))
  const sessionStep = Math.min(30, (gridHeight - 32 * calendar.weeks.length) / weekLoads.reduce((sum, count) => sum + count, 0))
  const extraHeight = (gridHeight - weekLoads.reduce((sum, count) => sum + 32 + count * sessionStep, 0)) / calendar.weeks.length
  const rowHeights = weekLoads.map(count => 32 + count * sessionStep + extraHeight)
  for (const [index, label] of STUDENT_CALENDAR_WEEKDAYS.entries()) {
    page.drawText(label, { x: left + index * columnWidth + (cellWidth - font.widthOfTextAtSize(label, 9)) / 2, y: weekdayY, size: 9, font, color: muted })
  }
  calendar.weeks.forEach((week, weekIndex) => week.forEach((day, dayIndex) => {
    if (!day) return
    const x = left + dayIndex * columnWidth
    const rowHeight = rowHeights[weekIndex]
    const top = gridTop - rowHeights.slice(0, weekIndex).reduce((sum, value) => sum + value, 0)
    page.drawRectangle({ x, y: top - rowHeight + 6, width: cellWidth, height: rowHeight - 6,
      color: day.lines.length ? rgb(1, 0.92, 0.95) : rgb(1, 1, 1), borderColor: rgb(0.93, 0.85, 0.89), borderWidth: 0.6 })
    page.drawText(String(day.day), { x: x + 7, y: top - 16, size: 10, font, color: day.lines.length ? accent : ink })
    if (!day.lines.length) return
    if (day.lines.length > 1) {
      const count = fit(`${day.lines.length} ca`, 6.5, cellWidth - 29)
      page.drawText(count, { x: x + cellWidth - 6 - font.widthOfTextAtSize(count, 6.5), y: top - 15, size: 6.5, font, color: accent })
    }
    day.lines.forEach((line, index) => {
      const session = buildStudySessionLabel(line)
      const sessionTop = top - 24 - index * sessionStep
      const timeSize = Math.min(8, sessionStep * 0.28)
      const durationSize = Math.min(7.2, sessionStep * 0.25)
      const chargeSize = Math.min(10, sessionStep * 0.34)
      for (const [text, y, color, maxSize] of [
        [session.timeRange, sessionTop - timeSize, ink, timeSize],
        [session.durationCompact, sessionTop - sessionStep / 3 - durationSize, muted, durationSize],
        [session.charge, sessionTop - sessionStep * 2 / 3 - chargeSize, accent, chargeSize],
      ] as const) {
        let size = maxSize
        while (font.widthOfTextAtSize(text, size) > cellWidth - 14) size *= 0.95
        page.drawText(text, { x: x + 7, y, size, font, color })
      }
    })
  }))
  page.drawRectangle({ x: left, y: 66, width: contentWidth, height: 90, color: pale })
  page.drawText('HỌC PHÍ THÁNG', { x: left + 18, y: 128, size: 10, font, color: muted })
  const totalTime = `${calendar.lessonCount} ca · ${formatStudyDuration(student.totals.totalMinutes)}`
  page.drawText(totalTime, { x: width - right - 18 - font.widthOfTextAtSize(totalTime, 9), y: 128, size: 9, font, color: muted })
  const fee = money(student.totals.dueVnd)
  let feeSize = 28
  while (font.widthOfTextAtSize(fee, feeSize) > contentWidth - 36) feeSize--
  page.drawText(fee, { x: left + 18, y: 87, size: feeSize, font, color: accent })
  if (student.totals.adjustmentsVnd !== 0) page.drawText(`Điều chỉnh tháng: ${money(student.totals.adjustmentsVnd)}`, { x: left + 18, y: 72, size: 8, font, color: muted })
  return document.save()
}

export function download(bytes: Uint8Array, name: string, mime: string) {
  const blob = new Blob([new Uint8Array(bytes)], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = name
  document.body.appendChild(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
