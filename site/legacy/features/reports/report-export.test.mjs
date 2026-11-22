import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import ExcelJS from 'exceljs'
import { PDFDocument } from 'pdf-lib'
import { buildMonthlySnapshot } from '../../domain/monthly-snapshot.ts'
import { createXlsx, createPdf } from './report-export.ts'

const snapshot = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'An' }], [
  { id: 'a1', studentId: 'an', startAt: '2026-11-12T11:00:00.000Z', minutes: 90, rateVndPerHour: 100000, chargeVnd: 150000, mode: 'online', notes: 'Học tiếng Việt', makeupForId: null },
], [], [])

test('XLSX keeps tuition as a numeric cell', async () => {
  const bytes = await createXlsx(snapshot, snapshot.students[0], 'Cô giáo')
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes)
  const sheet = workbook.getWorksheet('Bảng kê')
  const values = []
  sheet.eachRow((row) => row.eachCell((cell) => values.push(cell.value)))
  assert.ok(values.includes(150000))
  assert.ok(values.includes('Học tiếng Việt'))
})

test('XLSX formats payment dates for Vietnamese readers', async () => {
  const withPayment = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'An' }], [], [], [
    { id: 'p1', studentId: 'an', period: '2026-11', kind: 'received', amountVnd: 100000, paidOn: '2026-11-15', method: 'Chuyển khoản', note: null },
  ])
  const bytes = await createXlsx(withPayment, withPayment.students[0], 'Cô giáo')
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(bytes)
  const values = []
  workbook.getWorksheet('Bảng kê').eachRow((row) => row.eachCell((cell) => values.push(cell.value)))
  assert.ok(values.includes('15/11/2026'))
  assert.ok(!values.includes('2026-11-15'))
})

test('PDF embeds a Unicode font and creates an A4 page', async () => {
  const font = readFileSync(new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url))
  const bytes = await createPdf(snapshot, snapshot.students[0], 'Cô giáo', font)
  const document = await PDFDocument.load(bytes)
  assert.ok(document.getPageCount() >= 1)
  assert.equal(Math.round(document.getPage(0).getWidth()), 595)
})

test('XLSX opens with a monthly calendar containing only the selected student', async () => {
  const monthly = buildMonthlySnapshot('2026-11', [{ id: 'an', name: 'An' }, { id: 'binh', name: 'Bình' }], [
    { id: 'a15', studentId: 'an', startAt: '2026-11-15T11:00:00.000Z', minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null },
    { id: 'a16', studentId: 'an', startAt: '2026-11-16T11:00:00.000Z', minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null },
    { id: 'b15', studentId: 'binh', startAt: '2026-11-15T10:00:00.000Z', minutes: 60, rateVndPerHour: 120000, chargeVnd: 120000, mode: 'online', notes: null, makeupForId: null },
  ], [], [])
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await createXlsx(monthly, monthly.students[0], 'Cô giáo'))
  const calendar = workbook.worksheets[0]
  assert.equal(calendar.name, 'Lịch tháng')
  assert.deepEqual(calendar.getRow(4).values.slice(1), ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'])
  assert.match(String(calendar.getCell('G7').value), /18:00 · An/)
  assert.match(String(calendar.getCell('A8').value), /18:00 · An/)
  assert.equal(calendar.getCell('G7').fill.fgColor.argb, 'FFFFEAF2')
  assert.notEqual(calendar.getCell('F7').fill.fgColor?.argb, 'FFFFEAF2')
  const values = []
  calendar.eachRow(row => row.eachCell(cell => values.push(String(cell.value))))
  assert.ok(!values.join('\n').includes('Bình'))
  assert.ok(!values.join('\n').includes('17:00'))
  const detail = workbook.getWorksheet('Bảng kê')
  assert.equal(detail.getRow(3).getCell(2).value, 'An')
})

test('PDF starts with the selected student calendar before the detailed statement', async () => {
  const font = readFileSync(new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url))
  const document = await PDFDocument.load(await createPdf(snapshot, snapshot.students[0], 'Cô giáo', font))
  assert.equal(document.getTitle(), 'Lịch học An - 11/2026')
  assert.ok(document.getPageCount() >= 2)
})

test('XLSX bounds calendar previews for long names and dense days without losing lesson details', async () => {
  const name = 'A'.repeat(118)
  const dense = buildMonthlySnapshot('2026-11', [{ id: 'an', name }], Array.from({ length: 5 }, (_, i) => ({
    id: `a${i}`, studentId: 'an', startAt: `2026-11-15T${String(10 + i).padStart(2, '0')}:00:00.000Z`, minutes: 60, rateVndPerHour: 100000, chargeVnd: 100000, mode: 'online', notes: null, makeupForId: null,
  })), [], [])
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await createXlsx(dense, dense.students[0], 'Cô giáo'))
  const calendar = workbook.getWorksheet('Lịch tháng')
  assert.ok(calendar.getRow(7).height <= 409, `Calendar row too tall: ${calendar.getRow(7).height}`)
  assert.match(String(calendar.getCell('G7').value), /\+3 buổi nữa/)
  const detail = workbook.getWorksheet('Bảng kê')
  for (let row = 6; row < 11; row++) assert.equal(detail.getRow(row).getCell(6).value, 100000)
})
