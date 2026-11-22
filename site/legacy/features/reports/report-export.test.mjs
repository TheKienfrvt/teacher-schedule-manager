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
  const sheet = workbook.worksheets[0]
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
  workbook.worksheets[0].eachRow((row) => row.eachCell((cell) => values.push(cell.value)))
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
