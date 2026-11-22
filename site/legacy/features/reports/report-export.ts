import ExcelJS from 'exceljs'
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import type { MonthlySnapshot, MonthlyStudentReport } from '../../domain/monthly-snapshot'
import { buildStudentMonthCalendar, STUDENT_CALENDAR_WEEKDAYS } from '../../domain/student-month-calendar.ts'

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

export async function createPdf(snapshot: MonthlySnapshot, student: MonthlyStudentReport, teacherName: string, fontBytes: Uint8Array): Promise<Uint8Array> {
  const document = await PDFDocument.create()
  document.setTitle(`Lịch học ${student.name} - ${snapshot.period.slice(5, 7)}/${snapshot.period.slice(0, 4)}`)
  document.registerFontkit(fontkit)
  const font = await document.embedFont(fontBytes, { subset: true })
  const ink = rgb(0.23, 0.17, 0.21)
  const accent = rgb(0.53, 0.19, 0.32)
  const calendar = buildStudentMonthCalendar(snapshot.period, student)
  const width = 595.28, height = 841.89, left = 44, right = 44
  let page: PDFPage = document.addPage([width, height])
  let y = height - 48
  function newPage() { page = document.addPage([width, height]); y = height - 48 }
  function wrap(value: string, size: number): string[] {
    const maxWidth = width - left - right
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
  function text(value: string, size = 10, bold = false) {
    for (const line of wrap(value, size)) {
      if (y < 58) newPage()
      page.drawText(line, { x: left, y, size, font, color: bold ? accent : ink })
      y -= size + 5
    }
  }
  function gap(points = 8) { y -= points }
  function fit(value: string, size: number, maxWidth: number) {
    if (font.widthOfTextAtSize(value, size) <= maxWidth) return value
    const chars = [...value]
    while (chars.length && font.widthOfTextAtSize(`${chars.join('')}…`, size) > maxWidth) chars.pop()
    return `${chars.join('')}…`
  }
  text('LỊCH HỌC THÁNG', 17, true)
  text(`Học sinh: ${student.name}`, 11, true)
  text(`Tháng ${snapshot.period.slice(5, 7)}/${snapshot.period.slice(0, 4)}  ·  Giáo viên: ${teacherName}`, 10)
  gap()
  const columnWidth = (width - left - right) / 7
  const rowHeight = 68
  for (const [index, label] of STUDENT_CALENDAR_WEEKDAYS.entries()) {
    page.drawText(label, { x: left + index * columnWidth + (columnWidth - font.widthOfTextAtSize(label, 9)) / 2, y, size: 9, font, color: accent })
  }
  y -= 14
  const gridTop = y
  calendar.weeks.forEach((week, weekIndex) => week.forEach((day, dayIndex) => {
    if (!day) return
    const x = left + dayIndex * columnWidth
    const top = gridTop - weekIndex * rowHeight
    page.drawRectangle({ x, y: top - rowHeight + 4, width: columnWidth - 4, height: rowHeight - 4,
      color: day.lines.length ? rgb(1, 0.92, 0.95) : rgb(1, 1, 1), borderColor: rgb(0.93, 0.85, 0.89), borderWidth: 0.6 })
    page.drawText(String(day.day), { x: x + 5, y: top - 14, size: 10, font, color: ink })
    if (!day.lines.length) return
    page.drawText(`Đã học · ${day.lines.length} buổi`, { x: x + 5, y: top - 27, size: 7, font, color: accent })
    day.lines.slice(0, 2).forEach((line, index) => page.drawText(fit(`${vnTime(line.startAt)} · ${student.name}`, 7, columnWidth - 14), {
      x: x + 5, y: top - 40 - index * 11, size: 7, font, color: ink,
    }))
    if (day.lines.length > 2) page.drawText(`+${day.lines.length - 2} buổi nữa`, { x: x + 5, y: top - 61, size: 7, font, color: accent })
  }))
  y = gridTop - calendar.weeks.length * rowHeight - 12
  text(`Ngày tô hồng: đã học  ·  ${calendar.attendedDayCount} ngày / ${calendar.lessonCount} buổi`, 9)
  gap()
  text(`Phải thu ${money(student.totals.dueVnd)}  ·  Đã thu ròng ${money(student.totals.paidVnd)}`, 10, true)
  text(`Còn thu ${money(student.totals.remainingVnd)}`, 10, true)
  newPage()
  text('BẢNG KÊ HỌC PHÍ', 17, true)
  text(`Tháng ${snapshot.period.slice(5, 7)}/${snapshot.period.slice(0, 4)}  ·  Ngày xuất ${vnDate(new Date().toISOString())}`, 10)
  text(`Giáo viên: ${teacherName}  ·  Học sinh: ${student.name}`, 10)
  gap()
  text('BUỔI ĐÃ HỌC', 12, true)
  if (student.lines.length === 0) text('Chưa có buổi đã học.')
  for (const line of student.lines) {
    const endAt = new Date(Date.parse(line.startAt) + line.minutes * 60_000).toISOString()
    text(`${vnDate(line.startAt)}  ${vnTime(line.startAt)}–${vnTime(endAt)}  ·  ${line.minutes} phút  ·  ${line.mode === 'online' ? 'Online' : 'Trực tiếp'}`, 10, true)
    text(`Đơn giá ${money(line.rateVndPerHour)}/giờ  ·  Thành tiền ${money(line.chargeVnd)}${line.makeupForId ? '  ·  Buổi bù' : ''}`)
    if (line.notes) text(`Ghi chú: ${line.notes}`, 9)
    gap(5)
  }
  gap()
  text('ĐIỀU CHỈNH', 12, true)
  if (student.adjustments.length === 0) text('Không có điều chỉnh.')
  for (const item of student.adjustments) text(`${money(item.amountVnd)}${item.reason ? `  ·  ${item.reason}` : ''}`)
  gap()
  text('THANH TOÁN', 12, true)
  if (student.payments.length === 0) text('Chưa ghi thanh toán.')
  for (const item of student.payments) text(`${vnDate(item.paidOn)}  ·  ${item.kind === 'received' ? 'Đã nhận' : 'Đã hoàn'} ${money(item.amountVnd)}${item.method ? `  ·  ${item.method}` : ''}${item.note ? `  ·  ${item.note}` : ''}`)
  gap()
  text('TỔNG KẾT', 12, true)
  text(`${student.totals.lessonCount} buổi  ·  ${student.totals.totalMinutes} phút`)
  text(`Tiền học ${money(student.totals.tuitionVnd)}  ·  Điều chỉnh ${money(student.totals.adjustmentsVnd)}`)
  text(`Phải thu ${money(student.totals.dueVnd)}  ·  Đã thu ròng ${money(student.totals.paidVnd)}`, 10, true)
  text(`Còn thu ${money(student.totals.remainingVnd)}${student.totals.reconcileVnd ? `  ·  Cần đối soát ${money(student.totals.reconcileVnd)}` : ''}`, 10, true)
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
